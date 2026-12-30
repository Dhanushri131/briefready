import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  DesignRecommendation,
  FeatureRecommendation,
} from "./knowledge-base";
import type { VerifiedAnalysis } from "./schema";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: string; // e.g., "kb", "groq", "gemini", "ollama", "local"
  tokensSaved?: boolean;
  createdAt: string;
}

export interface SavedProject {
  id: string;
  userId: string;
  title: string;
  domain: string;
  originalText: string;
  analysis: VerifiedAnalysis;
  features: FeatureRecommendation[];
  design: DesignRecommendation;
  selectedPaletteName?: string;
  updatedAt: string;
  createdAt: string;
}

export interface CachedKBAnswer {
  id: string;
  normalizedQuery: string;
  answer: string;
  provider: string;
  createdAt: string;
}

interface DBSchema {
  users: UserRecord[];
  projects: SavedProject[];
  chats: Record<string, ChatMessage[]>; // keyed by userId
  kbCache: CachedKBAnswer[];
}

function resolveDataDir(): string {
  if (process.env.DATA_DIR) {
    return process.env.DATA_DIR;
  }
  // Serverless platforms (e.g. Vercel) mount process.cwd() as read-only;
  // fall back to /tmp so auth, projects, and KB cache never crash with EROFS.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "briefready-data");
  }
  return path.join(process.cwd(), "data");
}

const DATA_DIR = resolveDataDir();
const DB_PATH = path.join(DATA_DIR, "briefready-db.json");

function emptyDB(): DBSchema {
  return {
    users: [],
    projects: [],
    chats: {},
    kbCache: [],
  };
}

export function readDB(): DBSchema {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return emptyDB();
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DBSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      chats: parsed.chats && typeof parsed.chats === "object" ? parsed.chats : {},
      kbCache: Array.isArray(parsed.kbCache) ? parsed.kbCache : [],
    };
  } catch {
    return emptyDB();
  }
}

export function writeDB(db: DBSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

export function hashPassword(password: string, salt?: string): {
  salt: string;
  hash: string;
} {
  const actualSalt = salt ?? crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { salt: actualSalt, hash };
}

export function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string
): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

export function findCachedAnswer(query: string): CachedKBAnswer | null {
  const norm = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (norm.length < 10) return null;
  const db = readDB();
  return (
    db.kbCache.find(
      (c) =>
        c.normalizedQuery === norm ||
        (norm.length > 18 && c.normalizedQuery.includes(norm))
    ) ?? null
  );
}

export function saveCachedAnswer(
  query: string,
  answer: string,
  provider: string
): void {
  const norm = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (norm.length < 12 || answer.trim().length < 20) return;
  const db = readDB();
  if (db.kbCache.some((c) => c.normalizedQuery === norm)) return;
  db.kbCache.unshift({
    id: newId("kbc"),
    normalizedQuery: norm,
    answer: answer.trim(),
    provider,
    createdAt: new Date().toISOString(),
  });
  db.kbCache = db.kbCache.slice(0, 100);
  writeDB(db);
}

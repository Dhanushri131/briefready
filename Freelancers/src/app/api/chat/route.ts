import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import {
  DATASET_REQUIREMENT_CHECKLIST,
  matchDatasetDomains,
} from "@/lib/dataset";
import { callHybridChatLLM } from "@/lib/hybrid-ai";
import {
  type ChatMessage,
  findCachedAnswer,
  newId,
  readDB,
  saveCachedAnswer,
  writeDB,
} from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = getCurrentSession();
  if (!session) {
    return NextResponse.json({ messages: [] });
  }
  const db = readDB();
  return NextResponse.json({ messages: db.chats[session.userId] ?? [] });
}

export async function POST(request: Request) {
  const session = getCurrentSession();
  let body: { message?: unknown; projectContext?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const message =
    typeof body.message === "string" ? body.message.trim() : "";
  const projectContext =
    typeof body.projectContext === "string" ? body.projectContext.trim() : "";

  if (!message) {
    return NextResponse.json(
      { error: "Please enter a message." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const userMsg: ChatMessage = {
    id: newId("msg"),
    role: "user",
    content: message,
    createdAt: now,
  };

  let replyText = "";
  let source = "kb";
  let tokensSaved = false;

  // Step 1: Check cached Q&A first (0 external API tokens)
  const cached = findCachedAnswer(message);
  if (cached) {
    replyText = cached.answer;
    source = `KB Cache (${cached.provider})`;
    tokensSaved = true;
  } else {
    // Step 2: Check extracted Dataset Knowledge Base (31-domain style profiles + checklist)
    const dsMatch = matchDatasetDomains(`${message} ${projectContext}`);
    const wantsKBInfo =
      /(feature|recommend|suggest|tech|stack|color|colour|palette|layout|ui|page|integration|risk|constraint|question|checklist|hospital|clinic|dental|ecommerce|store|shop|saas|restaurant|bakery|cafe|portfolio|fitness|gym|event|school|education|course|real estate|hotel|travel|law|agency)/i.test(
        message
      );

    if (
      dsMatch.isStrongMatch &&
      wantsKBInfo &&
      !/(custom|unique|explain why|compare|estimate|how should i price|write an email)/i.test(
        message
      )
    ) {
      const p = dsMatch.primary;
      const secondary = dsMatch.isMixedDomain ? dsMatch.allMatches[1] : null;
      const checklistTips = DATASET_REQUIREMENT_CHECKLIST.slice(0, 4)
        .map((c) => `${c.category}: ${c.questionIfMissing}`)
        .join(" | ");

      replyText = [
        `From the **${p.domain} (${p.subdomain})** dataset knowledge base *(0 AI API tokens used${
          secondary ? ` · Mixed domain detected: + ${secondary.domain}` : ""
        })*:`,
        "",
        `**Suggested Features** *(Suggestions only — confirm with client before scoping)*:`,
        ...p.suggestedFeatures.slice(0, 6).map((f) => `- ${f}`),
        "",
        `**Suggested Pages:** ${p.pages.slice(0, 6).join(", ")}`,
        `**Suggested Tech Stack:** ${p.technologies.join(", ")}`,
        `**Integrations to Discuss:** ${p.integrations.join(", ")}`,
        `**Layout Suggestion:** ${p.layout}`,
        `**Colour Palette (${p.palette.name}):** Primary \`${p.palette.primary}\`, Secondary \`${p.palette.secondary}\`, Accent \`${p.palette.accent}\`, Background \`${p.palette.background}\` — ${p.palette.rationale}`,
        "",
        `**Key Clarifying Questions:**`,
        ...p.questions.slice(0, 5).map((q, i) => `${i + 1}. ${q}`),
        "",
        `**Checklist Reminders:** ${checklistTips}`,
      ].join("\n");
      source = `Dataset KB (${p.profileId} · 0 tokens)`;
      tokensSaved = true;
    } else {
      // Step 3: Hybrid AI fallback (Groq -> Gemini -> OpenAI -> Ollama)
      const systemPrompt = `You are BriefReady, a practical AI project assistant for freelancers. Strictly separate Confirmed client statements from Unclear statements, Missing items, and catalogue Suggestions. Never invent client-confirmed facts.${
        projectContext ? `\n\nCurrent project context:\n${projectContext.slice(0, 2000)}` : ""
      }`;

      const llm = await callHybridChatLLM(systemPrompt, message);
      if (llm) {
        replyText = llm.text;
        source = `${llm.provider.toUpperCase()} (${llm.model})`;
        tokensSaved = false;
        saveCachedAnswer(message, replyText, llm.provider);
      } else {
        // Step 4: Deterministic local helper using Dataset KB
        const p = dsMatch.primary;
        replyText = [
          `Here is a structured suggestion for **${p.domain}** *(local KB assistant — configure GROQ_API_KEY, GEMINI_API_KEY, or OLLAMA_BASE_URL for open-ended AI chat)*:`,
          "",
          `- **Suggested features (confirm first):** ${p.suggestedFeatures.slice(0, 5).join(", ")}`,
          `- **Suggested stack:** ${p.technologies.join(", ")}`,
          `- **Layout idea:** ${p.layout}`,
          `- **Key colour palette (${p.palette.name}):** \`${p.palette.primary}\` / \`${p.palette.secondary}\` / \`${p.palette.accent}\``,
          `- **Clarifying questions to ask:**`,
          ...p.questions.slice(0, 4).map((q, i) => `  ${i + 1}. ${q}`),
        ].join("\n");
        source = `Local KB Assistant (${p.profileId} · 0 tokens)`;
        tokensSaved = true;
      }
    }
  }

  const assistantMsg: ChatMessage = {
    id: newId("msg"),
    role: "assistant",
    content: replyText,
    source,
    tokensSaved,
    createdAt: new Date().toISOString(),
  };

  if (session) {
    const db = readDB();
    const list = db.chats[session.userId] ?? [];
    list.push(userMsg, assistantMsg);
    db.chats[session.userId] = list.slice(-80);
    writeDB(db);
  }

  return NextResponse.json({ message: assistantMsg });
}

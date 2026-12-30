import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { newId, readDB, type SavedProject, writeDB } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = readDB();
  const projects = db.projects
    .filter((p) => p.userId === session.userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const session = getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to save projects to your history." },
      { status: 401 }
    );
  }

  let body: Partial<SavedProject>;
  try {
    body = (await request.json()) as Partial<SavedProject>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.originalText || !body.analysis || !body.features || !body.design) {
    return NextResponse.json(
      { error: "Incomplete project data." },
      { status: 400 }
    );
  }

  const db = readDB();
  const now = new Date().toISOString();
  const existingIdx = body.id
    ? db.projects.findIndex(
        (p) => p.id === body.id && p.userId === session.userId
      )
    : -1;

  if (existingIdx !== -1) {
    const updated: SavedProject = {
      ...db.projects[existingIdx],
      title: (body.title || db.projects[existingIdx].title).trim(),
      domain: body.domain || db.projects[existingIdx].domain,
      originalText: body.originalText,
      analysis: body.analysis,
      features: body.features,
      design: body.design,
      selectedPaletteName: body.selectedPaletteName,
      updatedAt: now,
    };
    db.projects[existingIdx] = updated;
    writeDB(db);
    return NextResponse.json({ project: updated });
  }

  const project: SavedProject = {
    id: newId("prj"),
    userId: session.userId,
    title:
      (body.title || "").trim() ||
      `${body.domain || "Project"} — ${new Date().toLocaleDateString()}`,
    domain: body.domain || "General Web Project",
    originalText: body.originalText,
    analysis: body.analysis,
    features: body.features,
    design: body.design,
    selectedPaletteName: body.selectedPaletteName,
    createdAt: now,
    updatedAt: now,
  };

  db.projects.unshift(project);
  writeDB(db);
  return NextResponse.json({ project }, { status: 201 });
}

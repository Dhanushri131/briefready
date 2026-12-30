import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDB, writeDB } from "@/lib/store";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  const session = getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = readDB();
  const before = db.projects.length;
  db.projects = db.projects.filter(
    (p) => !(p.id === context.params.id && p.userId === session.userId)
  );
  if (db.projects.length === before) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  writeDB(db);
  return NextResponse.json({ ok: true });
}

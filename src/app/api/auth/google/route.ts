import { NextResponse } from "next/server";
import { SESSION_COOKIE, signSession } from "@/lib/auth";
import { hashPassword, newId, readDB, writeDB } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google
 * If GOOGLE_CLIENT_ID is configured, redirects to real Google OAuth 2.0 consent.
 * Otherwise returns { configured: false } so the UI can show instant local sign-in.
 */
export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const origin = new URL(request.url).origin;

  if (!clientId) {
    return NextResponse.json({
      configured: false,
      message: "Google OAuth keys not set. Using instant local Google account sign-in.",
    });
  }

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}

/**
 * POST /api/auth/google
 * Signs in or creates a BriefReady account from the Google email chooser
 * (for immediate local development before OAuth keys are added).
 */
export async function POST(request: Request) {
  let body: { email?: unknown; name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const rawName = typeof body.name === "string" ? body.name.trim() : "";

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Please enter a valid Google email address." },
      { status: 400 }
    );
  }

  const displayName =
    rawName ||
    email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const db = readDB();
  let user = db.users.find((u) => u.email.toLowerCase() === email);

  if (!user) {
    const { salt, hash } = hashPassword(newId("google-oauth"));
    user = {
      id: newId("usr"),
      name: displayName,
      email,
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    writeDB(db);
  }

  const token = signSession({
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  const res = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email },
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

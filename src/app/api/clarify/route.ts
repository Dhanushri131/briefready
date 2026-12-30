import { NextResponse } from "next/server";
import { callHybridChatLLM } from "@/lib/hybrid-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CLARIFY_SYSTEM_PROMPT = `You are an assistant helping a freelancer write a polite, clear follow-up message to a client.
Convert the provided "unclear" and "missing" project requirements into ONE ready-to-send message.

Rules:
- Strictly match the requested CHANNEL and TONE.
- Ask ONLY the items listed in the input JSON. Do NOT invent new questions or mention "BriefReady" or "AI".
- Group related questions naturally so the client can reply in 60 seconds.
- Keep it scannable. If a client has to read a wall of text, they won't reply.

Channel Formatting:
- whatsapp: Friendly, short sentences, casual opener, no subject line, simple numbered list (1. 2. 3.). Use *bold* sparingly (single asterisks for WhatsApp).
- email: Include a clear "Subject:" line on line 1, professional greeting, bulleted list grouped by topic, polite call-to-action, and a placeholder sign-off [Your Name].
- slack: Punchy, zero fluff, use *single-asterisk bold* for keywords, numbered list for easy thread replies.

Output: Return ONLY the message text. No intro or explanation.`;

export async function POST(request: Request) {
  let body: {
    channel?: "whatsapp" | "email" | "slack";
    tone?: "friendly" | "professional" | "urgent";
    domain?: string;
    confirmedSummary?: string;
    unclearItems?: string[];
    missingItems?: string[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const channel = body.channel || "whatsapp";
  const tone = body.tone || "friendly";
  const domain = body.domain || "Web Project";
  const confirmedSummary = body.confirmedSummary || "Initial project inquiry received";
  const unclearItems = Array.isArray(body.unclearItems) ? body.unclearItems : [];
  const missingItems = Array.isArray(body.missingItems) ? body.missingItems : [];

  if (unclearItems.length === 0 && missingItems.length === 0) {
    return NextResponse.json(
      { error: "Select at least one Unclear or Missing item to polish." },
      { status: 400 }
    );
  }

  const compactInputJson = JSON.stringify(
    {
      channel,
      tone,
      project_domain: domain,
      confirmed_summary: confirmedSummary,
      unclear_items: unclearItems,
      missing_items: missingItems,
    },
    null,
    2
  );

  const llm = await callHybridChatLLM(
    CLARIFY_SYSTEM_PROMPT,
    `Input JSON:\n${compactInputJson}`
  );

  if (!llm) {
    return NextResponse.json(
      {
        error:
          "No external AI key configured (GROQ_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, or OLLAMA_BASE_URL). Keep using the 0-token template draft or add an API key in .env.local.",
      },
      { status: 400 }
    );
  }

  let draftText = llm.text.trim();
  let subjectLine: string | undefined;

  if (channel === "email") {
    const lines = draftText.split("\n");
    const firstLine = lines[0]?.trim() || "";
    if (/^subject:/i.test(firstLine)) {
      subjectLine = firstLine.replace(/^subject:\s*/i, "").trim();
      draftText = lines.slice(1).join("\n").replace(/^\s*\n/, "");
    }
  }

  return NextResponse.json({
    draftText,
    subjectLine,
    provider: llm.provider,
    model: llm.model,
  });
}

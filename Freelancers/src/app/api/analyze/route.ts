import { NextResponse } from "next/server";
import { matchDatasetDomains } from "@/lib/dataset";
import { runDemoAnalysis } from "@/lib/demo-analyzer";
import {
  BRIEFREADY_SYSTEM_PROMPT,
  buildUserPrompt,
  GEMINI_RESPONSE_SCHEMA,
} from "@/lib/prompt";
import {
  LLMAnalysisSchema,
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
} from "@/lib/schema";
import { verifyAnalysis } from "@/lib/verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

async function callGroq(requestText: string) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GROQ_MODEL || "llama-3.1-8b-instant";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: BRIEFREADY_SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(requestText) },
      ],
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) return null;
  const parsed = LLMAnalysisSchema.parse(extractJsonObject(rawText));
  return { parsed, provider: "openai" as const, model: `groq/${model}` };
}

async function callGemini(requestText: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: BRIEFREADY_SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: buildUserPrompt(requestText) }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = LLMAnalysisSchema.parse(extractJsonObject(rawText));
  return { parsed, provider: "gemini" as const, model };
}

async function callOpenAI(requestText: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: BRIEFREADY_SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(requestText) },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error("OpenAI returned an empty response.");
  }

  const parsed = LLMAnalysisSchema.parse(extractJsonObject(rawText));
  return { parsed, provider: "openai" as const, model };
}

async function callOllama(requestText: string) {
  const base = process.env.OLLAMA_BASE_URL;
  if (!base) return null;

  const model = process.env.OLLAMA_MODEL || "llama3.2";
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: BRIEFREADY_SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(requestText) },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { message?: { content?: string } };
    if (!data.message?.content) return null;
    const parsed = LLMAnalysisSchema.parse(
      extractJsonObject(data.message.content)
    );
    return { parsed, provider: "demo" as const, model: `ollama/${model}` };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: { text?: unknown };
  try {
    body = (await request.json()) as { text?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload. Please paste your request and try again." },
      { status: 400 }
    );
  }

  if (typeof body.text !== "string") {
    return NextResponse.json(
      { error: "Please paste a project request before analyzing." },
      { status: 400 }
    );
  }

  const text = body.text.trim();

  if (text.length === 0) {
    return NextResponse.json(
      { error: "The request box is empty. Paste a client email or chat message first." },
      { status: 400 }
    );
  }

  if (text.length < MIN_INPUT_CHARS) {
    return NextResponse.json(
      {
        error: `Please paste at least ${MIN_INPUT_CHARS} characters so there is enough text to review.`,
      },
      { status: 400 }
    );
  }

  if (text.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      {
        error: `Request is too long (${text.length.toLocaleString()} chars). Maximum is ${MAX_INPUT_CHARS.toLocaleString()} characters.`,
      },
      { status: 400 }
    );
  }

  try {
    // Hybrid AI Step 1: Always search the extracted Dataset Knowledge Base first (0 tokens)
    const dsMatch = matchDatasetDomains(text);
    const primary = dsMatch.primary;
    const secondary = dsMatch.isMixedDomain ? dsMatch.allMatches[1] : null;

    const mergedFeatures = Array.from(
      new Set([
        ...primary.suggestedFeatures,
        ...(secondary ? secondary.suggestedFeatures.slice(0, 4) : []),
      ])
    );
    const mergedPages = Array.from(
      new Set([
        ...primary.pages,
        ...(secondary ? secondary.pages.slice(0, 3) : []),
      ])
    );
    const mergedIntegrations = Array.from(
      new Set([
        ...primary.integrations,
        ...(secondary ? secondary.integrations.slice(0, 2) : []),
      ])
    );
    const mergedTech = Array.from(
      new Set([
        ...primary.technologies,
        ...(secondary ? secondary.technologies.slice(0, 2) : []),
      ])
    );
    const mergedQuestions = Array.from(
      new Set([
        ...primary.questions,
        ...(secondary ? secondary.questions.slice(0, 2) : []),
      ])
    );

    const suggestedFeatures = mergedFeatures.map((name, idx) => ({
      id: `${primary.profileId}-feat-${idx + 1}`,
      name,
      description: `Suggested ${primary.domain} feature from the BriefReady dataset catalogue — not confirmed until approved by the client.`,
      priority: idx < 4 ? ("Essential" as const) : ("Recommended" as const),
      selected: false,
      status: "Suggestion" as const,
    }));

    // Hybrid AI Step 2: Groq -> Gemini -> OpenAI -> Ollama -> Local Quote-Backed
    let result =
      (await callGroq(text)) ||
      (await callGemini(text)) ||
      (await callOpenAI(text)) ||
      (await callOllama(text));

    const verified = result
      ? verifyAnalysis(text, result.parsed, result.provider, result.model)
      : verifyAnalysis(
          text,
          runDemoAnalysis(text),
          "demo",
          "quote-backed-demo-v1"
        );

    return NextResponse.json(
      {
        ...verified,
        recommendations: {
          profileId: primary.profileId,
          domain: primary.domain,
          subdomain: primary.subdomain,
          isMixedDomain: dsMatch.isMixedDomain,
          secondaryDomain: secondary ? secondary.domain : null,
          typicalUsers: primary.typicalUsers,
          pages: mergedPages,
          integrations: mergedIntegrations,
          constraints: primary.constraints,
          risks: primary.risks,
          features: suggestedFeatures,
          starterQuestions: mergedQuestions,
          design: {
            technologies: mergedTech,
            uiComponents: mergedPages.slice(0, 6),
            layout: primary.layout,
            colorPalettes: [primary.palette, primary.altPalette],
          },
          kbMatched: dsMatch.isStrongMatch,
          matchedKeywords: dsMatch.matchedKeywords,
          tokensSaved: dsMatch.isStrongMatch,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error while analyzing.";
    return NextResponse.json(
      { error: `Could not complete analysis: ${message}` },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}

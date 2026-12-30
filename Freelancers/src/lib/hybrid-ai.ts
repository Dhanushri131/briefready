/**
 * Hybrid AI Router:
 *   1. Groq (GROQ_API_KEY) — ultra-fast free-tier LLM
 *   2. Google Gemini (GEMINI_API_KEY) — free-tier LLM
 *   3. OpenAI (OPENAI_API_KEY) — optional
 *   4. Ollama (OLLAMA_BASE_URL) — local offline AI
 *
 * Returns null if no provider is configured so callers can use the
 * deterministic local quote-backed engine / knowledge base.
 */
export async function callHybridChatLLM(
  systemPrompt: string,
  userMessage: string
): Promise<{ text: string; provider: "groq" | "gemini" | "openai" | "ollama"; model: string } | null> {
  // 1. Groq
  if (process.env.GROQ_API_KEY) {
    const model = process.env.GROQ_MODEL || "llama-3.1-8b-instant";
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return { text, provider: "groq", model };
    }
  }

  // 2. Gemini
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userMessage }] }],
        generationConfig: { temperature: 0.3 },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { text, provider: "gemini", model };
    }
  }

  // 3. OpenAI
  if (process.env.OPENAI_API_KEY) {
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return { text, provider: "openai", model };
    }
  }

  // 4. Local Ollama
  if (process.env.OLLAMA_BASE_URL) {
    const model = process.env.OLLAMA_MODEL || "llama3.2";
    const base = process.env.OLLAMA_BASE_URL.replace(/\/$/, "");
    try {
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { message?: { content?: string } };
        const text = data.message?.content?.trim();
        if (text) return { text, provider: "ollama", model };
      }
    } catch {
      // Ollama offline — fall through cleanly
    }
  }

  return null;
}

export const BRIEFREADY_SYSTEM_PROMPT = `You are BriefReady, a strict, quote-backed project request reviewer for freelancers and small teams.

CORE PRINCIPLE — STRICT HONESTY:
Nothing may be presented as fact unless it appears word for word in the client's original request. Never guess, invent, extrapolate, or silently fill in missing details.

YOUR TASK:
Analyze ONE pasted project request and return a single valid JSON object matching the exact schema below.

RULES:
1. reviewItems:
   - Cover all key project dimensions: Project Goal, Scope & Pages, Features & Functionality, Content & Assets, Design & Brand, Timeline & Deadline, Budget & Constraints, Definition of Done, Target Audience, Technical Requirements.
   - Label each item:
     - "Confirmed": explicitly and unambiguously stated in the request.
     - "Unclear": mentioned in the request, but vague, incomplete, or open to interpretation.
     - "Missing": not mentioned at all in the request.
   - For "Confirmed" and "Unclear" items, "quote" MUST be an exact, word-for-word substring copied verbatim from the original request. Do not paraphrase, fix typos, or combine non-adjacent phrases with "...".
   - For "Missing" items, "quote" MUST be null.
   - Keep "note" crisp and practical (1 sentence).

2. vagueTerms:
   - Identify subjective, unmeasured, or ambiguous terms ACTUALLY present in the request (e.g., "modern", "simple", "clean", "ASAP", "quickly", "affordable", "user-friendly", "professional", "small", "soon", "nice", "robust").
   - "term" must appear verbatim in the request.
   - "quote" must be a verbatim excerpt from the request containing that term.
   - "openDecision" explains the concrete decision the client must clarify (e.g. "Does 'quickly' mean 1 week, 1 month, or a specific launch date?").

3. brief:
   - Populate every field strictly from CONFIRMED details in the request only.
   - If a field is Missing or Unclear, set its exact value to "To be confirmed".
   - Never assume page counts, tech stacks, copywriting ownership, budgets, or deadlines.

4. checklist:
   - List 4-10 concrete deliverable items.
   - Set "confirmed": true ONLY when the item is directly supported by a verbatim Confirmed quote in "sourceQuote".
   - For unresolved deliverables that still need client confirmation, set "confirmed": false, "sourceQuote": null, and prefix the text with "To be confirmed: ".
   - Set "checked": false for all items.

5. questions:
   - Provide 5-8 prioritized, concise, polite client questions to copy and send.
   - Priority must be "High", "Medium", or "Low".
   - Focus on the highest-risk gaps first (scope/pages, core features, deadline, content ownership, budget, definition of done).

OUTPUT FORMAT (return ONLY valid JSON, no markdown fences, no commentary):
{
  "reviewItems": [
    {
      "id": "rev-1",
      "category": "Project Goal",
      "label": "Confirmed" | "Unclear" | "Missing",
      "quote": "exact substring or null",
      "note": "concise note"
    }
  ],
  "vagueTerms": [
    {
      "id": "vague-1",
      "term": "modern",
      "quote": "Build a modern website quickly",
      "openDecision": "What visual style, references, or layout direction does 'modern' mean?"
    }
  ],
  "brief": {
    "projectSummary": "Confirmed summary or To be confirmed",
    "goal": "...",
    "targetAudience": "...",
    "pagesOrScope": "...",
    "features": "...",
    "contentAndAssets": "...",
    "timeline": "...",
    "budget": "...",
    "definitionOfDone": "...",
    "constraints": "..."
  },
  "checklist": [
    {
      "id": "chk-1",
      "text": "Deliverable text",
      "confirmed": true,
      "sourceQuote": "exact substring or null",
      "checked": false
    }
  ],
  "questions": [
    {
      "id": "q-1",
      "priority": "High" | "Medium" | "Low",
      "category": "Scope & Pages",
      "question": "Short, ready-to-send question for the client?",
      "reason": "Why this matters before starting work."
    }
  ]
}`;

export function buildUserPrompt(requestText: string): string {
  return `Analyze the following client project request. Every quote MUST appear word for word in the text between the delimiters.

<<<CLIENT_REQUEST
${requestText}
CLIENT_REQUEST>>>`;
}

export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    reviewItems: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          category: { type: "STRING" },
          label: { type: "STRING", enum: ["Confirmed", "Unclear", "Missing"] },
          quote: { type: "STRING", nullable: true },
          note: { type: "STRING" },
        },
        required: ["id", "category", "label", "quote", "note"],
      },
    },
    vagueTerms: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          term: { type: "STRING" },
          quote: { type: "STRING" },
          openDecision: { type: "STRING" },
        },
        required: ["id", "term", "quote", "openDecision"],
      },
    },
    brief: {
      type: "OBJECT",
      properties: {
        projectSummary: { type: "STRING" },
        goal: { type: "STRING" },
        targetAudience: { type: "STRING" },
        pagesOrScope: { type: "STRING" },
        features: { type: "STRING" },
        contentAndAssets: { type: "STRING" },
        timeline: { type: "STRING" },
        budget: { type: "STRING" },
        definitionOfDone: { type: "STRING" },
        constraints: { type: "STRING" },
      },
      required: [
        "projectSummary",
        "goal",
        "targetAudience",
        "pagesOrScope",
        "features",
        "contentAndAssets",
        "timeline",
        "budget",
        "definitionOfDone",
        "constraints",
      ],
    },
    checklist: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          text: { type: "STRING" },
          confirmed: { type: "BOOLEAN" },
          sourceQuote: { type: "STRING", nullable: true },
          checked: { type: "BOOLEAN" },
        },
        required: ["id", "text", "confirmed", "sourceQuote", "checked"],
      },
    },
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          priority: { type: "STRING", enum: ["High", "Medium", "Low"] },
          category: { type: "STRING" },
          question: { type: "STRING" },
          reason: { type: "STRING" },
        },
        required: ["id", "priority", "category", "question", "reason"],
      },
    },
  },
  required: ["reviewItems", "vagueTerms", "brief", "checklist", "questions"],
} as const;

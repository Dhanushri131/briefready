import { VAGUE_TERM_RULES } from "./dataset";
import { type LLMAnalysis, TO_BE_CONFIRMED } from "./schema";

const EXTRA_VAGUE_TERMS: Array<{ term: string; openDecision: string }> = [
  {
    term: "cheap",
    openDecision:
      "What budget range are you working with, and which features are optional?",
  },
  {
    term: "nice",
    openDecision:
      "Can you share 2-3 example websites or designs that match what you consider 'nice'?",
  },
  {
    term: "professional",
    openDecision:
      "Should the tone and visual style lean corporate, minimal, editorial, or bold?",
  },
  {
    term: "small",
    openDecision:
      "Exactly how many pages, screens, or deliverables are in scope?",
  },
  {
    term: "basic",
    openDecision:
      "Which exact features are mandatory in this 'basic' version vs. left for later?",
  },
  {
    term: "similar to",
    openDecision:
      "Which exact parts of the reference should we match vs. do differently?",
  },
  {
    term: "somehow",
    openDecision:
      "What specific workflow or technical approach do you expect here?",
  },
  {
    term: "etc",
    openDecision:
      "Please list every remaining item explicitly so nothing is assumed out of scope.",
  },
];

const VAGUE_LEXICON: Array<{ term: string; openDecision: string }> = [
  ...VAGUE_TERM_RULES.map((r) => ({
    term: r.term,
    openDecision: `${r.whyUnclear}: ${r.guidance}`,
  })),
  ...EXTRA_VAGUE_TERMS,
];

function extractSentenceWithMatch(text: string, regex: RegExp): string | null {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const s of sentences) {
    if (regex.test(s)) {
      return s.length > 180 ? s.slice(0, 180).trim() : s;
    }
  }
  const match = regex.exec(text);
  return match ? match[0] : null;
}

/**
 * Deterministic, quote-backed fallback analyzer used when no LLM API key is
 * configured. Every quote it produces is lifted verbatim from `text`.
 */
export function runDemoAnalysis(text: string): LLMAnalysis {
  const vagueTerms = VAGUE_LEXICON.flatMap(({ term, openDecision }, idx) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "i");
    const match = regex.exec(text);
    if (!match) return [];
    const quote = extractSentenceWithMatch(text, regex) ?? match[0];
    return [
      {
        id: `vague-${idx + 1}`,
        term: match[0],
        quote,
        openDecision,
      },
    ];
  }).slice(0, 8);

  const hasExactDate =
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\b\d{1,2}\/\d{1,2}(\/\d{2,4})?|\bby\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\bin\s+\d+\s+(day|week|month)s?\b/i;
  const hasVagueTime = /\b(asap|quickly|soon|urgent|fast|rush|this month|next week)\b/i;
  const hasBudgetExact = /(\$|€|£|usd|eur|gbp|inr|rs\.?)\s*\d[\d,]*(\s*-\s*\$?\d[\d,]*)?/i;
  const hasBudgetVague = /\b(budget|affordable|cheap|reasonable|cost|price|quote)\b/i;
  const hasPagesExact = /\b(\d+\s*pages?|home\s*,|about|pricing|contact\s+page|landing\s+page|blog|portfolio|dashboard)\b/i;
  const hasFeatures = /\b(contact\s+form|booking|checkout|payment|stripe|login|auth|cms|filter|search|newsletter|analytics|calendar|api|integration)\b/i;
  const hasContent = /\b(copy|content|logo|brand\s+guidelines|photos|images|text|assets|figma|wireframe|script)\b/i;
  const hasGoal = /\b(website|web\s+app|app|store|redesign|landing\s+page|portfolio|platform|site|brand)\b/i;
  const hasAudience = /\b(for\s+(our|small|local|b2b|b2c|young|new|startup|enterprise|dental|clinic|restaurant|fitness|saas|customers|clients|students|teams|freelancers))/i;
  const hasDone = /\b(done\s+when|acceptance|deliverables?|handover|handoff|deployed|live\s+on|vercel|webflow|shopify|wordpress|lighthouse|qa|testing|revision)\b/i;
  const hasDesign = /\b(modern|minimal|clean|bold|dark\s+mode|light\s+mode|brand|colors?|palette|figma|reference|inspiration)\b/i;
  const hasTech = /\b(next\.?js|react|webflow|shopify|wordpress|wix|squarespace|framer|tailwind|vercel|stripe|hubspot|mailchimp|seo|mobile)\b/i;

  const goalQuote = extractSentenceWithMatch(text, hasGoal);
  const pagesQuote = extractSentenceWithMatch(text, hasPagesExact);
  const featuresQuote = extractSentenceWithMatch(text, hasFeatures);
  const contentQuote = extractSentenceWithMatch(text, hasContent);
  const designQuote = extractSentenceWithMatch(text, hasDesign);
  const exactTimeQuote = extractSentenceWithMatch(text, hasExactDate);
  const vagueTimeQuote = extractSentenceWithMatch(text, hasVagueTime);
  const exactBudgetQuote = extractSentenceWithMatch(text, hasBudgetExact);
  const vagueBudgetQuote = extractSentenceWithMatch(text, hasBudgetVague);
  const doneQuote = extractSentenceWithMatch(text, hasDone);
  const audienceQuote = extractSentenceWithMatch(text, hasAudience);
  const techQuote = extractSentenceWithMatch(text, hasTech);

  const hasExactPageCount = /\b\d+\s*pages?\b/i.test(text);

  const reviewItems: LLMAnalysis["reviewItems"] = [
    {
      id: "rev-1",
      category: "Project Goal",
      label: goalQuote ? (/\b(modern|simple|nice|small|basic)\b/i.test(goalQuote) && !hasExactPageCount ? "Unclear" : "Confirmed") : "Missing",
      quote: goalQuote,
      note: goalQuote
        ? "The request names the type of project, though business outcomes should be double-checked."
        : "No clear project goal or deliverable type is stated.",
    },
    {
      id: "rev-2",
      category: "Scope & Pages",
      label: hasExactPageCount ? "Confirmed" : pagesQuote ? "Unclear" : "Missing",
      quote: pagesQuote,
      note: hasExactPageCount
        ? "Explicit page count is mentioned in the request."
        : pagesQuote
          ? "Some pages or areas are hinted at, but the full page/section list is not confirmed."
          : "No page count, screen list, or site structure is specified.",
    },
    {
      id: "rev-3",
      category: "Features & Functionality",
      label: featuresQuote ? "Confirmed" : "Missing",
      quote: featuresQuote,
      note: featuresQuote
        ? "Specific functionality is named in the request; confirm edge cases and third-party accounts."
        : "Required features (forms, booking, CMS, auth, payments, etc.) are not stated.",
    },
    {
      id: "rev-4",
      category: "Content & Assets",
      label: contentQuote ? "Unclear" : "Missing",
      quote: contentQuote,
      note: contentQuote
        ? "Content or assets are mentioned; verify who supplies final copy, photos, and brand files and when."
        : "It is not specified who provides copywriting, photography, logo, or brand assets.",
    },
    {
      id: "rev-5",
      category: "Design & Brand",
      label: designQuote ? "Unclear" : "Missing",
      quote: designQuote,
      note: designQuote
        ? "Visual direction uses subjective wording or partial cues; request concrete references."
        : "No visual style, brand guidelines, or reference sites are provided.",
    },
    {
      id: "rev-6",
      category: "Timeline & Deadline",
      label: exactTimeQuote ? "Confirmed" : vagueTimeQuote ? "Unclear" : "Missing",
      quote: exactTimeQuote ?? vagueTimeQuote,
      note: exactTimeQuote
        ? "A concrete timeframe or date is stated in the request."
        : vagueTimeQuote
          ? "Urgency is mentioned without a concrete target date."
          : "No deadline, launch date, or review schedule is given.",
    },
    {
      id: "rev-7",
      category: "Budget & Constraints",
      label: exactBudgetQuote ? "Confirmed" : vagueBudgetQuote ? "Unclear" : "Missing",
      quote: exactBudgetQuote ?? vagueBudgetQuote,
      note: exactBudgetQuote
        ? "A numeric budget is mentioned in the request."
        : vagueBudgetQuote
          ? "Budget is referenced without a confirmed range or cap."
          : "No budget range or cost constraint is mentioned.",
    },
    {
      id: "rev-8",
      category: "Definition of Done",
      label: doneQuote ? "Unclear" : "Missing",
      quote: doneQuote,
      note: doneQuote
        ? "Handover or launch hints appear, but acceptance criteria and revision rounds should be agreed."
        : "No acceptance criteria, testing bar, revision limit, or handover process is defined.",
    },
    {
      id: "rev-9",
      category: "Target Audience",
      label: audienceQuote ? "Confirmed" : "Missing",
      quote: audienceQuote,
      note: audienceQuote
        ? "An audience or business context is referenced in the request."
        : "Target users/customers are not specified.",
    },
    {
      id: "rev-10",
      category: "Technical Requirements",
      label: techQuote ? "Confirmed" : "Missing",
      quote: techQuote,
      note: techQuote
        ? "Technical platform or tool preference is mentioned."
        : "No hosting, CMS, platform, or integration requirements are specified.",
    },
  ];

  const isConfirmed = (cat: string) =>
    reviewItems.find((r) => r.category === cat)?.label === "Confirmed";

  const brief: LLMAnalysis["brief"] = {
    projectSummary: isConfirmed("Project Goal") && goalQuote ? goalQuote : TO_BE_CONFIRMED,
    goal: isConfirmed("Project Goal") && goalQuote ? goalQuote : TO_BE_CONFIRMED,
    targetAudience: isConfirmed("Target Audience") && audienceQuote ? audienceQuote : TO_BE_CONFIRMED,
    pagesOrScope: isConfirmed("Scope & Pages") && pagesQuote ? pagesQuote : TO_BE_CONFIRMED,
    features: isConfirmed("Features & Functionality") && featuresQuote ? featuresQuote : TO_BE_CONFIRMED,
    contentAndAssets: TO_BE_CONFIRMED,
    timeline: isConfirmed("Timeline & Deadline") && exactTimeQuote ? exactTimeQuote : TO_BE_CONFIRMED,
    budget: isConfirmed("Budget & Constraints") && exactBudgetQuote ? exactBudgetQuote : TO_BE_CONFIRMED,
    definitionOfDone: TO_BE_CONFIRMED,
    constraints: isConfirmed("Technical Requirements") && techQuote ? techQuote : TO_BE_CONFIRMED,
  };

  const checklist: LLMAnalysis["checklist"] = [];
  if (isConfirmed("Scope & Pages") && pagesQuote) {
    checklist.push({
      id: "chk-1",
      text: `Deliver confirmed scope: ${pagesQuote}`,
      confirmed: true,
      sourceQuote: pagesQuote,
      checked: false,
    });
  } else {
    checklist.push({
      id: "chk-1",
      text: `${TO_BE_CONFIRMED}: Final list of pages / screens / sections`,
      confirmed: false,
      sourceQuote: null,
      checked: false,
    });
  }

  if (isConfirmed("Features & Functionality") && featuresQuote) {
    checklist.push({
      id: "chk-2",
      text: `Implement stated functionality: ${featuresQuote}`,
      confirmed: true,
      sourceQuote: featuresQuote,
      checked: false,
    });
  } else {
    checklist.push({
      id: "chk-2",
      text: `${TO_BE_CONFIRMED}: Required interactive features and integrations`,
      confirmed: false,
      sourceQuote: null,
      checked: false,
    });
  }

  if (isConfirmed("Technical Requirements") && techQuote) {
    checklist.push({
      id: "chk-3",
      text: `Build/configure on stated stack or platform: ${techQuote}`,
      confirmed: true,
      sourceQuote: techQuote,
      checked: false,
    });
  }

  checklist.push(
    {
      id: "chk-4",
      text: `${TO_BE_CONFIRMED}: Design direction approval (references, brand colors, typography)`,
      confirmed: false,
      sourceQuote: null,
      checked: false,
    },
    {
      id: "chk-5",
      text: `${TO_BE_CONFIRMED}: Final copy, images, logo, and asset handover`,
      confirmed: false,
      sourceQuote: null,
      checked: false,
    },
    {
      id: "chk-6",
      text: `${TO_BE_CONFIRMED}: Revision limit, QA checklist, and launch sign-off criteria`,
      confirmed: false,
      sourceQuote: null,
      checked: false,
    }
  );

  const questions: LLMAnalysis["questions"] = [];
  if (!isConfirmed("Scope & Pages")) {
    questions.push({
      id: "q-1",
      priority: "High",
      category: "Scope & Pages",
      question: "How many pages or sections do you need, and can you list each one?",
      reason: "Prevents scope creep by locking the exact deliverables before quoting.",
    });
  }
  if (!isConfirmed("Features & Functionality")) {
    questions.push({
      id: "q-2",
      priority: "High",
      category: "Features & Functionality",
      question: "Which specific features are must-haves for launch (e.g., contact form, booking, CMS, payments, or analytics)?",
      reason: "Core functionality drives most of the build time and technical risk.",
    });
  }
  if (!isConfirmed("Timeline & Deadline")) {
    questions.push({
      id: "q-3",
      priority: "High",
      category: "Timeline & Deadline",
      question: "What is your target launch date, and are there any hard deadlines or events tied to it?",
      reason: "Turns vague urgency into a realistic schedule with review milestones.",
    });
  }
  questions.push({
    id: "q-4",
    priority: "High",
    category: "Content & Assets",
    question: "Will you provide final copy, photos, logo, and brand assets, and when will they be ready?",
    reason: "Missing content is the most common reason projects stall.",
  });
  if (!isConfirmed("Budget & Constraints")) {
    questions.push({
      id: "q-5",
      priority: "Medium",
      category: "Budget & Constraints",
      question: "Do you have a target budget range in mind so I can tailor the scope accordingly?",
      reason: "Helps align feature depth with available budget early.",
    });
  }
  questions.push({
    id: "q-6",
    priority: "Medium",
    category: "Design & Brand",
    question: "Could you share 2–3 reference sites or designs you like and what you like about them?",
    reason: "Replaces subjective words like 'modern' or 'clean' with concrete taste references.",
  });
  questions.push({
    id: "q-7",
    priority: "Medium",
    category: "Definition of Done",
    question: "What does 'done' look like for this project (e.g., live deployment, mobile testing, CMS handover, and number of revision rounds)?",
    reason: "Avoids open-ended revision cycles and unclear sign-off.",
  });
  if (!isConfirmed("Technical Requirements")) {
    questions.push({
      id: "q-8",
      priority: "Low",
      category: "Technical Requirements",
      question: "Do you already have a preferred platform, hosting account, or domain (e.g., Webflow, Shopify, WordPress, Vercel)?",
      reason: "Clarifies setup access and ongoing maintenance expectations.",
    });
  }

  return {
    reviewItems,
    vagueTerms,
    brief,
    checklist,
    questions: questions.slice(0, 8),
  };
}

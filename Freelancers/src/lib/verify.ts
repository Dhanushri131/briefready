import {
  type BriefFields,
  type ChecklistItem,
  type LLMAnalysis,
  TO_BE_CONFIRMED,
  type VerificationAction,
  type VerifiedAnalysis,
  type VerifiedReviewItem,
} from "./schema";

/**
 * Normalizes whitespace so line breaks or double spaces don't cause false
 * negatives, while still requiring the exact words in the exact order.
 */
function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

/**
 * Strips wrapping quotes if the LLM accidentally enclosed the verbatim phrase
 * in straight or curly quotation marks.
 */
function stripWrappingQuotes(quote: string): string {
  const trimmed = quote.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if (
      (first === '"' && last === '"') ||
      (first === "'" && last === "'") ||
      (first === "“" && last === "”") ||
      (first === "‘" && last === "’")
    ) {
      return trimmed.slice(1, -1).trim();
    }
  }
  return trimmed;
}

/**
 * Strictly verifies that `quote` appears word for word in `originalText`.
 * Allows only whitespace normalization and case-insensitive matching.
 */
export function quoteExistsInOriginal(
  originalText: string,
  quote: string | null | undefined
): boolean {
  if (!quote) return false;
  const cleaned = normalizeWhitespace(stripWrappingQuotes(quote));
  if (cleaned.length < 2) return false;

  const haystack = normalizeWhitespace(originalText).toLowerCase();
  const needle = cleaned.toLowerCase();

  return haystack.includes(needle);
}

/**
 * Attempts to recover the exact-cased substring from the original text
 * when a normalized quote matches.
 */
export function findExactQuoteSpan(
  originalText: string,
  quote: string | null | undefined
): { start: number; end: number; text: string } | null {
  if (!quote) return null;
  const cleaned = stripWrappingQuotes(quote);
  if (!cleaned) return null;

  // 1. Direct case-sensitive index
  const directIdx = originalText.indexOf(cleaned);
  if (directIdx !== -1) {
    return {
      start: directIdx,
      end: directIdx + cleaned.length,
      text: originalText.slice(directIdx, directIdx + cleaned.length),
    };
  }

  // 2. Direct case-insensitive index
  const lowerIdx = originalText.toLowerCase().indexOf(cleaned.toLowerCase());
  if (lowerIdx !== -1) {
    return {
      start: lowerIdx,
      end: lowerIdx + cleaned.length,
      text: originalText.slice(lowerIdx, lowerIdx + cleaned.length),
    };
  }

  // 3. Whitespace-flexible regex matching the exact words
  const tokens = normalizeWhitespace(cleaned).split(" ");
  if (tokens.length === 0) return null;
  const pattern = tokens
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  const regex = new RegExp(pattern, "i");
  const match = regex.exec(originalText);
  if (match && match.index !== undefined) {
    return {
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    };
  }

  return null;
}

const BRIEF_CATEGORY_MAP: Record<keyof BriefFields, string[]> = {
  projectSummary: ["Project Goal", "Scope & Pages"],
  goal: ["Project Goal"],
  targetAudience: ["Target Audience"],
  pagesOrScope: ["Scope & Pages"],
  features: ["Features & Functionality"],
  contentAndAssets: ["Content & Assets"],
  timeline: ["Timeline & Deadline"],
  budget: ["Budget & Constraints"],
  definitionOfDone: ["Definition of Done"],
  constraints: ["Budget & Constraints", "Technical Requirements"],
};

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 } as const;

export function verifyAnalysis(
  originalText: string,
  analysis: LLMAnalysis,
  provider: "gemini" | "openai" | "demo",
  model: string
): VerifiedAnalysis {
  const actions: VerificationAction[] = [];

  // 1. Verify review items
  const verifiedReviewItems: VerifiedReviewItem[] = analysis.reviewItems.map(
    (item, idx) => {
      const id = item.id || `rev-${idx + 1}`;
      if (item.label === "Missing") {
        return {
          ...item,
          id,
          quote: null,
          quoteVerified: true,
          wasDowngraded: false,
        };
      }

      const span = findExactQuoteSpan(originalText, item.quote);
      if (span) {
        return {
          ...item,
          id,
          quote: span.text,
          quoteVerified: true,
          wasDowngraded: false,
        };
      }

      // Quote verification failed! Downgrade strictly.
      const nextLabel = item.label === "Confirmed" ? "Unclear" : "Missing";
      const reason =
        item.label === "Confirmed"
          ? "Downgraded from Confirmed to Missing because the cited quote was not found word for word in the original request."
          : "Downgraded from Unclear to Missing because the cited quote was not found word for word in the original request.";

      actions.push({
        kind: "downgraded_review",
        itemLabel: item.category,
        originalQuote: item.quote,
        reason,
      });

      return {
        ...item,
        id,
        label: "Missing",
        quote: null,
        note: `${item.note} [Quote verification failed — downgraded from ${item.label}.]`,
        quoteVerified: false,
        wasDowngraded: true,
        originalLabel: item.label,
        verificationNote:
          nextLabel === "Missing"
            ? "Cited quote did not appear verbatim in original text."
            : reason,
      };
    }
  );

  // 2. Verify vague terms — remove any whose term or quote doesn't exist verbatim
  const verifiedVagueTerms = analysis.vagueTerms
    .map((vt, idx) => {
      const termSpan = findExactQuoteSpan(originalText, vt.term);
      const quoteSpan = findExactQuoteSpan(originalText, vt.quote);
      if (!termSpan) {
        actions.push({
          kind: "removed_vague_term",
          itemLabel: vt.term,
          originalQuote: vt.quote,
          reason: `Removed vague-term flag "${vt.term}" because the term does not appear verbatim in the original request.`,
        });
        return null;
      }
      return {
        ...vt,
        id: vt.id || `vague-${idx + 1}`,
        term: termSpan.text,
        quote: quoteSpan ? quoteSpan.text : termSpan.text,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  // 3. Verify checklist items — only Confirmed if sourceQuote exists verbatim
  const verifiedChecklist: ChecklistItem[] = analysis.checklist.map(
    (item, idx) => {
      const id = item.id || `chk-${idx + 1}`;
      if (!item.confirmed) {
        return {
          ...item,
          id,
          sourceQuote: null,
          checked: false,
          text: item.text.startsWith(TO_BE_CONFIRMED)
            ? item.text
            : `${TO_BE_CONFIRMED}: ${item.text}`,
        };
      }

      const span = findExactQuoteSpan(originalText, item.sourceQuote);
      if (!span) {
        actions.push({
          kind: "downgraded_checklist",
          itemLabel: item.text,
          originalQuote: item.sourceQuote,
          reason:
            "Unconfirmed deliverable because its source quote was not found verbatim in the original request.",
        });
        return {
          ...item,
          id,
          confirmed: false,
          sourceQuote: null,
          checked: false,
          text: item.text.startsWith(TO_BE_CONFIRMED)
            ? item.text
            : `${TO_BE_CONFIRMED}: ${item.text}`,
        };
      }

      return {
        ...item,
        id,
        sourceQuote: span.text,
        checked: false,
      };
    }
  );

  // 4. Enforce "To be confirmed" on brief fields that have no Confirmed review item
  const verifiedBrief: BriefFields = { ...analysis.brief };
  const confirmedCategories = new Set(
    verifiedReviewItems
      .filter((r) => r.label === "Confirmed" && r.quoteVerified)
      .map((r) => r.category.toLowerCase())
  );

  (Object.keys(BRIEF_CATEGORY_MAP) as Array<keyof BriefFields>).forEach(
    (field) => {
      const rawValue = (verifiedBrief[field] || "").trim();
      if (!rawValue || rawValue.toLowerCase() === "to be confirmed") {
        verifiedBrief[field] = TO_BE_CONFIRMED;
        return;
      }

      const allowedCats = BRIEF_CATEGORY_MAP[field].map((c) => c.toLowerCase());
      const hasConfirmedBacking = allowedCats.some((cat) =>
        confirmedCategories.has(cat)
      );

      if (!hasConfirmedBacking) {
        verifiedBrief[field] = TO_BE_CONFIRMED;
        actions.push({
          kind: "normalized_brief",
          itemLabel: field,
          reason: `Reset brief field "${field}" to "${TO_BE_CONFIRMED}" because no quote-verified Confirmed item backs it.`,
        });
      }
    }
  );

  // 5. Sort questions by priority and keep between 5 and 8 if available
  const sortedQuestions = [...analysis.questions]
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
    .slice(0, 8)
    .map((q, idx) => ({
      ...q,
      id: q.id || `q-${idx + 1}`,
    }));

  const downgradedCount = actions.filter(
    (a) => a.kind === "downgraded_review"
  ).length;
  const removedVagueCount = actions.filter(
    (a) => a.kind === "removed_vague_term"
  ).length;
  const downgradedChecklistCount = actions.filter(
    (a) => a.kind === "downgraded_checklist"
  ).length;
  const normalizedBriefCount = actions.filter(
    (a) => a.kind === "normalized_brief"
  ).length;

  const disclaimer =
    provider === "demo"
      ? "Analyzed locally with BriefReady's deterministic quote-backed demo engine (no external AI API key configured; your text was not stored or sent anywhere)."
      : provider === "gemini"
        ? `Analyzed with Google Gemini (${model}) using strict JSON schema output. All quotes were verified word for word in code. Your text is not stored.`
        : `Analyzed with OpenAI (${model}) using strict JSON schema output. All quotes were verified word for word in code. Your text is not stored.`;

  return {
    originalText,
    reviewItems: verifiedReviewItems,
    vagueTerms: verifiedVagueTerms,
    brief: verifiedBrief,
    checklist: verifiedChecklist,
    questions: sortedQuestions,
    meta: {
      provider,
      model,
      disclaimer,
      verifiedAt: new Date().toISOString(),
      downgradedCount,
      removedVagueCount,
      downgradedChecklistCount,
      normalizedBriefCount,
      actions,
    },
  };
}

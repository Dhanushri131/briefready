import type { ReviewItem } from "./schema";

export type ClarificationChannel = "whatsapp" | "email" | "slack";
export type ClarificationTone = "friendly" | "professional" | "urgent";

export interface ClarificationItem {
  id: string;
  kind: "Unclear" | "Missing";
  category: string;
  promptLine: string;
  quote?: string | null;
}

export interface ClarificationState {
  channel: ClarificationChannel;
  tone: ClarificationTone;
  selectedItemIds: string[];
  draftText: string;
  subjectLine?: string;
  isAiGenerated: boolean;
}

export function extractClarificationItems(
  reviewItems: ReviewItem[]
): ClarificationItem[] {
  return reviewItems
    .filter((r) => r.label === "Unclear" || r.label === "Missing")
    .map((r) => ({
      id: r.id,
      kind: r.label as "Unclear" | "Missing",
      category: r.category,
      quote: r.quote,
      promptLine:
        r.label === "Unclear" && r.quote
          ? `${r.category} ("${r.quote.slice(0, 70)}${r.quote.length > 70 ? "..." : ""}") — ${r.note}`
          : `${r.category} — ${r.note}`,
    }));
}

function formatQuestionLine(item: ClarificationItem): string {
  if (item.kind === "Unclear" && item.quote) {
    return `You mentioned "${item.quote.slice(0, 65)}${item.quote.length > 65 ? "..." : ""}" — could you clarify ${item.category.toLowerCase()}?`;
  }
  return `Could you confirm ${item.category.toLowerCase()}? (${item.promptLine.split("—").pop()?.trim() || "Not specified yet"})`;
}

/**
 * Option A: 0-Token Deterministic Template Engine.
 * Builds channel- and tone-specific client follow-up drafts locally with zero LLM calls.
 */
export function buildClarificationDraft(params: {
  channel: ClarificationChannel;
  tone: ClarificationTone;
  domain: string;
  items: ClarificationItem[];
}): { draftText: string; subjectLine?: string } {
  const { channel, tone, domain, items } = params;

  const unclear = items.filter((i) => i.kind === "Unclear");
  const missing = items.filter((i) => i.kind === "Missing");

  if (items.length === 0) {
    return {
      subjectLine:
        channel === "email" ? `Quick follow-up on your ${domain} project` : undefined,
      draftText:
        channel === "email"
          ? `Hi there,\n\nThanks for sharing your ${domain} requirements. Everything looks clear on my side — let me know when you'd like to kick off!\n\nBest regards,\n[Your Name]`
          : `Thanks for sharing your ${domain} requirements! Everything looks clear on my side — ready to move forward whenever you are.`,
    };
  }

  // WHATSAPP: No subject line; 1-2 short lines per question; numbered; conversational; *bold* sparingly
  if (channel === "whatsapp") {
    const opener =
      tone === "friendly"
        ? `Hey! Thanks for sharing the details for your *${domain}* project 😊 Just a few quick questions so I can plan accurately:`
        : tone === "urgent"
          ? `Hi! To keep your *${domain}* timeline moving today, could you quickly confirm these points?`
          : `Hi, thank you for sending over the *${domain}* brief. Before I finalize the plan, could you clarify a few details?`;

    const closer =
      tone === "urgent"
        ? `Reply whenever you have a minute and I'll lock in the next steps right away!`
        : `No rush — short replies to each number work great!`;

    const lines = items.map((item, idx) => `${idx + 1}. ${formatQuestionLine(item)}`);
    return {
      draftText: [opener, "", ...lines, "", closer].join("\n"),
    };
  }

  // SLACK: Concise header; single-asterisk bold inline tags (*Deadline:*); numbered list for thread replies
  if (channel === "slack") {
    const header =
      tone === "friendly"
        ? `Quick follow-up on the *${domain}* brief 👋 — mind clarifying these in thread?`
        : tone === "urgent"
          ? `*Action needed (${domain}):* Please confirm these items so we can unblock scope today:`
          : `*${domain} — Quick Scope Clarifications:*`;

    const lines = items.map((item, idx) => {
      const tag = `*${item.category}:*`;
      const detail =
        item.kind === "Unclear" && item.quote
          ? `Clarify "${item.quote.slice(0, 55)}${item.quote.length > 55 ? "..." : ""}"`
          : item.promptLine.split("—").pop()?.trim() || "Please confirm requirements";
      return `${idx + 1}. ${tag} ${detail}`;
    });

    const footer =
      tone === "urgent"
        ? `Reply with numbers above to lock scope.`
        : `Feel free to reply inline by number.`;

    return {
      draftText: [header, "", ...lines, "", footer].join("\n"),
    };
  }

  // EMAIL: Subject line + structured salutation + grouped bullets (Quick clarifications vs Missing details) + formal sign-off
  const subjectLine =
    tone === "urgent"
      ? `Action needed: Quick details to finalize your ${domain} scope`
      : tone === "friendly"
        ? `Quick questions about your ${domain} project`
        : `Clarifications needed: ${domain} Project Requirements`;

  const salutation =
    tone === "friendly"
      ? `Hi there,\n\nThanks so much for reaching out about your ${domain} project! To make sure my proposal matches exactly what you need, could you share a few quick details?`
      : tone === "urgent"
        ? `Hi there,\n\nThank you for sharing your ${domain} requirements. To keep the schedule on track and finalize the scope today, please confirm the items below:`
        : `Hello,\n\nThank you for sharing the initial requirements for your ${domain} project. Before preparing the final scope and timeline, please help clarify the following points:`;

  const sections: string[] = [];
  if (unclear.length > 0) {
    sections.push(
      "Quick clarifications:",
      ...unclear.map((u) => `- ${u.category}: ${formatQuestionLine(u)}`)
    );
  }
  if (missing.length > 0) {
    if (sections.length > 0) sections.push("");
    sections.push(
      "Missing details:",
      ...missing.map((m) => `- ${m.category}: ${formatQuestionLine(m)}`)
    );
  }

  const cta =
    tone === "urgent"
      ? `A brief reply to the bullets above will allow me to send over the final plan right away.`
      : `Even a quick one-line reply to each point will help me prepare an accurate plan for you.`;

  const signOff =
    tone === "friendly" ? `Best,\n[Your Name]` : `Best regards,\n[Your Name]`;

  return {
    subjectLine,
    draftText: [salutation, "", ...sections, "", cta, "", signOff].join("\n"),
  };
}

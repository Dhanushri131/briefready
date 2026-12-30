import { z } from "zod";

export const REVIEW_CATEGORIES = [
  "Project Goal",
  "Scope & Pages",
  "Features & Functionality",
  "Content & Assets",
  "Design & Brand",
  "Timeline & Deadline",
  "Budget & Constraints",
  "Definition of Done",
  "Target Audience",
  "Technical Requirements",
] as const;

export const ReviewCategorySchema = z.enum(REVIEW_CATEGORIES);
export type ReviewCategory = z.infer<typeof ReviewCategorySchema>;

export const ItemLabelSchema = z.enum(["Confirmed", "Unclear", "Missing"]);
export type ItemLabel = z.infer<typeof ItemLabelSchema>;

export const ReviewItemSchema = z.object({
  id: z.string(),
  category: z.string().min(1),
  label: ItemLabelSchema,
  /**
   * Must be an exact verbatim substring of the original client request
   * for Confirmed and Unclear items. Null or empty for Missing items.
   */
  quote: z.string().nullable(),
  /** Concise explanation of what is confirmed, ambiguous, or missing. */
  note: z.string().min(1),
});

export type ReviewItem = z.infer<typeof ReviewItemSchema>;

export const VagueTermSchema = z.object({
  id: z.string(),
  /** Exact word or short phrase from the original request, e.g. "modern", "ASAP". */
  term: z.string().min(1),
  /** Longer verbatim excerpt containing the term for context highlighting. */
  quote: z.string().min(1),
  /** The specific decision this vague term leaves open. */
  openDecision: z.string().min(1),
});

export type VagueTerm = z.infer<typeof VagueTermSchema>;

export const PrioritySchema = z.enum(["High", "Medium", "Low"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const ClientQuestionSchema = z.object({
  id: z.string(),
  priority: PrioritySchema,
  category: z.string().min(1),
  question: z.string().min(1),
  /** Why asking this prevents rework or misaligned expectations. */
  reason: z.string().min(1),
});

export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const ChecklistItemSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  /** Only true if strictly backed by a Confirmed quote in the request. */
  confirmed: z.boolean(),
  sourceQuote: z.string().nullable(),
  checked: z.boolean().default(false),
});

export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const BriefFieldsSchema = z.object({
  projectSummary: z.string().min(1),
  goal: z.string().min(1),
  targetAudience: z.string().min(1),
  pagesOrScope: z.string().min(1),
  features: z.string().min(1),
  contentAndAssets: z.string().min(1),
  timeline: z.string().min(1),
  budget: z.string().min(1),
  definitionOfDone: z.string().min(1),
  constraints: z.string().min(1),
});

export type BriefFields = z.infer<typeof BriefFieldsSchema>;

export const LLMAnalysisSchema = z.object({
  reviewItems: z.array(ReviewItemSchema),
  vagueTerms: z.array(VagueTermSchema),
  brief: BriefFieldsSchema,
  checklist: z.array(ChecklistItemSchema),
  questions: z.array(ClientQuestionSchema).min(1).max(10),
});

export type LLMAnalysis = z.infer<typeof LLMAnalysisSchema>;

export interface VerificationAction {
  kind: "downgraded_review" | "removed_vague_term" | "downgraded_checklist" | "normalized_brief";
  itemLabel: string;
  originalQuote?: string | null;
  reason: string;
}

export interface VerifiedReviewItem extends ReviewItem {
  quoteVerified: boolean;
  wasDowngraded: boolean;
  originalLabel?: ItemLabel;
  verificationNote?: string;
}

export interface AnalysisMeta {
  provider: "gemini" | "openai" | "demo";
  model: string;
  disclaimer: string;
  verifiedAt: string;
  downgradedCount: number;
  removedVagueCount: number;
  downgradedChecklistCount: number;
  normalizedBriefCount: number;
  actions: VerificationAction[];
}

export interface VerifiedAnalysis {
  originalText: string;
  reviewItems: VerifiedReviewItem[];
  vagueTerms: VagueTerm[];
  brief: BriefFields;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  meta: AnalysisMeta;
}

export const TO_BE_CONFIRMED = "To be confirmed";

export const MAX_INPUT_CHARS = 12000;
export const MIN_INPUT_CHARS = 15;

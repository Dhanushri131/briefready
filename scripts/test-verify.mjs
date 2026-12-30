/**
 * Standalone quote-verification test suite (zero external dependencies).
 * Run with: npm run test:verify
 */
import assert from "node:assert/strict";

function normalizeWhitespace(input) {
  return input.replace(/\s+/g, " ").trim();
}

function stripWrappingQuotes(quote) {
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

function quoteExistsInOriginal(originalText, quote) {
  if (!quote) return false;
  const cleaned = normalizeWhitespace(stripWrappingQuotes(quote));
  if (cleaned.length < 2) return false;
  return normalizeWhitespace(originalText).toLowerCase().includes(cleaned.toLowerCase());
}

const CASES = [
  {
    name: "Exact verbatim quote passes",
    original: "Build a modern website quickly for our dental clinic.",
    quote: "modern website quickly",
    expected: true,
  },
  {
    name: "Line-break normalized quote passes",
    original: "Build a modern\n  website   quickly for our clinic.",
    quote: "modern website quickly",
    expected: true,
  },
  {
    name: "Wrapped quotation marks stripped and passes",
    original: "Need a simple Shopify store ASAP.",
    quote: '"simple Shopify store ASAP"',
    expected: true,
  },
  {
    name: "Paraphrased / hallucinated quote fails",
    original: "Build a modern website quickly for our dental clinic.",
    quote: "Build a 5-page dental website in two weeks",
    expected: false,
  },
  {
    name: "Ellipsis-stitched non-adjacent quote fails",
    original: "We have a logo. Budget is around $2,500.",
    quote: "logo ... $2,500",
    expected: false,
  },
  {
    name: "Case-insensitive exact phrase passes",
    original: "Need it live by June 15 for our grand reopening.",
    quote: "live by june 15",
    expected: true,
  },
  {
    name: "Empty or null quote fails",
    original: "Any project text here.",
    quote: null,
    expected: false,
  },
  {
    name: "Invented budget fails",
    original: "Looking to launch next week if possible.",
    quote: "$5,000 budget",
    expected: false,
  },
  {
    name: "Invented page count fails",
    original: "Hey! Need a clean, minimal portfolio site.",
    quote: "Home, About, Portfolio, Contact",
    expected: false,
  },
  {
    name: "Exact single-word vague term passes",
    original: "Keep it simple and clean.",
    quote: "simple",
    expected: true,
  },
  {
    name: "Absent vague term fails",
    original: "We need a 5-page WordPress website by Friday.",
    quote: "modern",
    expected: false,
  },
  {
    name: "Exact multi-sentence excerpt passes",
    original: "Budget is $4,000-$5,500. Include 2 rounds of revisions.",
    quote: "Budget is $4,000-$5,500.",
    expected: true,
  },
];

let passed = 0;
for (const tc of CASES) {
  const actual = quoteExistsInOriginal(tc.original, tc.quote);
  assert.equal(actual, tc.expected, `FAILED: ${tc.name}`);
  console.log(`PASS: ${tc.name}`);
  passed++;
}

console.log(`\n${passed}/${CASES.length} quote-verification checks passed.`);

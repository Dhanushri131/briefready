import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  FileDown,
  HelpCircle,
  Layers,
  MessageSquareText,
  Palette,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  ALL_DATASET_PROFILES,
  CLASSIFICATION_RULES,
  DATASET_STATS,
} from "@/lib/dataset";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Quote-Backed Analysis",
    description:
      "Every Confirmed and Unclear item is verified word-for-word against the client’s original message so nothing is ever hallucinated.",
    color: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  {
    icon: MessageSquareText,
    title: "AI Chatbot Assistant",
    description:
      "ChatGPT-style workspace where you paste WhatsApp, email, or Slack briefs, attach text files, and ask follow-up project questions.",
    color: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  },
  {
    icon: Layers,
    title: "Smart Feature Suggestions",
    description:
      "Select, reject, or skip dataset-curated features for Healthcare, E-commerce, SaaS, Restaurants, Education, and mixed domains.",
    color: "bg-blue-50 text-blue-700 ring-blue-200/70",
  },
  {
    icon: Palette,
    title: "Tech, Layout & Colour Palettes",
    description:
      "Get tailored tech stack ideas, UI layout structures, and HEX colour palettes drawn directly from the BriefReady catalogue.",
    color: "bg-violet-50 text-violet-700 ring-violet-200/70",
  },
  {
    icon: Cpu,
    title: "Hybrid AI Token-Saver",
    description:
      "Searches the local Knowledge Base & cache first (0 API tokens), then routes to Groq, Gemini, OpenAI, or local Ollama only when needed.",
    color: "bg-amber-50 text-amber-700 ring-amber-200/70",
  },
  {
    icon: FileDown,
    title: "Editable Brief & PDF Export",
    description:
      "Review, edit, save, copy, and download a structured project brief as a print-ready PDF or Markdown file before starting dev.",
    color: "bg-rose-50 text-rose-700 ring-rose-200/70",
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Knowledge Base & Cache",
    badge: "0 tokens",
    desc: "Checks extracted domain profiles, rules, vague terms, palettes, and previously cached Q&A first.",
    tone: "border-emerald-200 bg-emerald-50/70 text-emerald-800",
  },
  {
    step: "02",
    title: "Groq / Gemini Free Tier",
    badge: "Low cost",
    desc: "Calls fast, free-tier or low-cost LLMs for custom reasoning and novel client requirements.",
    tone: "border-indigo-200 bg-indigo-50/70 text-indigo-800",
  },
  {
    step: "03",
    title: "Local Ollama & Verifier",
    badge: "Offline-ready",
    desc: "Optional local model fallback plus strict word-for-word quote verification before showing results.",
    tone: "border-slate-200 bg-slate-100/80 text-slate-800",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="hover:opacity-90 transition">
            <BrandLogo subtitle="AI Freelancer Assistant" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition">
              How it works
            </a>
            <a href="#hybrid-ai" className="hover:text-slate-900 transition">
              Hybrid AI
            </a>
            <a href="#domains" className="hover:text-slate-900 transition">
              Knowledge Base
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-indigo-50/35 to-slate-50">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[62rem] -translate-x-1/2 rounded-full bg-indigo-200/30 blur-3xl"
          />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="mx-auto max-w-3xl text-center animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Hybrid AI · Quote-Verified · {DATASET_STATS.domainCount} Domains &amp; {DATASET_STATS.subdomainCount} Subdomains
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Turn messy client chats into{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                  clear project briefs
                </span>
              </h1>

              <p className="mt-5 text-lg leading-relaxed text-slate-600 sm:text-xl">
                Paste a WhatsApp message, email, or project note. BriefReady
                separates what is{" "}
                <strong className="font-semibold text-emerald-700">Confirmed</strong>,{" "}
                <strong className="font-semibold text-amber-700">Unclear</strong>, and{" "}
                <strong className="font-semibold text-rose-700">Missing</strong>,
                recommends features and colour palettes, and builds a client-ready PDF brief.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/dashboard"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 transition"
                >
                  Open Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 transition"
                >
                  Create Free Account
                </Link>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                No credit card required · Works locally with 0 AI API tokens using the built-in dataset
              </p>
            </div>

            {/* Visual 3-card preview */}
            <div className="mt-14 grid gap-4 md:grid-cols-3 animate-fade-up">
              <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmed
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    CLS-R01
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  Doctor profiles &amp; appointment requests
                </p>
                <p className="mt-2 rounded-lg bg-emerald-50/80 px-3 py-2 text-xs italic text-emerald-900 border border-emerald-100">
                  “The clinic website must show doctor profiles and allow appointment requests.”
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Unclear
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    CLS-R02
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  Vague design &amp; timeline expectations
                </p>
                <p className="mt-2 rounded-lg bg-amber-50/80 px-3 py-2 text-xs italic text-amber-900 border border-amber-100">
                  “Make it <span className="underline decoration-amber-400 font-medium">modern</span>,{" "}
                  <span className="underline decoration-amber-400 font-medium">fast</span>, and launch{" "}
                  <span className="underline decoration-amber-400 font-medium">ASAP</span>.”
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Missing
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    CLS-R03
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  Online payment &amp; budget range
                </p>
                <p className="mt-2 rounded-lg bg-rose-50/80 px-3 py-2 text-xs text-rose-900 border border-rose-100">
                  Not stated in the client request. Ask the client before quoting or adding to scope.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything freelancers need before writing line one
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built to stop scope creep, speed up discovery calls, and keep client
              expectations 100% transparent.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md hover:border-indigo-200"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${feat.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-slate-200 bg-white py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                From raw message to signed-off brief in 3 steps
              </h2>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                {
                  num: "1",
                  title: "Paste or attach client requirements",
                  desc: "Drop in a WhatsApp thread, email, Slack note, or upload a .txt/.md file right inside the chatbot workspace.",
                },
                {
                  num: "2",
                  title: "Review & approve recommendations",
                  desc: "Inspect Confirmed, Unclear, and Missing items with exact quotes. Use Yes / No / Not Sure / Skip and pick features, tech & palettes.",
                },
                {
                  num: "3",
                  title: "Edit, save & export your brief",
                  desc: "Fine-tune deliverables and client questions in the editable brief, save it to your dashboard, copy, or download as PDF.",
                },
              ].map((s) => (
                <div key={s.num} className="relative rounded-2xl bg-slate-50 p-6 border border-slate-200/80">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white shadow-sm">
                    {s.num}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Hybrid AI Token Saver */}
        <section id="hybrid-ai" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 p-8 text-white shadow-xl sm:p-12">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
                  <Zap className="h-3.5 w-3.5" />
                  Hybrid AI Architecture
                </span>
                <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                  Built to minimise API token costs
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                  BriefReady checks its curated dataset and local cache before
                  ever calling an external AI API. That keeps responses fast,
                  predictable, and affordable — even offline.
                </p>
                <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-indigo-100">
                  <span className="rounded-lg bg-white/10 px-3 py-1.5">
                    {CLASSIFICATION_RULES.length} Classification Rules
                  </span>
                  <span className="rounded-lg bg-white/10 px-3 py-1.5">
                    Exact Quote Verifier
                  </span>
                  <span className="rounded-lg bg-white/10 px-3 py-1.5">
                    Mixed-Domain Support
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {PIPELINE_STEPS.map((p) => (
                  <div
                    key={p.step}
                    className="rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {p.step}. {p.title}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${p.tone}`}
                      >
                        {p.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {p.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Knowledge Base Domains */}
        <section id="domains" className="border-t border-slate-200 bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  <Database className="h-3.5 w-3.5" />
                  Pre-Loaded Dataset
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  Domain-ready templates &amp; palettes
                </h2>
              </div>
              <Link
                href="/dashboard?tab=knowledge-base"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Explore Knowledge Base
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ALL_DATASET_PROFILES.slice(0, 8).map((dom) => (
                <div
                  key={dom.profileId}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 hover:bg-white hover:shadow-sm transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {dom.profileId}
                    </span>
                    <div className="flex items-center gap-1">
                      {[dom.palette.primary, dom.palette.secondary, dom.palette.accent].map(
                        (hex) => (
                          <span
                            key={hex}
                            title={hex}
                            className="h-3.5 w-3.5 rounded-full border border-slate-300/60"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    {dom.domain}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{dom.subdomain}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Ready to write clearer project briefs?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">
            Jump straight into your dashboard, analyse your first client request,
            and export a polished PDF brief in minutes.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 transition"
            >
              Start Free with BriefReady
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              Sign in to Existing Account
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo size="sm" />
          <p className="text-xs text-slate-500">
            BriefReady — Built with strict quote verification &amp; Hybrid AI.
            Catalogue entries are suggestions until confirmed by your client.
          </p>
        </div>
      </footer>
    </div>
  );
}

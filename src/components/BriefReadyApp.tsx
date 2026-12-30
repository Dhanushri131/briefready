"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  HelpCircle,
  History,
  Info,
  Layers,
  ListChecks,
  Loader2,
  LogOut,
  MessageSquareWarning,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import AuthModal, { type AuthUser } from "@/components/AuthModal";
import ChatbotDrawer from "@/components/ChatbotDrawer";
import FeatureDesignPanel from "@/components/FeatureDesignPanel";
import type {
  DesignRecommendation,
  FeatureRecommendation,
} from "@/lib/knowledge-base";
import {
  type BriefFields,
  type ChecklistItem,
  type ClientQuestion,
  type ItemLabel,
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
  TO_BE_CONFIRMED,
  type VerifiedAnalysis,
} from "@/lib/schema";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import { findExactQuoteSpan } from "@/lib/verify";

interface RecommendationsPayload {
  domain: string;
  features: FeatureRecommendation[];
  design: DesignRecommendation;
  kbMatched: boolean;
  matchedKeywords: string[];
  tokensSaved: boolean;
}

interface AnalyzeResponse extends VerifiedAnalysis {
  recommendations?: RecommendationsPayload;
}

interface SavedProjectUI {
  id: string;
  title: string;
  domain: string;
  originalText: string;
  analysis: VerifiedAnalysis;
  features: FeatureRecommendation[];
  design: DesignRecommendation;
  selectedPaletteName?: string;
  updatedAt: string;
}

const BRIEF_FIELD_LABELS: Array<{ key: keyof BriefFields; label: string }> = [
  { key: "projectSummary", label: "Project Summary" },
  { key: "goal", label: "Goal / Outcome" },
  { key: "targetAudience", label: "Target Audience" },
  { key: "pagesOrScope", label: "Scope & Pages" },
  { key: "features", label: "Features & Functionality" },
  { key: "contentAndAssets", label: "Content & Assets" },
  { key: "timeline", label: "Timeline & Deadline" },
  { key: "budget", label: "Budget" },
  { key: "definitionOfDone", label: "Definition of Done" },
  { key: "constraints", label: "Technical / Other Constraints" },
];

type HighlightTarget = {
  quote: string;
  tone: "confirmed" | "unclear" | "vague";
  label: string;
} | null;

function LabelBadge({ label }: { label: ItemLabel }) {
  if (label === "Confirmed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3 w-3" />
        Confirmed
      </span>
    );
  }
  if (label === "Unclear") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
        <AlertTriangle className="h-3 w-3" />
        Unclear
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
      <HelpCircle className="h-3 w-3" />
      Missing
    </span>
  );
}

function PriorityBadge({ priority }: { priority: ClientQuestion["priority"] }) {
  const styles =
    priority === "High"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : priority === "Medium"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-slate-200 bg-slate-100 text-slate-600";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles}`}
    >
      {priority}
    </span>
  );
}

function HighlightedOriginal({
  text,
  highlight,
}: {
  text: string;
  highlight: HighlightTarget;
}) {
  if (!highlight) {
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
        {text}
      </p>
    );
  }
  const span = findExactQuoteSpan(text, highlight.quote);
  if (!span) {
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
        {text}
      </p>
    );
  }
  const cls =
    highlight.tone === "confirmed"
      ? "highlight-confirmed"
      : highlight.tone === "unclear"
        ? "highlight-unclear"
        : "highlight-vague";
  return (
    <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
      {text.slice(0, span.start)}
      <mark className={cls}>{text.slice(span.start, span.end)}</mark>
      {text.slice(span.end)}
    </p>
  );
}

export default function BriefReadyApp() {
  // Auth & workspace states
  const [user, setUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [projects, setProjects] = useState<SavedProjectUI[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Core analysis states
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<VerifiedAnalysis | null>(null);

  // Feature & Design recommendations
  const [domain, setDomain] = useState("General Web Project");
  const [kbMatched, setKbMatched] = useState(false);
  const [matchedKeywords, setMatchedKeywords] = useState<string[]>([]);
  const [features, setFeatures] = useState<FeatureRecommendation[]>([]);
  const [design, setDesign] = useState<DesignRecommendation | null>(null);
  const [selectedPaletteName, setSelectedPaletteName] = useState("");

  // Interactive UI states
  const [labelFilter, setLabelFilter] = useState<"All" | ItemLabel>("All");
  const [activeHighlight, setActiveHighlight] = useState<HighlightTarget>(null);
  const [activeTab, setActiveTab] = useState<
    "features" | "brief" | "checklist" | "questions"
  >("features");

  // Editable draft states
  const [briefDraft, setBriefDraft] = useState<BriefFields | null>(null);
  const [checklistDraft, setChecklistDraft] = useState<ChecklistItem[]>([]);
  const [newChecklistText, setNewChecklistText] = useState("");
  const [questionsDraft, setQuestionsDraft] = useState<ClientQuestion[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          loadProjects();
        }
      })
      .catch(() => {});
  }, []);

  function loadProjects() {
    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.projects)) setProjects(d.projects);
      })
      .catch(() => {});
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setProjects([]);
    setActiveProjectId(null);
    setShowHistory(false);
  }

  const counts = useMemo(() => {
    if (!analysis) return { confirmed: 0, unclear: 0, missing: 0, vague: 0 };
    return {
      confirmed: analysis.reviewItems.filter((r) => r.label === "Confirmed").length,
      unclear: analysis.reviewItems.filter((r) => r.label === "Unclear").length,
      missing: analysis.reviewItems.filter((r) => r.label === "Missing").length,
      vague: analysis.vagueTerms.length,
    };
  }, [analysis]);

  const filteredReview = useMemo(() => {
    if (!analysis) return [];
    if (labelFilter === "All") return analysis.reviewItems;
    return analysis.reviewItems.filter((r) => r.label === labelFilter);
  }, [analysis, labelFilter]);

  function triggerCopy(key: string, content: string) {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  }

  function buildFullBriefMarkdown(): string {
    if (!analysis || !briefDraft) return "";
    const selectedFeatures = features.filter((f) => f.status === "selected");
    const chosenPalette = design?.colorPalettes.find(
      (p) => p.name === selectedPaletteName
    );
    const lines = [
      `# ${projectTitle.trim() || `${domain} — Project Brief`}`,
      "",
      "## 1. Original Client Request",
      `> ${analysis.originalText.replace(/\n/g, "\n> ")}`,
      "",
      "## 2. Verified Requirement Summary (Confirmed Details Only)",
      ...BRIEF_FIELD_LABELS.map(
        ({ key, label }) => `- **${label}:** ${briefDraft[key]}`
      ),
      "",
      "## 3. Requirement Analysis (Quote-Backed)",
      ...analysis.reviewItems.map(
        (r) =>
          `- **[${r.label}] ${r.category}:** ${r.note}${
            r.quote ? ` _("${r.quote}")_` : ""
          }`
      ),
      "",
      "## 4. Freelancer-Selected Features",
      ...(selectedFeatures.length > 0
        ? selectedFeatures.map((f) => `- **${f.name}** — ${f.description}`)
        : ["- _No features selected yet._"]),
      "",
      "## 5. Recommended Technologies & Design",
      ...(design
        ? [
            `- **Tech Stack:** ${design.technologies.join(", ")}`,
            `- **UI Components:** ${design.uiComponents.join(", ")}`,
            `- **Suggested Layout:** ${design.layout}`,
            ...(chosenPalette
              ? [
                  `- **Color Palette (${chosenPalette.name}):** Primary ${chosenPalette.primary}, Secondary ${chosenPalette.secondary}, Accent ${chosenPalette.accent}, Background ${chosenPalette.background}`,
                ]
              : []),
          ]
        : ["- To be confirmed"]),
      "",
      "## 6. Deliverables Checklist",
      ...checklistDraft.map(
        (c) => `- [${c.checked ? "x" : " "}] ${c.text}`
      ),
      "",
      "## 7. Prioritized Client Questions",
      ...questionsDraft.map(
        (q, i) => `${i + 1}. **[${q.priority}]** ${q.question}`
      ),
      "",
      "_Generated by BriefReady. Unresolved fields are marked 'To be confirmed'._",
    ];
    return lines.join("\n");
  }

  function downloadBriefMarkdown() {
    const md = buildFullBriefMarkdown();
    if (!md) return;
    const slug = (projectTitle || domain)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug || "briefready-brief"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAnalyze(textOverride?: string) {
    const raw = (textOverride ?? inputText).trim();
    setError(null);
    setSaveNotice(null);

    if (!raw) {
      setError("Please paste a client project request before analyzing.");
      return;
    }
    if (raw.length < MIN_INPUT_CHARS) {
      setError(
        `Please paste at least ${MIN_INPUT_CHARS} characters so there is enough context to review.`
      );
      return;
    }
    if (raw.length > MAX_INPUT_CHARS) {
      setError(
        `Request is too long (${raw.length.toLocaleString()} chars). Maximum is ${MAX_INPUT_CHARS.toLocaleString()} characters.`
      );
      return;
    }

    setLoading(true);
    setActiveHighlight(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: raw }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Something went wrong while analyzing the request.");
        return;
      }

      const payload = data as AnalyzeResponse;
      setAnalysis(payload);
      setActiveProjectId(null);
      setBriefDraft({ ...payload.brief });
      setChecklistDraft(payload.checklist.map((item) => ({ ...item })));
      setQuestionsDraft(payload.questions.map((q) => ({ ...q })));

      if (payload.recommendations) {
        setDomain(payload.recommendations.domain);
        setKbMatched(payload.recommendations.kbMatched);
        setMatchedKeywords(payload.recommendations.matchedKeywords);
        setFeatures(payload.recommendations.features);
        setDesign(payload.recommendations.design);
        setSelectedPaletteName(
          payload.recommendations.design.colorPalettes[0]?.name || ""
        );
        setProjectTitle(`${payload.recommendations.domain} Brief`);
      }

      setLabelFilter("All");
      setActiveTab("features");
    } catch {
      setError("Network error while calling the review API. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProject() {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!analysis || !briefDraft || !design) return;
    setSaving(true);
    setSaveNotice(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeProjectId ?? undefined,
          title: projectTitle.trim() || `${domain} Brief`,
          domain,
          originalText: analysis.originalText,
          analysis: {
            ...analysis,
            brief: briefDraft,
            checklist: checklistDraft,
            questions: questionsDraft,
          },
          features,
          design,
          selectedPaletteName,
        }),
      });
      const data = await res.json();
      if (res.ok && data.project) {
        setActiveProjectId(data.project.id);
        setSaveNotice("Saved to your Project History.");
        loadProjects();
      } else {
        setSaveNotice(data?.error || "Could not save project.");
      }
    } catch {
      setSaveNotice("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  function openSavedProject(p: SavedProjectUI) {
    setActiveProjectId(p.id);
    setProjectTitle(p.title);
    setDomain(p.domain);
    setInputText(p.originalText);
    setAnalysis(p.analysis);
    setBriefDraft({ ...p.analysis.brief });
    setChecklistDraft(p.analysis.checklist.map((i) => ({ ...i })));
    setQuestionsDraft(p.analysis.questions.map((q) => ({ ...q })));
    setFeatures(p.features);
    setDesign(p.design);
    setSelectedPaletteName(
      p.selectedPaletteName || p.design.colorPalettes[0]?.name || ""
    );
    setShowHistory(false);
    setActiveTab("brief");
    setSaveNotice(null);
  }

  async function deleteSavedProject(id: string) {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProjectId === id) setActiveProjectId(null);
    }
  }

  function handleReset() {
    setInputText("");
    setAnalysis(null);
    setBriefDraft(null);
    setChecklistDraft([]);
    setQuestionsDraft([]);
    setFeatures([]);
    setDesign(null);
    setActiveProjectId(null);
    setProjectTitle("");
    setActiveHighlight(null);
    setError(null);
    setSaveNotice(null);
  }

  function addChecklistItem() {
    const trimmed = newChecklistText.trim();
    if (!trimmed) return;
    setChecklistDraft((prev) => [
      ...prev,
      {
        id: `chk-user-${Date.now()}`,
        text: trimmed,
        confirmed: false,
        sourceQuote: null,
        checked: false,
      },
    ]);
    setNewChecklistText("");
  }

  const charCount = inputText.length;
  const overLimit = charCount > MAX_INPUT_CHARS;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight tracking-tight text-slate-900">
                BriefReady
              </h1>
              <p className="text-[11px] text-slate-500">
                AI-powered freelancer project assistant · Hybrid KB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowChat(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
            >
              <Bot className="h-3.5 w-3.5" />
              AI Chat
            </button>

            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    loadProjects();
                    setShowHistory(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <History className="h-3.5 w-3.5" />
                  History ({projects.length})
                </button>
                <span className="hidden items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 sm:inline-flex">
                  <User className="h-3.5 w-3.5" />
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
              >
                <User className="h-3.5 w-3.5" />
                Sign In / Register
              </button>
            )}

            {analysis && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Input Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Paste a client project request
              </h2>
              <p className="text-xs text-slate-500">
                WhatsApp, email, Slack, or DM. Classified into Confirmed, Unclear & Missing with verbatim quote verification, plus hybrid KB feature & design recommendations.
              </p>
            </div>
            <span
              className={`text-xs font-mono ${
                overLimit ? "font-semibold text-rose-600" : "text-slate-400"
              }`}
            >
              {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}
            </span>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Example: We need a hospital management website with patient registration, doctor appointment booking, and prescription management. Should look modern and launch ASAP."
            rows={5}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-400">
              Try sample:
            </span>
            {SAMPLE_REQUESTS.slice(0, 5).map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setInputText(sample.text);
                  setError(null);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
              >
                {sample.title}
                <span className="ml-1 text-slate-400">({sample.channel})</span>
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              Hybrid AI checks the Knowledge Base first (0 tokens) before calling Groq, Gemini, or Ollama.
            </p>
            <button
              type="button"
              onClick={() => handleAnalyze()}
              disabled={loading || overLimit}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing & recommending...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Request
                </>
              )}
            </button>
          </div>
        </section>

        {/* Results */}
        {analysis && briefDraft && (
          <div className="mt-6 space-y-6">
            {/* Audit, Save & Export Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                  {counts.confirmed} Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                  {counts.unclear} Unclear
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 font-medium text-rose-700">
                  {counts.missing} Missing
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 font-medium text-violet-700">
                  {counts.vague} Vague Terms
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="Project title..."
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveProject}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : user ? "Save to History" : "Sign in to Save"}
                </button>
                <button
                  type="button"
                  onClick={() => triggerCopy("full-brief", buildFullBriefMarkdown())}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedKey === "full-brief" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-3.5 w-3.5" />
                      Copy Brief
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={downloadBriefMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .md
                </button>
              </div>
            </div>

            {saveNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
                {saveNotice}
              </div>
            )}

            {/* Side-by-side Original vs Review */}
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Original Request
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Click any quote or vague term to highlight it here
                    </p>
                  </div>
                  {activeHighlight && (
                    <button
                      type="button"
                      onClick={() => setActiveHighlight(null)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex-1 p-4">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <HighlightedOriginal
                      text={analysis.originalText}
                      highlight={activeHighlight}
                    />
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      <MessageSquareWarning className="h-3.5 w-3.5 text-violet-600" />
                      Vague-Term Flags ({analysis.vagueTerms.length})
                    </h4>
                    {analysis.vagueTerms.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No subjective or vague terms detected.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {analysis.vagueTerms.map((vt) => (
                          <li key={vt.id}>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveHighlight({
                                  quote: vt.term,
                                  tone: "vague",
                                  label: `Vague term "${vt.term}"`,
                                })
                              }
                              className="w-full rounded-xl border border-violet-200/80 bg-violet-50/50 p-2.5 text-left transition hover:border-violet-300 hover:bg-violet-50"
                            >
                              <span className="rounded-md bg-violet-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-violet-800">
                                &ldquo;{vt.term}&rdquo;
                              </span>
                              <p className="mt-1 text-xs leading-snug text-slate-700">
                                {vt.openDecision}
                              </p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Quote-Verified Requirement Review
                  </h3>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
                    {(["All", "Confirmed", "Unclear", "Missing"] as const).map(
                      (tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setLabelFilter(tab)}
                          className={`rounded-md px-2.5 py-1 font-medium transition ${
                            labelFilter === tab
                              ? "bg-white text-slate-900 shadow-sm"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {tab}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {filteredReview.map((item) => (
                    <div key={item.id} className="p-4 hover:bg-slate-50/60">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900">
                          {item.category}
                        </span>
                        <LabelBadge label={item.label} />
                      </div>
                      {item.quote && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveHighlight({
                              quote: item.quote!,
                              tone:
                                item.label === "Confirmed"
                                  ? "confirmed"
                                  : "unclear",
                              label: `${item.category} (${item.label})`,
                            })
                          }
                          className={`mt-2 block w-full rounded-lg border px-3 py-2 text-left text-xs italic transition ${
                            item.label === "Confirmed"
                              ? "border-emerald-200/80 bg-emerald-50/60 text-emerald-900 hover:bg-emerald-50"
                              : "border-amber-200/80 bg-amber-50/60 text-amber-900 hover:bg-amber-50"
                          }`}
                        >
                          &ldquo;{item.quote}&rdquo;
                        </button>
                      )}
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {item.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Workspace Tabs */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab("features")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === "features"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Features & Design
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("brief")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === "brief"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Editable Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("checklist")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === "checklist"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    Checklist ({checklistDraft.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("questions")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === "questions"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Client Questions ({questionsDraft.length})
                  </button>
                </div>
              </div>

              {activeTab === "features" && design && (
                <FeatureDesignPanel
                  domain={domain}
                  kbMatched={kbMatched}
                  matchedKeywords={matchedKeywords}
                  features={features}
                  design={design}
                  selectedPaletteName={selectedPaletteName}
                  onChangeFeatures={setFeatures}
                  onSelectPalette={setSelectedPaletteName}
                />
              )}

              {activeTab === "brief" && (
                <div className="p-4 sm:p-6">
                  <p className="mb-4 text-xs text-slate-500">
                    Populated strictly from Confirmed quotes only. Edit any field directly, then save, copy, or download the full Markdown brief.
                  </p>
                  <div className="grid gap-4 md:grid-cols-2">
                    {BRIEF_FIELD_LABELS.map(({ key, label }) => {
                      const val = briefDraft[key];
                      const isTbc =
                        val.trim().toLowerCase() ===
                        TO_BE_CONFIRMED.toLowerCase();
                      return (
                        <div key={key}>
                          <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                            <span>{label}</span>
                            {isTbc && (
                              <span className="text-[10px] font-normal text-amber-700">
                                Needs confirmation
                              </span>
                            )}
                          </label>
                          <textarea
                            rows={2}
                            value={val}
                            onChange={(e) =>
                              setBriefDraft((prev) =>
                                prev ? { ...prev, [key]: e.target.value } : prev
                              )
                            }
                            className={`w-full rounded-xl border p-2.5 text-sm leading-snug focus:border-slate-900 focus:outline-none ${
                              isTbc
                                ? "border-amber-200 bg-amber-50/40 italic text-amber-900"
                                : "border-slate-200 bg-white text-slate-900"
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === "checklist" && (
                <div className="p-4 sm:p-6">
                  <ul className="space-y-2.5">
                    {checklistDraft.map((item, idx) => (
                      <li
                        key={item.id}
                        className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3"
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() =>
                            setChecklistDraft((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, checked: !c.checked } : c
                              )
                            )
                          }
                          className="mt-1 h-4 w-4 rounded border-slate-300"
                        />
                        <div className="flex-1">
                          <input
                            type="text"
                            value={item.text}
                            onChange={(e) =>
                              setChecklistDraft((prev) =>
                                prev.map((c, i) =>
                                  i === idx ? { ...c, text: e.target.value } : c
                                )
                              )
                            }
                            className={`w-full bg-transparent text-sm focus:outline-none ${
                              item.checked
                                ? "text-slate-400 line-through"
                                : "text-slate-800"
                            }`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setChecklistDraft((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={newChecklistText}
                      onChange={(e) => setNewChecklistText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addChecklistItem();
                        }
                      }}
                      placeholder="Add another deliverable..."
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addChecklistItem}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "questions" && (
                <div className="p-4 sm:p-6">
                  <div className="mb-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        triggerCopy(
                          "questions-all",
                          questionsDraft
                            .map((q, i) => `${i + 1}. [${q.priority}] ${q.question}`)
                            .join("\n")
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      {copiedKey === "questions-all" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied All
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="h-3.5 w-3.5" />
                          Copy All Questions
                        </>
                      )}
                    </button>
                  </div>
                  <ol className="space-y-3">
                    {questionsDraft.map((q, idx) => (
                      <li
                        key={q.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                      >
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                              #{idx + 1}
                            </span>
                            <PriorityBadge priority={q.priority} />
                            <span className="text-xs text-slate-500">
                              {q.category}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => triggerCopy(q.id, q.question)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                          >
                            {copiedKey === q.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={q.question}
                          onChange={(e) =>
                            setQuestionsDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, question: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <p className="mt-1.5 text-[11px] text-slate-500">
                          Why ask: {q.reason}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Project History Drawer */}
      {showHistory && (
        <div className="fixed inset-y-0 left-0 z-40 flex w-full max-w-sm flex-col border-r border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <History className="h-4 w-4" />
              Project History
            </h3>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {projects.length === 0 ? (
              <p className="text-xs text-slate-500">
                No saved projects yet. Analyze a request and click{" "}
                <strong>Save to History</strong>.
              </p>
            ) : (
              projects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openSavedProject(p)}
                      className="text-left"
                    >
                      <p className="text-xs font-semibold text-slate-900 hover:underline">
                        {p.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {p.domain} · {new Date(p.updatedAt).toLocaleDateString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedProject(p.id)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(u) => {
            setUser(u);
            loadProjects();
          }}
        />
      )}

      {/* Hybrid AI Chatbot */}
      <ChatbotDrawer
        open={showChat}
        onClose={() => setShowChat(false)}
        projectContext={analysis?.originalText || inputText}
        isSignedIn={Boolean(user)}
      />

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-medium text-slate-700">Hybrid AI:</strong>{" "}
            Knowledge Base first (0 tokens) → Groq / Gemini / Ollama fallback.
            {analysis ? ` ${analysis.meta.disclaimer}` : ""}
          </p>
          <p className="shrink-0">
            All outputs are editable drafts — verify before sending to clients.
          </p>
        </div>
      </footer>
    </div>
  );
}

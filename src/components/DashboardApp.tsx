"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Database,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutTemplate,
  Loader2,
  LogOut,
  Menu,
  MessageSquarePlus,
  Palette,
  Paperclip,
  Printer,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
  Zap,
} from "lucide-react";
import {
  ALL_DATASET_PROFILES,
  CLASSIFICATION_RULES,
  DATASET_REQUIREMENT_CHECKLIST,
  DATASET_STATS,
  VAGUE_TERM_RULES,
} from "@/lib/dataset";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import type { VerifiedAnalysis } from "@/lib/schema";
import {
  BriefDesignData,
  BriefEditorView,
  BriefFeatureItem,
  BriefPalette,
} from "./BriefEditorView";
import { BrandLogo } from "./BrandLogo";
import { ClarificationDrawer } from "./ClarificationDrawer";

type SidebarTab =
  | "new-chat"
  | "history"
  | "saved-briefs"
  | "knowledge-base"
  | "settings";

type WorkspaceSubTab = "analysis" | "recommendations" | "brief";
type ApprovalDecision = "yes" | "no" | "not-sure" | "skip";

interface SessionUser {
  id: string;
  name: string;
  email: string;
}

interface RecommendationPayload {
  profileId?: string;
  domain: string;
  subdomain?: string;
  isMixedDomain?: boolean;
  secondaryDomain?: string | null;
  typicalUsers?: string[];
  pages?: string[];
  integrations?: string[];
  constraints?: string[];
  risks?: string[];
  features: BriefFeatureItem[];
  design: BriefDesignData;
  starterQuestions?: string[];
  kbMatched?: boolean;
  matchedKeywords?: string[];
  tokensSaved?: boolean;
}

interface SavedProjectItem {
  id: string;
  title: string;
  domain: string;
  originalText: string;
  analysis: VerifiedAnalysis;
  features: BriefFeatureItem[];
  design: BriefDesignData;
  selectedPaletteName?: string;
  updatedAt: string;
}

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: string;
  tokensSaved?: boolean;
  createdAt: string;
}

export function DashboardApp() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<SidebarTab>("new-chat");
  const [subTab, setSubTab] = useState<WorkspaceSubTab>("analysis");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clarifyOpen, setClarifyOpen] = useState(false);

  // Auth user
  const [user, setUser] = useState<SessionUser | null>(null);

  // Composer & Analysis
  const [promptText, setPromptText] = useState("");
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<VerifiedAnalysis | null>(null);
  const [recommendations, setRecommendations] =
    useState<RecommendationPayload | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [originalRequest, setOriginalRequest] = useState("");

  // Interactive selections
  const [features, setFeatures] = useState<BriefFeatureItem[]>([]);
  const [selectedTech, setSelectedTech] = useState<string[]>([]);
  const [selectedPalette, setSelectedPalette] = useState<BriefPalette | null>(
    null
  );
  const [approvals, setApprovals] = useState<Record<string, ApprovalDecision>>(
    {}
  );

  // Save state & history
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [projects, setProjects] = useState<SavedProjectItem[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // Chat messages
  const [chatMessages, setChatMessages] = useState<ChatEntry[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome to **BriefReady**! Paste a client message from WhatsApp, email, or Slack (or attach a `.txt`/`.md` file) and click **Analyse Requirements** to classify **Confirmed**, **Unclear**, and **Missing** items.\n\nYou can also ask me follow-up questions like *\"Suggest features and colours for a dental clinic\"* — I’ll check the built-in Knowledge Base first to save AI tokens.",
      source: "Dataset KB Assistant (0 tokens)",
      tokensSaved: true,
      createdAt: new Date().toISOString(),
    },
  ]);
  const [sendingChat, setSendingChat] = useState(false);

  // Knowledge Base browser
  const [kbSearch, setKbSearch] = useState("");
  const [kbSection, setKbSection] = useState<
    "domains" | "vague" | "rules" | "checklist"
  >("domains");

  // Load current user and projects on mount
  useEffect(() => {
    async function loadInitial() {
      try {
        const meRes = await fetch("/api/auth/me");
        if (meRes.ok) {
          const data = await meRes.json();
          if (data.user) {
            setUser(data.user);
            fetchProjects();
          }
        }
      } catch {
        // Offline / unauthenticated preview allowed
      }
    }
    loadInitial();
  }, []);

  async function fetchProjects() {
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(Array.isArray(data.projects) ? data.projects : []);
      }
    } finally {
      setLoadingProjects(false);
    }
  }

  function handleFileAttach(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setAnalysisError("File is too large. Please attach a text file under 200 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setPromptText((prev) =>
        prev.trim() ? `${prev.trim()}\n\n${content.trim()}` : content.trim()
      );
      setAttachedFileName(file.name);
      setAnalysisError(null);
    };
    reader.readAsText(file);
  }

  async function handleAnalyse() {
    const text = promptText.trim();
    if (text.length < 15) {
      setAnalysisError(
        "Please paste at least 15 characters of client requirements before analysing."
      );
      return;
    }

    setAnalysisError(null);
    setSaveStatus(null);
    setAnalyzing(true);
    setActiveTab("new-chat");

    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalysisError(data.error || "Could not analyse requirements.");
        return;
      }

      const recs = data.recommendations as RecommendationPayload;
      setAnalysis(data as VerifiedAnalysis);
      setRecommendations(recs);
      setOriginalRequest(text);
      setActiveProjectId(null);
      setProjectTitle(`${recs.domain} Brief — ${new Date().toLocaleDateString()}`);
      setFeatures(recs.features || []);
      setSelectedTech(recs.design?.technologies || []);
      setSelectedPalette(recs.design?.colorPalettes?.[0] || null);
      setApprovals({});
      setSubTab("analysis");

      const confirmedCount = data.reviewItems.filter(
        (r: { label: string }) => r.label === "Confirmed"
      ).length;
      const unclearCount = data.reviewItems.filter(
        (r: { label: string }) => r.label === "Unclear"
      ).length;
      const missingCount = data.reviewItems.filter(
        (r: { label: string }) => r.label === "Missing"
      ).length;

      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: `Analysed your **${recs.domain}** request${
            recs.isMixedDomain && recs.secondaryDomain
              ? ` *(mixed domain with ${recs.secondaryDomain})*`
              : ""
          }: **${confirmedCount} Confirmed**, **${unclearCount} Unclear**, and **${missingCount} Missing**. Review the quote-verified cards below, pick feature/design suggestions, or switch to the **Project Brief** tab to edit and download PDF.`,
          source: recs.kbMatched
            ? `Dataset KB (${recs.profileId || "KB"} · 0 tokens)`
            : data.provider,
          tokensSaved: Boolean(recs.tokensSaved),
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setAnalysisError("Network error while analysing. Please check that the server is running.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleAskChat() {
    const message = promptText.trim();
    if (!message || sendingChat) return;

    setSendingChat(true);
    setAnalysisError(null);
    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: "user",
      content: message,
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setPromptText("");
    setAttachedFileName(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          projectContext: originalRequest
            ? `Domain: ${recommendations?.domain || "General"}\nRequest: ${originalRequest}`
            : "",
        }),
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setChatMessages((prev) => [...prev, data.message]);
      } else {
        setAnalysisError(data.error || "Could not send chat message.");
      }
    } catch {
      setAnalysisError("Could not reach chat API.");
    } finally {
      setSendingChat(false);
    }
  }

  function toggleFeatureSelection(id: string) {
    setFeatures((prev) =>
      prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f))
    );
  }

  function toggleTechSelection(tech: string) {
    setSelectedTech((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
    );
  }

  function setItemApproval(itemId: string, decision: ApprovalDecision) {
    setApprovals((prev) => ({ ...prev, [itemId]: decision }));
  }

  async function handleSaveProject() {
    if (!analysis || !recommendations) return;
    if (!user) {
      setSaveStatus(
        "Please sign in (top right or /login) to save briefs to your Project History."
      );
      return;
    }

    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeProjectId || undefined,
          title: projectTitle || `${recommendations.domain} Brief`,
          domain: recommendations.domain,
          originalText: originalRequest,
          analysis,
          features,
          design: recommendations.design,
          selectedPaletteName: selectedPalette?.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveStatus(data.error || "Could not save project.");
        return;
      }
      setActiveProjectId(data.project.id);
      setSaveStatus("Saved to your Project History & Saved Briefs.");
      fetchProjects();
    } catch {
      setSaveStatus("Network error while saving project.");
    } finally {
      setSaving(false);
    }
  }

  function handleOpenProject(p: SavedProjectItem) {
    setActiveProjectId(p.id);
    setProjectTitle(p.title);
    setOriginalRequest(p.originalText);
    setPromptText(p.originalText);
    setAnalysis(p.analysis);
    setRecommendations({
      domain: p.domain,
      features: p.features,
      design: p.design,
    });
    setFeatures(p.features);
    setSelectedTech(p.design.technologies || []);
    const matchedPal =
      p.design.colorPalettes?.find((cp) => cp.name === p.selectedPaletteName) ||
      p.design.colorPalettes?.[0] ||
      null;
    setSelectedPalette(matchedPal);
    setActiveTab("new-chat");
    setSubTab("brief");
  }

  async function handleDeleteProject(id: string) {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProjectId === id) setActiveProjectId(null);
    }
  }

  function handleResetNewChat() {
    setPromptText("");
    setAttachedFileName(null);
    setAnalysis(null);
    setRecommendations(null);
    setOriginalRequest("");
    setActiveProjectId(null);
    setSaveStatus(null);
    setAnalysisError(null);
    setApprovals({});
    setActiveTab("new-chat");
    setSubTab("analysis");
    setMobileMenuOpen(false);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setProjects([]);
    router.push("/login");
  }

  // Filtered Knowledge Base items
  const filteredDomains = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    if (!q) return ALL_DATASET_PROFILES;
    return ALL_DATASET_PROFILES.filter(
      (d) =>
        d.domain.toLowerCase().includes(q) ||
        d.subdomain.toLowerCase().includes(q) ||
        d.suggestedFeatures.some((f) => f.toLowerCase().includes(q)) ||
        d.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [kbSearch]);

  const filteredVague = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    if (!q) return VAGUE_TERM_RULES;
    return VAGUE_TERM_RULES.filter(
      (v) =>
        v.term.toLowerCase().includes(q) ||
        v.whyUnclear.toLowerCase().includes(q)
    );
  }, [kbSearch]);

  const sidebarItems: Array<{
    id: SidebarTab;
    label: string;
    icon: typeof MessageSquarePlus;
    badge?: number;
  }> = [
    { id: "new-chat", label: "New Chat", icon: MessageSquarePlus },
    {
      id: "history",
      label: "Project History",
      icon: Clock,
      badge: projects.length || undefined,
    },
    { id: "saved-briefs", label: "Saved Briefs", icon: FileText },
    { id: "knowledge-base", label: "Knowledge Base", icon: BookOpen },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const confirmedItems =
    analysis?.reviewItems.filter((r) => r.label === "Confirmed") ?? [];
  const unclearItems =
    analysis?.reviewItems.filter((r) => r.label === "Unclear") ?? [];
  const missingItems =
    analysis?.reviewItems.filter((r) => r.label === "Missing") ?? [];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <Link href="/">
            <BrandLogo size="sm" subtitle="Workspace" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={handleResetNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Analysis Chat
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3">
          {user ? (
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] text-slate-600">
                Sign in to save project history &amp; briefs.
              </p>
              <div className="flex gap-2">
                <Link
                  href="/login"
                  className="flex-1 rounded-lg bg-white border border-slate-300 py-1.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="flex-1 rounded-lg bg-indigo-600 py-1.5 text-center text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Sign up
                </Link>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                {activeTab === "new-chat" && "AI Requirement Assistant"}
                {activeTab === "history" && "Project History"}
                {activeTab === "saved-briefs" && "Saved Project Briefs"}
                {activeTab === "knowledge-base" && "Dataset Knowledge Base"}
                {activeTab === "settings" && "Workspace Settings"}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Hybrid AI · Dataset KB first (0 tokens) → Groq → Gemini → Ollama
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {recommendations?.kbMatched && activeTab === "new-chat" && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <Zap className="h-3.5 w-3.5" />
                KB Match · 0 Tokens
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              <Database className="h-3.5 w-3.5" />
              {DATASET_STATS.domainCount} Domains · {DATASET_STATS.subdomainCount} Subdomains
            </span>
          </div>
        </header>

        {/* Tab Bodies */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {/* 1. NEW CHAT & ANALYSER */}
          {activeTab === "new-chat" && (
            <div className="space-y-6">
              {/* ChatGPT-like Thread */}
              <div className="no-print space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                  {chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${
                        msg.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      {msg.role === "assistant" && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      <div
                        className={`max-w-3xl rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                          msg.role === "user"
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-50 border border-slate-200 text-slate-800"
                        }`}
                      >
                        {msg.content}
                        {msg.source && (
                          <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-slate-500">
                            <Sparkles className="h-3 w-3 text-indigo-500" />
                            <span>{msg.source}</span>
                          </div>
                        )}
                      </div>
                      {msg.role === "user" && (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                          <UserIcon className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Quick Samples */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Try sample:
                  </span>
                  {SAMPLE_REQUESTS.slice(0, 4).map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => {
                        setPromptText(sample.text);
                        setAttachedFileName(null);
                        setAnalysisError(null);
                      }}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition"
                    >
                      {sample.title}
                    </button>
                  ))}
                </div>

                {/* Message Composer */}
                <div className="rounded-2xl border border-slate-300 bg-slate-50 p-3 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100 transition">
                  <textarea
                    rows={4}
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    placeholder="Paste client requirements from WhatsApp, email, or Slack — or ask a project question..."
                    className="w-full resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />

                  {attachedFileName && (
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                      <Paperclip className="h-3.5 w-3.5" />
                      {attachedFileName}
                      <button
                        type="button"
                        onClick={() => setAttachedFileName(null)}
                        className="ml-1 hover:text-indigo-900"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".txt,.md,.csv,.json"
                        className="hidden"
                        onChange={handleFileAttach}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        Attach File
                      </button>
                      <span className="hidden text-[11px] text-slate-400 sm:inline">
                        .txt, .md, .csv, .json
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAskChat}
                        disabled={sendingChat || !promptText.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 transition"
                      >
                        {sendingChat ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        Ask AI
                      </button>
                      <button
                        type="button"
                        onClick={handleAnalyse}
                        disabled={analyzing}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-60 transition"
                      >
                        {analyzing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {analyzing ? "Analysing..." : "Analyse Requirements"}
                      </button>
                    </div>
                  </div>
                </div>

                {analysisError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {analysisError}
                  </div>
                )}
              </div>

              {/* Analysis Workspace Results */}
              {analysis && recommendations && (
                <div className="space-y-5 animate-fade-up">
                  {/* Sub-Navigation Pills */}
                  <div className="no-print flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                      {[
                        { id: "analysis" as const, label: "Requirement Analysis" },
                        {
                          id: "recommendations" as const,
                          label: `Recommendations (${features.filter((f) => f.selected).length} selected)`,
                        },
                        { id: "brief" as const, label: "Project Brief & PDF" },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSubTab(t.id)}
                          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                            subTab === t.id
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="text-xs text-slate-500">
                      Detected Domain:{" "}
                      <strong className="text-slate-900">
                        {recommendations.domain}
                      </strong>
                      {recommendations.isMixedDomain &&
                        recommendations.secondaryDomain && (
                          <span className="ml-1.5 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                            + {recommendations.secondaryDomain}
                          </span>
                        )}
                    </div>
                  </div>

                  {/* SUB-TAB 1: CONFIRMED / UNCLEAR / MISSING */}
                  {subTab === "analysis" && (
                    <div className="space-y-6">
                      <div className="grid gap-4 lg:grid-cols-3">
                        {/* CONFIRMED */}
                        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
                          <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              Confirmed
                            </span>
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                              {confirmedItems.length}
                            </span>
                          </div>
                          <div className="mt-3 space-y-3">
                            {confirmedItems.length ? (
                              confirmedItems.map((item) => (
                                <div
                                  key={item.id}
                                  className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3"
                                >
                                  <div className="text-xs font-bold text-emerald-900">
                                    {item.category}
                                  </div>
                                  {item.quote && (
                                    <p className="mt-1.5 text-xs italic text-emerald-950 bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-100">
                                      “{item.quote}”
                                    </p>
                                  )}
                                  <p className="mt-1.5 text-[11px] text-emerald-800/90">
                                    {item.note}
                                  </p>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-500 italic">
                                No items were explicitly confirmed in the text.
                              </p>
                            )}
                          </div>
                        </section>

                        {/* UNCLEAR */}
                        <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
                          <div className="flex items-center justify-between border-b border-amber-100 pb-3">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-800">
                              <AlertTriangle className="h-4 w-4 text-amber-600" />
                              Unclear
                            </span>
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                              {unclearItems.length}
                            </span>
                          </div>
                          <div className="mt-3 space-y-3">
                            {unclearItems.length ? (
                              unclearItems.map((item) => (
                                <div
                                  key={item.id}
                                  className="rounded-xl border border-amber-100 bg-amber-50/60 p-3"
                                >
                                  <div className="text-xs font-bold text-amber-900">
                                    {item.category}
                                  </div>
                                  {item.quote && (
                                    <p className="mt-1.5 text-xs italic text-amber-950 bg-white/80 rounded-lg px-2.5 py-1.5 border border-amber-100">
                                      “{item.quote}”
                                    </p>
                                  )}
                                  <p className="mt-1.5 text-[11px] text-amber-800/90">
                                    {item.note}
                                  </p>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-500 italic">
                                No vague or ambiguous items detected.
                              </p>
                            )}
                          </div>
                        </section>

                        {/* MISSING */}
                        <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
                          <div className="flex items-center justify-between border-b border-rose-100 pb-3">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-800">
                              <HelpCircle className="h-4 w-4 text-rose-600" />
                              Missing
                            </span>
                            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                              {missingItems.length}
                            </span>
                          </div>
                          <div className="mt-3 space-y-3">
                            {missingItems.length ? (
                              missingItems.map((item) => {
                                const decision = approvals[item.id];
                                return (
                                  <div
                                    key={item.id}
                                    className="rounded-xl border border-rose-100 bg-rose-50/60 p-3"
                                  >
                                    <div className="text-xs font-bold text-rose-900">
                                      {item.category}
                                    </div>
                                    <p className="mt-1 text-[11px] text-rose-800/90">
                                      {item.note}
                                    </p>
                                    {/* Dataset CLS-R04–R06 approval buttons */}
                                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                                      {(
                                        [
                                          ["yes", "Yes"],
                                          ["no", "No"],
                                          ["not-sure", "Not Sure"],
                                          ["skip", "Skip"],
                                        ] as Array<[ApprovalDecision, string]>
                                      ).map(([val, lbl]) => (
                                        <button
                                          key={val}
                                          type="button"
                                          onClick={() =>
                                            setItemApproval(item.id, val)
                                          }
                                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold border transition ${
                                            decision === val
                                              ? val === "yes"
                                                ? "border-emerald-600 bg-emerald-600 text-white"
                                                : val === "no"
                                                  ? "border-rose-600 bg-rose-600 text-white"
                                                  : "border-amber-500 bg-amber-500 text-white"
                                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                          }`}
                                        >
                                          {lbl}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <p className="text-xs text-slate-500 italic">
                                All core requirement categories were mentioned.
                              </p>
                            )}
                          </div>
                        </section>
                      </div>

                      {/* Flagged Vague Terms */}
                      {analysis.vagueTerms.length > 0 && (
                        <section className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm">
                          <h3 className="text-sm font-bold text-violet-900">
                            Flagged Vague Terms ({analysis.vagueTerms.length})
                          </h3>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {analysis.vagueTerms.map((vt) => (
                              <div
                                key={vt.id}
                                className="rounded-xl border border-violet-100 bg-violet-50/60 p-3"
                              >
                                <span className="inline-block rounded-md bg-violet-200/80 px-2 py-0.5 text-xs font-bold text-violet-950">
                                  “{vt.term}”
                                </span>
                                <p className="mt-1.5 text-xs text-violet-900">
                                  {vt.openDecision}
                                </p>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* One-Click Clarification Generator CTA */}
                      <div className="no-print flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-blue-50 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">
                              Ready to clarify open questions with your client?
                            </h3>
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              0 tokens default
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Generate a ready-to-send WhatsApp, Email, or Slack follow-up from your Unclear &amp; Missing items.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setClarifyOpen(true)}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Draft Client Follow-Up
                        </button>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 2: RECOMMENDATION CARDS */}
                  {subTab === "recommendations" && (
                    <div className="space-y-6">
                      {/* Features Grid */}
                      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              Suggested Features
                            </h3>
                            <p className="text-xs text-slate-500">
                              All entries are <strong>Suggestions only</strong> — click
                              cards to include them in your editable brief.
                            </p>
                          </div>
                          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                            {features.filter((f) => f.selected).length} /{" "}
                            {features.length} selected
                          </span>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {features.map((feat) => (
                            <button
                              key={feat.id}
                              type="button"
                              onClick={() => toggleFeatureSelection(feat.id)}
                              className={`text-left rounded-2xl border p-4 transition ${
                                feat.selected
                                  ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/30"
                                  : "border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-white"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-slate-900">
                                  {feat.name}
                                </span>
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                    feat.selected
                                      ? "border-indigo-600 bg-indigo-600 text-white"
                                      : "border-slate-300 bg-white"
                                  }`}
                                >
                                  {feat.selected && <Check className="h-3 w-3" />}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs text-slate-600">
                                {feat.description}
                              </p>
                              <div className="mt-2.5 flex items-center gap-1.5">
                                <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                  {feat.priority}
                                </span>
                                <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                  Suggestion
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </section>

                      {/* Tech Stack & UI Layout */}
                      <div className="grid gap-4 md:grid-cols-2">
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                            <Code2 className="h-4 w-4 text-indigo-600" />
                            Suggested Technologies
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            Toggle technologies you plan to propose for this build.
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {recommendations.design.technologies.map((tech) => {
                              const active = selectedTech.includes(tech);
                              return (
                                <button
                                  key={tech}
                                  type="button"
                                  onClick={() => toggleTechSelection(tech)}
                                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                    active
                                      ? "border-indigo-600 bg-indigo-600 text-white"
                                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"
                                  }`}
                                >
                                  {active && <Check className="h-3.5 w-3.5" />}
                                  {tech}
                                </button>
                              );
                            })}
                          </div>
                        </section>

                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                            <LayoutTemplate className="h-4 w-4 text-indigo-600" />
                            Suggested UI Layout
                          </h3>
                          <p className="mt-3 text-sm leading-relaxed text-slate-700">
                            {recommendations.design.layout}
                          </p>
                          {recommendations.pages &&
                            recommendations.pages.length > 0 && (
                              <div className="mt-4">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                  Suggested Pages / Modules
                                </span>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {recommendations.pages.map((pg) => (
                                    <span
                                      key={pg}
                                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                                    >
                                      {pg}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                        </section>
                      </div>

                      {/* Colour Palettes */}
                      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                          <Palette className="h-4 w-4 text-indigo-600" />
                          Suggested Colour Palettes
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Click a palette from the dataset catalogue to attach it to
                          your project brief.
                        </p>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          {recommendations.design.colorPalettes.map((pal) => {
                            const active = selectedPalette?.name === pal.name;
                            return (
                              <button
                                key={pal.name}
                                type="button"
                                onClick={() => setSelectedPalette(pal)}
                                className={`text-left rounded-2xl border p-4 transition ${
                                  active
                                    ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500/30"
                                    : "border-slate-200 bg-slate-50/50 hover:border-indigo-300"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-bold text-slate-900">
                                    {pal.name}
                                  </span>
                                  {active && (
                                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                      Selected
                                    </span>
                                  )}
                                </div>
                                <div className="mt-3 grid grid-cols-4 gap-2">
                                  {[
                                    ["Primary", pal.primary],
                                    ["Secondary", pal.secondary],
                                    ["Accent", pal.accent],
                                    ["BG", pal.background],
                                  ].map(([lbl, hex]) => (
                                    <div key={lbl} className="space-y-1">
                                      <div
                                        className="h-10 rounded-lg border border-slate-300/70"
                                        style={{ backgroundColor: hex }}
                                      />
                                      <div className="text-[10px] font-semibold text-slate-700">
                                        {lbl}
                                      </div>
                                      <div className="text-[10px] font-mono text-slate-500">
                                        {hex}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <p className="mt-3 text-xs text-slate-600">
                                  {pal.rationale}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    </div>
                  )}

                  {/* SUB-TAB 3: EDITABLE PROJECT BRIEF */}
                  {subTab === "brief" && (
                    <BriefEditorView
                      title={projectTitle}
                      onTitleChange={setProjectTitle}
                      domain={recommendations.domain}
                      originalText={originalRequest}
                      onOriginalTextChange={setOriginalRequest}
                      analysis={analysis}
                      onAnalysisChange={setAnalysis}
                      features={features}
                      onFeaturesChange={setFeatures}
                      design={recommendations.design}
                      onLayoutChange={(val) =>
                        setRecommendations((prev) =>
                          prev
                            ? { ...prev, design: { ...prev.design, layout: val } }
                            : prev
                        )
                      }
                      selectedTech={selectedTech}
                      onSelectedTechChange={setSelectedTech}
                      selectedPalette={selectedPalette}
                      onSave={handleSaveProject}
                      saving={saving}
                      saveStatus={saveStatus}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. PROJECT HISTORY */}
          {activeTab === "history" && (
            <div className="space-y-4 animate-fade-up">
              {!user ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                  <Clock className="mx-auto h-10 w-10 text-slate-300" />
                  <h2 className="mt-3 text-lg font-bold text-slate-900">
                    Sign in to view your Project History
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your analysed client requests and saved briefs are stored securely
                    per account.
                  </p>
                  <div className="mt-5 flex justify-center gap-3">
                    <Link
                      href="/login"
                      className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/signup"
                      className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Create Account
                    </Link>
                  </div>
                </div>
              ) : loadingProjects ? (
                <div className="flex items-center justify-center py-12 text-slate-500">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Loading projects...
                </div>
              ) : projects.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                  <FolderOpen className="mx-auto h-10 w-10 text-slate-300" />
                  <h2 className="mt-3 text-base font-bold text-slate-900">
                    No saved projects yet
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Run your first analysis in New Chat and click Save inside the
                    Project Brief tab.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">
                            {p.title}
                          </h3>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {p.domain}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {p.originalText}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Updated {new Date(p.updatedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenProject(p)}
                          className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(p.id)}
                          className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. SAVED BRIEFS */}
          {activeTab === "saved-briefs" && (
            <div className="animate-fade-up">
              {projects.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                  <FileText className="mx-auto h-10 w-10 text-slate-300" />
                  <h2 className="mt-3 text-base font-bold text-slate-900">
                    No saved briefs yet
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Save any analysed project brief to access quick Copy and PDF
                    exports here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {p.domain}
                        </span>
                        <h3 className="mt-3 text-base font-bold text-slate-900">
                          {p.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {p.originalText}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleOpenProject(p)}
                          className="flex-1 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Edit Brief
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleOpenProject(p);
                            setTimeout(() => window.print(), 250);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          PDF
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. KNOWLEDGE BASE */}
          {activeTab === "knowledge-base" && (
            <div className="space-y-5 animate-fade-up">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={kbSearch}
                    onChange={(e) => setKbSearch(e.target.value)}
                    placeholder="Search domains, features, vague terms, or rules..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["domains", "Domains & Palettes"],
                    ["vague", "Vague Terms"],
                    ["rules", "Classification Rules"],
                    ["checklist", "Checklist"],
                  ].map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setKbSection(
                          id as "domains" | "vague" | "rules" | "checklist"
                        )
                      }
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        kbSection === id
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {kbSection === "domains" && (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredDomains.map((d) => (
                    <div
                      key={d.profileId}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            {d.profileId}
                          </span>
                          <h3 className="mt-1.5 text-base font-bold text-slate-900">
                            {d.domain}
                          </h3>
                          <p className="text-xs text-slate-500">{d.subdomain}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          {[d.palette.primary, d.palette.secondary, d.palette.accent].map(
                            (hex) => (
                              <span
                                key={hex}
                                title={hex}
                                className="h-5 w-5 rounded-full border border-slate-300"
                                style={{ backgroundColor: hex }}
                              />
                            )
                          )}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {d.suggestedFeatures.slice(0, 6).map((f) => (
                          <span
                            key={f}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-slate-500">
                        <strong className="text-slate-700">Stack:</strong>{" "}
                        {d.technologies.join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {kbSection === "vague" && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredVague.map((v) => (
                    <div
                      key={v.term}
                      className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm"
                    >
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                        “{v.term}”
                      </span>
                      <p className="mt-2 text-xs font-semibold text-slate-800">
                        {v.whyUnclear}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{v.guidance}</p>
                    </div>
                  ))}
                </div>
              )}

              {kbSection === "rules" && (
                <div className="space-y-3">
                  {CLASSIFICATION_RULES.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                          {r.id}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">
                          {r.name}
                        </h3>
                      </div>
                      <p className="mt-2 text-xs text-slate-700">{r.definition}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        <strong>Example:</strong> {r.example}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {kbSection === "checklist" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {DATASET_REQUIREMENT_CHECKLIST.map((c) => (
                    <div
                      key={c.category}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <h3 className="text-sm font-bold text-slate-900">
                        {c.category}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Check: {c.check}
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-indigo-700">
                        “{c.questionIfMissing}”
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. SETTINGS */}
          {activeTab === "settings" && (
            <div className="space-y-5 max-w-2xl animate-fade-up">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Account</h2>
                {user ? (
                  <div className="mt-3 space-y-2 text-sm text-slate-700">
                    <p>
                      <strong>Name:</strong> {user.name}
                    </p>
                    <p>
                      <strong>Email:</strong> {user.email}
                    </p>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">
                    You are currently browsing as a guest.{" "}
                    <Link
                      href="/login"
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      Sign in
                    </Link>{" "}
                    or{" "}
                    <Link
                      href="/signup"
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      create an account
                    </Link>{" "}
                    to save projects.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Cpu className="h-4 w-4 text-indigo-600" />
                  Hybrid AI Provider Chain
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure optional API keys in <code>.env.local</code> — BriefReady
                  always checks the local dataset Knowledge Base first to save tokens.
                </p>
                <ol className="mt-4 space-y-2 text-xs">
                  {[
                    ["1. Dataset KB & Cache", "Active (0 tokens)", true],
                    ["2. Groq API (GROQ_API_KEY)", "Optional fast free tier", false],
                    ["3. Gemini API (GEMINI_API_KEY)", "Optional low-cost tier", false],
                    ["4. OpenAI API (OPENAI_API_KEY)", "Optional fallback", false],
                    ["5. Local Ollama (OLLAMA_BASE_URL)", "Optional offline LLM", false],
                    ["6. Quote-Backed Local Analyzer", "Always available fallback", true],
                  ].map(([name, status, alwaysOn]) => (
                    <li
                      key={String(name)}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                    >
                      <span className="font-semibold text-slate-800">{name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          alwaysOn
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {status}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          )}
        </main>
      </div>

      {analysis && recommendations && (
        <ClarificationDrawer
          open={clarifyOpen}
          onClose={() => setClarifyOpen(false)}
          domain={recommendations.domain}
          analysis={analysis}
        />
      )}
    </div>
  );
}

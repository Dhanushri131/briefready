"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import {
  buildClarificationDraft,
  type ClarificationChannel,
  type ClarificationItem,
  type ClarificationState,
  type ClarificationTone,
  extractClarificationItems,
} from "@/lib/clarification";
import type { VerifiedAnalysis } from "@/lib/schema";

type CachedChannelDraft = {
  draftText: string;
  subjectLine?: string;
  isAiGenerated: boolean;
};

export function ClarificationDrawer({
  open,
  onClose,
  domain,
  analysis,
}: {
  open: boolean;
  onClose: () => void;
  domain: string;
  analysis: VerifiedAnalysis;
}) {
  const allItems = useMemo<ClarificationItem[]>(
    () => extractClarificationItems(analysis.reviewItems),
    [analysis.reviewItems]
  );

  const confirmedSummary = useMemo(() => {
    const conf = analysis.reviewItems
      .filter((r) => r.label === "Confirmed")
      .map((r) => `${r.category}: ${r.quote || r.note}`);
    return conf.slice(0, 3).join("; ") || `${domain} project inquiry`;
  }, [analysis.reviewItems, domain]);

  const [state, setState] = useState<ClarificationState>({
    channel: "whatsapp",
    tone: "friendly",
    selectedItemIds: allItems.map((i) => i.id),
    draftText: "",
    subjectLine: undefined,
    isAiGenerated: false,
  });

  // Per-channel draft cache so switching WhatsApp -> Email -> WhatsApp preserves manual edits
  const [channelCache, setChannelCache] = useState<
    Partial<Record<ClarificationChannel, CachedChannelDraft>>
  >({});

  const [copied, setCopied] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Reset selected items & cache whenever a brand new analysis is opened
  useEffect(() => {
    const ids = allItems.map((i) => i.id);
    const initial = buildClarificationDraft({
      channel: "whatsapp",
      tone: "friendly",
      domain,
      items: allItems,
    });
    setState({
      channel: "whatsapp",
      tone: "friendly",
      selectedItemIds: ids,
      draftText: initial.draftText,
      subjectLine: initial.subjectLine,
      isAiGenerated: false,
    });
    setChannelCache({
      whatsapp: {
        draftText: initial.draftText,
        subjectLine: initial.subjectLine,
        isAiGenerated: false,
      },
    });
    setAiError(null);
  }, [allItems, domain]);

  if (!open) return null;

  function regenerateFromTemplate(
    channel: ClarificationChannel,
    tone: ClarificationTone,
    selectedIds: string[]
  ) {
    const selected = allItems.filter((i) => selectedIds.includes(i.id));
    return buildClarificationDraft({
      channel,
      tone,
      domain,
      items: selected,
    });
  }

  function handleChannelSwitch(nextChannel: ClarificationChannel) {
    if (nextChannel === state.channel) return;
    setAiError(null);

    // Save current channel edits in cache before switching
    const updatedCache: Partial<Record<ClarificationChannel, CachedChannelDraft>> = {
      ...channelCache,
      [state.channel]: {
        draftText: state.draftText,
        subjectLine: state.subjectLine,
        isAiGenerated: state.isAiGenerated,
      },
    };

    const cached = updatedCache[nextChannel];
    if (cached) {
      setChannelCache(updatedCache);
      setState((prev) => ({
        ...prev,
        channel: nextChannel,
        draftText: cached.draftText,
        subjectLine: cached.subjectLine,
        isAiGenerated: cached.isAiGenerated,
      }));
      return;
    }

    const generated = regenerateFromTemplate(
      nextChannel,
      state.tone,
      state.selectedItemIds
    );
    updatedCache[nextChannel] = {
      draftText: generated.draftText,
      subjectLine: generated.subjectLine,
      isAiGenerated: false,
    };
    setChannelCache(updatedCache);
    setState((prev) => ({
      ...prev,
      channel: nextChannel,
      draftText: generated.draftText,
      subjectLine: generated.subjectLine,
      isAiGenerated: false,
    }));
  }

  function handleToneChange(nextTone: ClarificationTone) {
    setAiError(null);
    const generated = regenerateFromTemplate(
      state.channel,
      nextTone,
      state.selectedItemIds
    );
    // Tone change updates active channel & clears stale non-active caches so they match new tone
    setChannelCache({
      [state.channel]: {
        draftText: generated.draftText,
        subjectLine: generated.subjectLine,
        isAiGenerated: false,
      },
    });
    setState((prev) => ({
      ...prev,
      tone: nextTone,
      draftText: generated.draftText,
      subjectLine: generated.subjectLine,
      isAiGenerated: false,
    }));
  }

  function handleToggleItem(id: string) {
    setAiError(null);
    const nextIds = state.selectedItemIds.includes(id)
      ? state.selectedItemIds.filter((x) => x !== id)
      : [...state.selectedItemIds, id];

    const generated = regenerateFromTemplate(state.channel, state.tone, nextIds);
    setChannelCache({
      [state.channel]: {
        draftText: generated.draftText,
        subjectLine: generated.subjectLine,
        isAiGenerated: false,
      },
    });
    setState((prev) => ({
      ...prev,
      selectedItemIds: nextIds,
      draftText: generated.draftText,
      subjectLine: generated.subjectLine,
      isAiGenerated: false,
    }));
  }

  async function handleCopyMessage() {
    const fullText =
      state.channel === "email" && state.subjectLine
        ? `Subject: ${state.subjectLine}\n\n${state.draftText}`
        : state.draftText;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function handleRegenerateWithAI() {
    setAiError(null);
    setPolishing(true);
    const selected = allItems.filter((i) => state.selectedItemIds.includes(i.id));
    const unclearItems = selected
      .filter((i) => i.kind === "Unclear")
      .map((i) => i.promptLine);
    const missingItems = selected
      .filter((i) => i.kind === "Missing")
      .map((i) => i.promptLine);

    try {
      const res = await fetch("/api/clarify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: state.channel,
          tone: state.tone,
          domain,
          confirmedSummary,
          unclearItems,
          missingItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Could not polish with AI.");
        return;
      }

      const nextSubject = data.subjectLine ?? state.subjectLine;
      setChannelCache((prev) => ({
        ...prev,
        [state.channel]: {
          draftText: data.draftText,
          subjectLine: nextSubject,
          isAiGenerated: true,
        },
      }));
      setState((prev) => ({
        ...prev,
        draftText: data.draftText,
        subjectLine: nextSubject,
        isAiGenerated: true,
      }));
    } catch {
      setAiError("Network error while contacting AI polish endpoint.");
    } finally {
      setPolishing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200 animate-fade-up">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Draft Client Follow-Up
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  state.isAiGenerated
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {state.isAiGenerated ? (
                  <>
                    <Sparkles className="h-3 w-3" />
                    AI Polished
                  </>
                ) : (
                  <>
                    <Zap className="h-3 w-3" />
                    0 tokens (Template)
                  </>
                )}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Send clear, scannable questions for your {domain} project.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Channel Switcher */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Channel
            </label>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
                  { id: "email", label: "Email", icon: Mail },
                  { id: "slack", label: "Slack", icon: Send },
                ] as const
              ).map((ch) => {
                const Icon = ch.icon;
                const active = state.channel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleChannelSwitch(ch.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {ch.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone Selector */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Tone
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "friendly", label: "Warm & Friendly" },
                  { id: "professional", label: "Direct & Professional" },
                  { id: "urgent", label: "Short & Urgent" },
                ] as const
              ).map((t) => {
                const active = state.tone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToneChange(t.id)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Included Questions Checkboxes */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Included Questions ({state.selectedItemIds.length}/{allItems.length})
              </label>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
              {allItems.length === 0 ? (
                <p className="text-xs italic text-slate-500 p-1">
                  No Unclear or Missing items found — your brief is already complete!
                </p>
              ) : (
                allItems.map((item) => {
                  const checked = state.selectedItemIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white px-2.5 py-2 text-xs border border-slate-200/80 hover:border-indigo-200"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleItem(item.id)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="flex-1 text-slate-700">
                        <span
                          className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            item.kind === "Unclear"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {item.kind}
                        </span>
                        <strong className="text-slate-900">{item.category}</strong>
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Email Subject Line */}
          {state.channel === "email" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Subject
              </label>
              <input
                type="text"
                value={state.subjectLine || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setState((prev) => ({ ...prev, subjectLine: val }));
                  setChannelCache((prev) => ({
                    ...prev,
                    email: {
                      draftText: state.draftText,
                      subjectLine: val,
                      isAiGenerated: state.isAiGenerated,
                    },
                  }));
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          )}

          {/* Live Message Preview (Editable Textarea) */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Message Preview (Editable)
            </label>
            <textarea
              rows={11}
              value={state.draftText}
              onChange={(e) => {
                const val = e.target.value;
                setState((prev) => ({ ...prev, draftText: val }));
                setChannelCache((prev) => ({
                  ...prev,
                  [state.channel]: {
                    draftText: val,
                    subjectLine: state.subjectLine,
                    isAiGenerated: state.isAiGenerated,
                  },
                }));
              }}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {aiError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              {aiError}
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={handleRegenerateWithAI}
            disabled={polishing || state.selectedItemIds.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 transition"
          >
            {polishing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {polishing ? "Polishing..." : "Regenerate with AI"}
          </button>

          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Message
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

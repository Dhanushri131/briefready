"use client";

import React, { useState } from "react";
import { Check, Layout, Palette, Plus, Layers, X, Zap } from "lucide-react";
import type {
  DesignRecommendation,
  FeatureRecommendation,
} from "@/lib/knowledge-base";

export default function FeatureDesignPanel({
  domain,
  kbMatched,
  matchedKeywords,
  features,
  design,
  selectedPaletteName,
  onChangeFeatures,
  onSelectPalette,
}: {
  domain: string;
  kbMatched: boolean;
  matchedKeywords: string[];
  features: FeatureRecommendation[];
  design: DesignRecommendation;
  selectedPaletteName: string;
  onChangeFeatures: (next: FeatureRecommendation[]) => void;
  onSelectPalette: (name: string) => void;
}) {
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  function setStatus(id: string, status: FeatureRecommendation["status"]) {
    onChangeFeatures(
      features.map((f) => (f.id === id ? { ...f, status } : f))
    );
  }

  function editFeatureName(id: string, name: string) {
    onChangeFeatures(features.map((f) => (f.id === id ? { ...f, name } : f)));
  }

  function addCustomFeature() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onChangeFeatures([
      ...features,
      {
        id: `custom-feat-${Date.now()}`,
        name: trimmed,
        description: newDesc.trim() || "Added by freelancer.",
        category: "Custom",
        priority: "Recommended",
        status: "selected",
        source: "custom",
      },
    ]);
    setNewName("");
    setNewDesc("");
  }

  const selectedCount = features.filter((f) => f.status === "selected").length;

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Hybrid AI Source Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-indigo-900">
          <Zap className="h-4 w-4 text-emerald-600" />
          <span>
            Detected Domain: <strong>{domain}</strong>
            {kbMatched && matchedKeywords.length > 0 && (
              <span className="text-indigo-700">
                {" "}
                (matched: {matchedKeywords.slice(0, 5).join(", ")})
              </span>
            )}
          </span>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-emerald-700 ring-1 ring-emerald-200">
          {kbMatched ? "Knowledge Base Hit · 0 AI tokens" : "Generic KB Template"}
        </span>
      </div>

      {/* Interactive Feature Selector */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Recommended Features ({selectedCount} selected)
            </h4>
            <p className="text-xs text-slate-500">
              Select, reject, or rename features — selected features are included in your downloadable brief.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {features.map((feat) => (
            <div
              key={feat.id}
              className={`rounded-xl border p-3.5 transition ${
                feat.status === "selected"
                  ? "border-emerald-300 bg-emerald-50/40"
                  : feat.status === "rejected"
                    ? "border-slate-200 bg-slate-100/70 opacity-60"
                    : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <input
                  type="text"
                  value={feat.name}
                  onChange={(e) => editFeatureName(feat.id, e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-900 focus:outline-none"
                />
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {feat.priority}
                </span>
              </div>
              <p className="mt-1 text-xs leading-snug text-slate-600">
                {feat.description}
              </p>
              <div className="mt-3 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStatus(feat.id, "selected")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    feat.status === "selected"
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                  }`}
                >
                  <Check className="h-3 w-3" />
                  Select
                </button>
                <button
                  type="button"
                  onClick={() => setStatus(feat.id, "rejected")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    feat.status === "rejected"
                      ? "bg-rose-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-rose-50"
                  }`}
                >
                  <X className="h-3 w-3" />
                  Reject
                </button>
                <span className="ml-auto text-[10px] text-slate-400">
                  {feat.category}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Add Custom Feature */}
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Add custom feature name..."
            className="min-w-[180px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description (optional)"
            className="min-w-[200px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={addCustomFeature}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Feature
          </button>
        </div>
      </div>

      {/* Tech Stack, UI Components, Layout */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <h5 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <Layers className="h-3.5 w-3.5 text-indigo-600" />
            Recommended Stack
          </h5>
          <div className="flex flex-wrap gap-1.5">
            {design.technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <h5 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <Layout className="h-3.5 w-3.5 text-emerald-600" />
            UI Components
          </h5>
          <div className="flex flex-wrap gap-1.5">
            {design.uiComponents.map((comp) => (
              <span
                key={comp}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700"
              >
                {comp}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <h5 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <Layout className="h-3.5 w-3.5 text-amber-600" />
            Suggested Layout
          </h5>
          <p className="text-xs leading-relaxed text-slate-600">
            {design.layout}
          </p>
        </div>
      </div>

      {/* Color Palettes */}
      <div>
        <h5 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-900">
          <Palette className="h-3.5 w-3.5 text-violet-600" />
          Color Combination Suggestions (click to select for brief)
        </h5>
        <div className="grid gap-3 md:grid-cols-2">
          {design.colorPalettes.map((palette) => {
            const active = selectedPaletteName === palette.name;
            return (
              <button
                key={palette.name}
                type="button"
                onClick={() => onSelectPalette(palette.name)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    {palette.name}
                  </span>
                  {active && (
                    <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-white">
                      Selected
                    </span>
                  )}
                </div>
                <div className="mb-2 flex gap-1.5">
                  {[
                    palette.primary,
                    palette.secondary,
                    palette.accent,
                    palette.background,
                  ].map((hex, i) => (
                    <div key={`${hex}-${i}`} className="flex-1">
                      <div
                        className="h-7 rounded-md border border-slate-200"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="mt-0.5 block text-center font-mono text-[9px] text-slate-500">
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] leading-snug text-slate-600">
                  {palette.rationale}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

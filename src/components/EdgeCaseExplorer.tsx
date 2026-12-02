import React, { useMemo, useState } from 'react';
import { Compass, Download, CheckCircle2, Circle, Layers, ShieldAlert } from 'lucide-react';
import { EdgeCaseCategory, EdgeCaseIdea, Priority } from '../types/qa';
import { generateEdgeCases } from '../engines/edgeCaseEngine';
import { downloadFile, slugify } from '../utils/export';
import { PriorityBadge } from './Badge';

const CONTEXT_TAGS = [
  'Payments & Pricing',
  'Catalog & Bulk Import',
  'Auth & RBAC',
  'Async & Webhooks',
  'Inventory & Orders',
  'Date & Scheduling',
];

const RISK_ORDER: Priority[] = ['Critical', 'High', 'Medium', 'Low'];
const CATEGORY_ORDER: EdgeCaseCategory[] = [
  'Concurrency & State',
  'Input & Data Integrity',
  'Scale & Boundaries',
  'Integrations & Resilience',
  'Session & Navigation',
  'Localization & Temporal',
];

export const EdgeCaseExplorer: React.FC = () => {
  const [featureInput, setFeatureInput] = useState(
    'Enterprise E-Commerce Checkout with Promo Codes, Inventory Reservation, and Payment Capture'
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(['Payments & Pricing', 'Inventory & Orders']);
  const [groupBy, setGroupBy] = useState<'risk' | 'category'>('risk');
  const [exploredMap, setExploredMap] = useState<Record<string, boolean>>({});

  const ideas: EdgeCaseIdea[] = useMemo(() => {
    return generateEdgeCases(featureInput, selectedTags).map((item) => ({
      ...item,
      explored: Boolean(exploredMap[item.id]),
    }));
  }, [featureInput, selectedTags, exploredMap]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleExplored = (id: string) => {
    setExploredMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const exploredCount = ideas.filter((i) => i.explored).length;

  const grouped = useMemo(() => {
    if (groupBy === 'risk') {
      return RISK_ORDER.map((risk) => ({
        title: `${risk} Risk`,
        items: ideas.filter((i) => i.risk === risk),
      })).filter((g) => g.items.length > 0);
    }
    return CATEGORY_ORDER.map((cat) => ({
      title: cat,
      items: ideas.filter((i) => i.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [ideas, groupBy]);

  const handleExportMarkdown = () => {
    const md = [
      `# Exploratory Edge Case Charter`,
      `**Target Feature:** ${featureInput}`,
      `**Context Tags:** ${selectedTags.join(', ') || 'None'}`,
      `**Explored:** ${exploredCount} / ${ideas.length}`,
      '',
      ...grouped.flatMap((g) => [
        `## ${g.title} (${g.items.length})`,
        ...g.items.map(
          (item) =>
            `- [${item.explored ? 'x' : ' '}] **${item.dimension}** (${item.risk} | ${item.category})\n  - *Scenario:* ${item.scenario}\n  - *How to Test:* ${item.howToTest}\n  - *Potential Failure:* ${item.failureMode}`
        ),
        '',
      ]),
    ].join('\n');
    downloadFile(`${slugify(featureInput)}-edge-cases.md`, md, 'text/markdown');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Edge Case Explorer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            “Don&apos;t just test whether the software works. Challenge how it can fail.” — 23 failure dimensions.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportMarkdown}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
        >
          <Download className="w-3.5 h-3.5" /> Export Charter (.md)
        </button>
      </div>

      {/* Feature Prompt & Context */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Feature or Business Requirement Under Test
          </label>
          <textarea
            rows={2}
            value={featureInput}
            onChange={(e) => setFeatureInput(e.target.value)}
            placeholder="Describe the feature, workflow, or user story you want to stress-test..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Risk Boost Context:</span>
            {CONTEXT_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-2.5 py-1 text-xs rounded-full border transition ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Group by:</span>
            <button
              type="button"
              onClick={() => setGroupBy('risk')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border ${
                groupBy === 'risk'
                  ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-700'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Risk
            </button>
            <button
              type="button"
              onClick={() => setGroupBy('category')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border ${
                groupBy === 'category'
                  ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-700'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Category
            </button>
          </div>
        </div>

        {/* Progress */}
        <div className="pt-1">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Exploratory Coverage Progress</span>
            <span className="font-mono font-semibold text-emerald-500">
              {exploredCount} / {ideas.length} explored
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{ width: `${Math.round((exploredCount / ideas.length) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Grouped Edge Cases */}
      <div className="space-y-6">
        {grouped.map((group) => (
          <div key={group.title} className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-500" />
              {group.title}
              <span className="text-xs font-mono text-slate-500">({group.items.length})</span>
            </h2>
            <div className="grid md:grid-cols-2 gap-3">
              {group.items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleExplored(item.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition space-y-2 text-xs ${
                    item.explored
                      ? 'border-emerald-500/40 bg-emerald-500/5 opacity-80'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-emerald-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.explored ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {item.dimension}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.category}
                      </span>
                      <PriorityBadge priority={item.risk} />
                    </div>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">{item.scenario}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    <strong>How to Test:</strong> {item.howToTest}
                  </p>
                  <p className="text-rose-600 dark:text-rose-400">
                    <strong>Failure Mode:</strong> {item.failureMode}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

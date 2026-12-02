import React, { useMemo, useState } from 'react';
import { ShieldAlert, Plus, Trash2, Download, Info } from 'lucide-react';
import { RiskFeatureInput } from '../types/qa';
import {
  evaluateAndSortRiskFeatures,
  RISK_THRESHOLDS,
  RISK_WEIGHTS,
} from '../engines/riskEngine';
import { downloadFile, toCsv } from '../utils/export';
import { PriorityBadge } from './Badge';

interface RiskBasedEngineProps {
  features: RiskFeatureInput[];
  setFeatures: React.Dispatch<React.SetStateAction<RiskFeatureInput[]>>;
}

const RATING_LABELS: {
  key: keyof Pick<
    RiskFeatureInput,
    | 'businessImpact'
    | 'failureProbability'
    | 'technicalComplexity'
    | 'integrationDependencies'
    | 'dataSensitivity'
    | 'changeFrequency'
  >;
  label: string;
  weight: string;
}[] = [
  { key: 'businessImpact', label: 'Business Impact', weight: '25%' },
  { key: 'failureProbability', label: 'Failure Probability', weight: '20%' },
  { key: 'technicalComplexity', label: 'Technical Complexity', weight: '15%' },
  { key: 'integrationDependencies', label: 'Integration Deps', weight: '15%' },
  { key: 'dataSensitivity', label: 'Data Sensitivity', weight: '15%' },
  { key: 'changeFrequency', label: 'Change Frequency', weight: '10%' },
];

export const RiskBasedEngine: React.FC<RiskBasedEngineProps> = ({
  features,
  setFeatures,
}) => {
  const [newFeatureName, setNewFeatureName] = useState('');
  const [newModule, setNewModule] = useState('');
  const [showMethodology, setShowMethodology] = useState(true);

  const evaluated = useMemo(() => evaluateAndSortRiskFeatures(features), [features]);

  const counts = useMemo(() => {
    return {
      Critical: evaluated.filter((e) => e.riskLevel === 'Critical').length,
      High: evaluated.filter((e) => e.riskLevel === 'High').length,
      Medium: evaluated.filter((e) => e.riskLevel === 'Medium').length,
      Low: evaluated.filter((e) => e.riskLevel === 'Low').length,
    };
  }, [evaluated]);

  const handleAddFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeatureName.trim()) return;
    setFeatures((prev) => [
      ...prev,
      {
        id: `risk-${Date.now()}`,
        featureName: newFeatureName.trim(),
        module: newModule.trim() || 'Core',
        businessImpact: 3,
        failureProbability: 3,
        technicalComplexity: 3,
        integrationDependencies: 3,
        dataSensitivity: 3,
        changeFrequency: 3,
      },
    ]);
    setNewFeatureName('');
    setNewModule('');
  };

  const updateRating = (id: string, key: keyof RiskFeatureInput, value: number) => {
    setFeatures((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: value } : f))
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'Feature',
      'Module',
      'Risk Score (0-100)',
      'Risk Level',
      'Business Impact',
      'Failure Probability',
      'Technical Complexity',
      'Integration Dependencies',
      'Data Sensitivity',
      'Change Frequency',
      'Suggested Test Depth',
      'Recommendations',
    ];
    const rows = evaluated.map((e) => [
      e.featureName,
      e.module,
      e.riskScore,
      e.riskLevel,
      e.businessImpact,
      e.failureProbability,
      e.technicalComplexity,
      e.integrationDependencies,
      e.dataSensitivity,
      e.changeFrequency,
      e.suggestedTestDepth,
      e.recommendations.join(' | '),
    ]);
    downloadFile('qaforge-risk-matrix.csv', toCsv(headers, rows), 'text/csv');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Risk-Based Testing Engine
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Quantify release risk across 6 engineering dimensions and prioritize test depth.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMethodology(!showMethodology)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
          >
            <Info className="w-3.5 h-3.5" /> {showMethodology ? 'Hide' : 'Show'} Methodology
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Methodology Card */}
      {showMethodology && (
        <div className="p-4 rounded-xl border border-sky-500/25 bg-sky-500/5 text-xs space-y-2">
          <div className="font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
            <Info className="w-4 h-4" /> Transparent Risk Scoring Methodology
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            Each factor is rated <strong>1 (Lowest)</strong> to <strong>5 (Highest)</strong>. The
            weighted average is normalized to a <strong>0–100</strong> scale:{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
              Score = round(((WeightedAvg - 1) / 4) * 100)
            </code>
            .
          </p>
          <div className="flex flex-wrap gap-3 text-slate-600 dark:text-slate-300">
            <span>
              <strong>Weights:</strong> Business Impact {RISK_WEIGHTS.businessImpact * 100}% ·
              Failure Prob {RISK_WEIGHTS.failureProbability * 100}% · Complexity{' '}
              {RISK_WEIGHTS.technicalComplexity * 100}% · Integrations{' '}
              {RISK_WEIGHTS.integrationDependencies * 100}% · Data Sensitivity{' '}
              {RISK_WEIGHTS.dataSensitivity * 100}% · Change Freq{' '}
              {RISK_WEIGHTS.changeFrequency * 100}%
            </span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400">
              Critical: &ge; {RISK_THRESHOLDS.Critical}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400">
              High: {RISK_THRESHOLDS.High}–74
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400">
              Medium: {RISK_THRESHOLDS.Medium}–54
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-500/15 text-slate-400">
              Low: 0–34
            </span>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(['Critical', 'High', 'Medium', 'Low'] as const).map((lvl) => (
          <div
            key={lvl}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 flex items-center justify-between"
          >
            <PriorityBadge priority={lvl} />
            <span className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
              {counts[lvl]}
            </span>
          </div>
        ))}
      </div>

      {/* Add Feature Form */}
      <form
        onSubmit={handleAddFeature}
        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Feature / Component Name
          </label>
          <input
            required
            value={newFeatureName}
            onChange={(e) => setNewFeatureName(e.target.value)}
            placeholder="e.g. Refund Webhook Reconciliation"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <div className="w-48">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Module
          </label>
          <input
            value={newModule}
            onChange={(e) => setNewModule(e.target.value)}
            placeholder="e.g. Payments"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
        >
          <Plus className="w-4 h-4" /> Add Feature
        </button>
      </form>

      {/* Ranked Risk Cards */}
      <div className="space-y-4">
        {evaluated.map((item) => (
          <div
            key={item.id}
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {item.featureName}
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {item.module}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  <strong>Recommended Depth:</strong> {item.suggestedTestDepth}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
                    {item.riskScore}
                    <span className="text-xs text-slate-400">/100</span>
                  </div>
                  <PriorityBadge priority={item.riskLevel} />
                </div>
                <button
                  type="button"
                  onClick={() => setFeatures((prev) => prev.filter((f) => f.id !== item.id))}
                  className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                  title="Remove feature"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 6 Sliders */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {RATING_LABELS.map(({ key, label, weight }) => (
                <div
                  key={key}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60"
                >
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {label} <span className="text-slate-400">({weight})</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-500">{item[key]}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={item[key]}
                    onChange={(e) => updateRating(item.id, key, Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            {/* Recommendations */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <strong className="text-slate-800 dark:text-slate-200 block mb-1">
                Risk-Prioritized Testing Strategy:
              </strong>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                {item.recommendations.map((rec, idx) => (
                  <li key={idx}>• {rec}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

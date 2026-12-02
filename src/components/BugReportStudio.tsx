import React, { useMemo, useState } from 'react';
import { Bug, Copy, Check, Download, FileText } from 'lucide-react';
import {
  BugPriority,
  BugReportInput,
  BugSeverity,
  Reproducibility,
} from '../types/qa';
import { buildStructuredBugReport } from '../engines/bugReportEngine';
import { BUG_REPORT_PRESETS } from '../data/presets';
import { copyToClipboard, downloadFile, slugify } from '../utils/export';

const SEVERITIES: BugSeverity[] = ['Blocker', 'Critical', 'Major', 'Minor', 'Trivial'];
const PRIORITIES: BugPriority[] = [
  'P0 - Immediate',
  'P1 - High',
  'P2 - Medium',
  'P3 - Low',
];
const REPRODUCIBILITIES: Reproducibility[] = [
  'Always',
  'Intermittent',
  'Once',
  'Unable to Reproduce',
];

interface BugReportStudioProps {
  draftReport?: BugReportInput | null;
}

export const BugReportStudio: React.FC<BugReportStudioProps> = ({ draftReport }) => {
  const [form, setForm] = useState<BugReportInput>(
    () => draftReport || BUG_REPORT_PRESETS[0].data
  );
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (draftReport) {
      setForm(draftReport);
    }
  }, [draftReport]);

  const report = useMemo(() => buildStructuredBugReport(form), [form]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(report.markdown);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleExportMd = () => {
    downloadFile(`${slugify(form.title)}-bug-report.md`, report.markdown, 'text/markdown');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Bug Report Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Document reproducible, developer-ready defect reports with automated impact analysis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {BUG_REPORT_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setForm(p.data)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-500/60"
            >
              Preset: {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-6 items-start">
        {/* Input Form */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Bug Title
            </label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Module
              </label>
              <input
                value={form.module}
                onChange={(e) => setForm({ ...form, module: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Environment
              </label>
              <input
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Build Version
              </label>
              <input
                value={form.buildVersion}
                onChange={(e) => setForm({ ...form, buildVersion: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Severity
              </label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value as BugSeverity })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as BugPriority })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Reproducibility
              </label>
              <select
                value={form.reproducibility}
                onChange={(e) =>
                  setForm({ ...form, reproducibility: e.target.value as Reproducibility })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {REPRODUCIBILITIES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Preconditions
            </label>
            <textarea
              rows={2}
              value={form.preconditions}
              onChange={(e) => setForm({ ...form, preconditions: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Steps to Reproduce (one per line)
            </label>
            <textarea
              rows={4}
              value={form.stepsToReproduce}
              onChange={(e) => setForm({ ...form, stepsToReproduce: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Test Data
            </label>
            <input
              value={form.testData}
              onChange={(e) => setForm({ ...form, testData: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Expected Result
              </label>
              <textarea
                rows={3}
                value={form.expectedResult}
                onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Actual Result
              </label>
              <textarea
                rows={3}
                value={form.actualResult}
                onChange={(e) => setForm({ ...form, actualResult: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Attachments / Evidence References
            </label>
            <input
              value={form.attachments}
              onChange={(e) => setForm({ ...form, attachments: e.target.value })}
              placeholder="e.g. HAR file, console logs, screenshots, correlation ID"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
        </div>

        {/* Structured Live Preview */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-slate-100">
              <FileText className="w-4 h-4 text-emerald-500" />
              Structured Report Preview
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:border-emerald-500"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied Markdown' : 'Copy Markdown'}
              </button>
              <button
                type="button"
                onClick={handleExportMd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              >
                <Download className="w-3.5 h-3.5" /> Export .md
              </button>
            </div>
          </div>

          <div className="space-y-4 text-xs leading-relaxed">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Bug className="w-3.5 h-3.5 text-rose-500" /> 1. Bug Description
              </h3>
              <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">
                {report.bugDescription}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                2. Steps to Reproduce
              </h3>
              <ol className="list-decimal list-inside mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                {report.stepsToReproduce.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                <h3 className="font-semibold text-emerald-700 dark:text-emerald-300">
                  3. Expected Result
                </h3>
                <p className="mt-1 text-slate-700 dark:text-slate-200">{report.expectedResult}</p>
              </div>
              <div className="p-3 rounded-lg bg-rose-500/5 border border-rose-500/20">
                <h3 className="font-semibold text-rose-700 dark:text-rose-300">
                  4. Actual Result
                </h3>
                <p className="mt-1 text-slate-700 dark:text-slate-200">{report.actualResult}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">5. Environment</h3>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{report.environmentSummary}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  6. Severity and Priority
                </h3>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{report.severityAndPriority}</p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
              <h3 className="font-semibold text-amber-700 dark:text-amber-300">
                7. Impact Analysis
              </h3>
              <p className="mt-1 text-slate-700 dark:text-slate-200">{report.impactAnalysis}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                8. Additional Notes
              </h3>
              <p className="mt-1 whitespace-pre-line font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {report.additionalNotes}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

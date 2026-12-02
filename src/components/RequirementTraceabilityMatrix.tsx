import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Download, AlertCircle, Link2 } from 'lucide-react';
import {
  ExecutionStatus,
  Priority,
  RequirementItem,
  TraceabilityLink,
} from '../types/qa';
import { computeRtmMetrics } from '../engines/rtmEngine';
import { downloadFile, toCsv } from '../utils/export';
import { PriorityBadge, StatusBadge } from './Badge';

interface RtmProps {
  requirements: RequirementItem[];
  setRequirements: React.Dispatch<React.SetStateAction<RequirementItem[]>>;
  links: TraceabilityLink[];
  setLinks: React.Dispatch<React.SetStateAction<TraceabilityLink[]>>;
}

const STATUSES: ExecutionStatus[] = ['Pass', 'Fail', 'Blocked', 'Not Run'];

export const RequirementTraceabilityMatrix: React.FC<RtmProps> = ({
  requirements,
  setRequirements,
  links,
  setLinks,
}) => {
  const [reqForm, setReqForm] = useState({
    reqId: '',
    title: '',
    module: '',
    priority: 'High' as Priority,
    source: '',
    acceptanceCriteria: '',
  });

  const [linkForm, setLinkForm] = useState({
    reqId: requirements[0]?.reqId || '',
    testCaseId: '',
    testCaseTitle: '',
    testType: 'Positive',
    status: 'Not Run' as ExecutionStatus,
    defectId: '',
  });

  const metrics = useMemo(() => computeRtmMetrics(requirements, links), [requirements, links]);

  const handleAddRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.title.trim()) return;
    const reqId =
      reqForm.reqId.trim() || `REQ-${101 + requirements.length}`;
    setRequirements((prev) => [
      ...prev,
      {
        id: `req-${Date.now()}`,
        reqId,
        title: reqForm.title.trim(),
        module: reqForm.module.trim() || 'Core',
        priority: reqForm.priority,
        source: reqForm.source.trim() || 'BACKLOG',
        acceptanceCriteria: reqForm.acceptanceCriteria.trim() || 'Defined in story.',
      },
    ]);
    setReqForm({
      reqId: '',
      title: '',
      module: '',
      priority: 'High',
      source: '',
      acceptanceCriteria: '',
    });
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const targetReq = linkForm.reqId || requirements[0]?.reqId;
    if (!targetReq || !linkForm.testCaseTitle.trim()) return;
    setLinks((prev) => [
      ...prev,
      {
        id: `link-${Date.now()}`,
        reqId: targetReq,
        testCaseId: linkForm.testCaseId.trim() || `TC-${String(prev.length + 1).padStart(3, '0')}`,
        testCaseTitle: linkForm.testCaseTitle.trim(),
        testType: linkForm.testType,
        status: linkForm.status,
        defectId: linkForm.defectId.trim(),
      },
    ]);
    setLinkForm({
      ...linkForm,
      testCaseId: '',
      testCaseTitle: '',
      defectId: '',
    });
  };

  const updateLink = (id: string, patch: Partial<TraceabilityLink>) => {
    setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleExportCsv = () => {
    const headers = [
      'Requirement ID',
      'Requirement Title',
      'Module',
      'Priority',
      'Source',
      'Test Case ID',
      'Test Case Title',
      'Test Type',
      'Execution Status',
      'Defect ID',
    ];
    const rows: unknown[][] = [];
    requirements.forEach((req) => {
      const reqLinks = links.filter((l) => l.reqId === req.reqId);
      if (reqLinks.length === 0) {
        rows.push([
          req.reqId,
          req.title,
          req.module,
          req.priority,
          req.source,
          'UNCOVERED',
          '',
          '',
          'Not Run',
          '',
        ]);
      } else {
        reqLinks.forEach((l) => {
          rows.push([
            req.reqId,
            req.title,
            req.module,
            req.priority,
            req.source,
            l.testCaseId,
            l.testCaseTitle,
            l.testType,
            l.status,
            l.defectId,
          ]);
        });
      }
    });
    downloadFile('qaforge-rtm.csv', toCsv(headers, rows), 'text/csv');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Requirement Traceability Matrix (RTM)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Map requirements to test cases, track execution status, and surface coverage gaps.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
        >
          <Download className="w-3.5 h-3.5" /> Export RTM CSV
        </button>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
          <div className="text-xs text-slate-500">Requirements</div>
          <div className="text-2xl font-bold font-mono">{metrics.totalRequirements}</div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
          <div className="text-xs text-slate-500">Req Coverage</div>
          <div className="text-2xl font-bold font-mono text-emerald-500">
            {metrics.coveragePercent}%
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
          <div className="text-xs text-slate-500">Mapped Test Cases</div>
          <div className="text-2xl font-bold font-mono">{metrics.totalLinks}</div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
          <div className="text-xs text-slate-500">Pass Rate (Executed)</div>
          <div className="text-2xl font-bold font-mono text-sky-500">
            {metrics.passRatePercent}%
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
          <div className="text-xs text-slate-500">Linked Defects</div>
          <div className="text-2xl font-bold font-mono text-rose-500">{metrics.defectCount}</div>
        </div>
      </div>

      {/* Uncovered Requirements Alert */}
      {metrics.uncoveredRequirements.length > 0 && (
        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-700 dark:text-amber-300">
              Coverage Gap Detected ({metrics.uncoveredRequirements.length} uncovered):
            </strong>{' '}
            <span className="text-slate-600 dark:text-slate-300">
              {metrics.uncoveredRequirements.map((r) => `${r.reqId} (${r.title})`).join(', ')}
            </span>
          </div>
        </div>
      )}

      {/* Add Requirement + Map Test Case Forms */}
      <div className="grid lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleAddRequirement}
          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3 text-xs"
        >
          <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            Add Requirement
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              value={reqForm.reqId}
              onChange={(e) => setReqForm({ ...reqForm, reqId: e.target.value })}
              placeholder="REQ-105 (auto)"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
            <input
              value={reqForm.module}
              onChange={(e) => setReqForm({ ...reqForm, module: e.target.value })}
              placeholder="Module"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <select
              value={reqForm.priority}
              onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value as Priority })}
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <input
            required
            value={reqForm.title}
            onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
            placeholder="Requirement title *"
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={reqForm.source}
              onChange={(e) => setReqForm({ ...reqForm, source: e.target.value })}
              placeholder="Jira / Story ID"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
            <input
              value={reqForm.acceptanceCriteria}
              onChange={(e) => setReqForm({ ...reqForm, acceptanceCriteria: e.target.value })}
              placeholder="Acceptance criteria summary"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
          >
            <Plus className="w-3.5 h-3.5" /> Add Requirement
          </button>
        </form>

        <form
          onSubmit={handleAddLink}
          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3 text-xs"
        >
          <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            Map Test Case to Requirement
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={linkForm.reqId || requirements[0]?.reqId || ''}
              onChange={(e) => setLinkForm({ ...linkForm, reqId: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            >
              {requirements.map((r) => (
                <option key={r.id} value={r.reqId}>
                  {r.reqId} — {r.title.slice(0, 28)}
                </option>
              ))}
            </select>
            <input
              value={linkForm.testCaseId}
              onChange={(e) => setLinkForm({ ...linkForm, testCaseId: e.target.value })}
              placeholder="TC-015 (auto)"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
          </div>
          <input
            required
            value={linkForm.testCaseTitle}
            onChange={(e) => setLinkForm({ ...linkForm, testCaseTitle: e.target.value })}
            placeholder="Test Case Title *"
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              value={linkForm.testType}
              onChange={(e) => setLinkForm({ ...linkForm, testType: e.target.value })}
              placeholder="Type (e.g. Negative)"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <select
              value={linkForm.status}
              onChange={(e) =>
                setLinkForm({ ...linkForm, status: e.target.value as ExecutionStatus })
              }
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              value={linkForm.defectId}
              onChange={(e) => setLinkForm({ ...linkForm, defectId: e.target.value })}
              placeholder="Defect ID (opt)"
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={requirements.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 disabled:opacity-40"
          >
            <Link2 className="w-3.5 h-3.5" /> Map Test Case
          </button>
        </form>
      </div>

      {/* Traceability Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Requirement</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Mapped Test Cases &amp; Execution</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {requirements.map((req) => {
                const reqLinks = links.filter((l) => l.reqId === req.reqId);
                return (
                  <tr key={req.id} className="align-top">
                    <td className="px-4 py-3 max-w-xs">
                      <div className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {req.reqId} · <span className="text-slate-400">{req.source}</span>
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {req.title}
                      </div>
                      <div className="text-slate-500 mt-0.5">{req.acceptanceCriteria}</div>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={req.priority} />
                    </td>
                    <td className="px-4 py-3">
                      {reqLinks.length === 0 ? (
                        <span className="text-amber-500 font-medium">
                          No test cases mapped yet
                        </span>
                      ) : (
                        <div className="space-y-2">
                          {reqLinks.map((link) => (
                            <div
                              key={link.id}
                              className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60"
                            >
                              <div>
                                <span className="font-mono font-semibold mr-2">
                                  {link.testCaseId}
                                </span>
                                <span className="text-slate-700 dark:text-slate-200">
                                  {link.testCaseTitle}
                                </span>
                                <span className="ml-2 text-[11px] text-slate-400">
                                  [{link.testType}]
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <StatusBadge status={link.status} />
                                <select
                                  value={link.status}
                                  onChange={(e) =>
                                    updateLink(link.id, {
                                      status: e.target.value as ExecutionStatus,
                                    })
                                  }
                                  className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  {STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  value={link.defectId}
                                  onChange={(e) =>
                                    updateLink(link.id, { defectId: e.target.value })
                                  }
                                  placeholder="Bug ID"
                                  className="w-20 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLinks((prev) => prev.filter((l) => l.id !== link.id))
                                  }
                                  className="text-slate-400 hover:text-rose-500"
                                  title="Unlink"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setRequirements((prev) => prev.filter((r) => r.id !== req.id));
                          setLinks((prev) => prev.filter((l) => l.reqId !== req.reqId));
                        }}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        title="Delete requirement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

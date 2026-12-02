import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  AlertTriangle,
  BarChart3,
  GitBranch,
  Bot,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  GeneratedTestCase,
  RequirementItem,
  RiskFeatureInput,
  TestSuite,
  TraceabilityLink,
} from '../types/qa';
import {
  analyzeAutomationReadiness,
  analyzeChangeImpact,
  analyzeCoverageGaps,
  analyzeRequirementIntelligence,
} from '../engines/intelligenceEngine';
import { PriorityBadge } from './Badge';

interface QualityIntelligenceHubProps {
  suites: TestSuite[];
  testCases: GeneratedTestCase[];
  requirements: RequirementItem[];
  rtmLinks: TraceabilityLink[];
  riskFeatures: RiskFeatureInput[];
}

type HubTab = 'req-intel' | 'coverage-gaps' | 'change-impact' | 'automation';

export const QualityIntelligenceHub: React.FC<QualityIntelligenceHubProps> = ({
  suites,
  testCases,
  requirements,
  rtmLinks,
  riskFeatures,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('req-intel');

  const [reqInput, setReqInput] = useState(
    'Users should be able to quickly upload a large vendor CSV file with product prices and discounts. The system may skip invalid rows etc. and should be user-friendly.'
  );
  const [changeQuery, setChangeQuery] = useState('promo checkout payment discount');

  const reqReport = useMemo(() => analyzeRequirementIntelligence(reqInput), [reqInput]);

  const gapReport = useMemo(
    () => analyzeCoverageGaps(suites, testCases, requirements, rtmLinks, riskFeatures),
    [suites, testCases, requirements, rtmLinks, riskFeatures]
  );

  const impactReport = useMemo(
    () => analyzeChangeImpact(changeQuery, suites, testCases, requirements, riskFeatures),
    [changeQuery, suites, testCases, requirements, riskFeatures]
  );

  const automationList = useMemo(
    () => analyzeAutomationReadiness(testCases),
    [testCases]
  );

  const automationSummary = useMemo(() => {
    const high = automationList.filter((a) => a.suitability === 'High').length;
    const medium = automationList.filter((a) => a.suitability === 'Medium').length;
    const manual = automationList.filter((a) => a.suitability === 'Manual Recommended').length;
    return { high, medium, manual };
  }, [automationList]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-emerald-500" />
          Quality Intelligence &amp; Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Requirement ambiguity detection, coverage gap analysis, change impact mapping, and automation readiness.
        </p>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'req-intel', label: '1. Requirement Intelligence', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
          { id: 'coverage-gaps', label: '2. Coverage Gaps & Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
          { id: 'change-impact', label: '3. Change Impact Analyzer', icon: <GitBranch className="w-3.5 h-3.5" /> },
          { id: 'automation', label: '4. Automation Readiness', icon: <Bot className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as HubTab)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-500'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Requirement Intelligence Engine */}
      {activeTab === 'req-intel' && (
        <div className="space-y-4">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Paste User Story, Requirement, or Acceptance Criteria
              </label>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Ambiguity Risk:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {reqReport.ambiguityScore}/100
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    reqReport.readinessLabel === 'Ready for Dev/QA'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : reqReport.readinessLabel === 'Needs Clarification'
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {reqReport.readinessLabel}
                </span>
              </div>
            </div>
            <textarea
              rows={4}
              value={reqInput}
              onChange={(e) => setReqInput(e.target.value)}
              placeholder="Paste a requirement to analyze for ambiguity, conflicts, and missing validations..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          {reqReport.findings.length === 0 ? (
            <div className="p-6 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-xs text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Requirement looks clear, bounded, and testable with error handling specified.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {reqReport.findings.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      {f.category}
                    </span>
                    <PriorityBadge priority={f.severity} />
                  </div>
                  <p className="font-mono text-[11px] px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Detected: {f.excerpt}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">{f.explanation}</p>
                  <p className="text-emerald-700 dark:text-emerald-300">
                    <strong>Ask Product/BA:</strong> {f.clarifyingQuestion}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Coverage Gap Analyzer & Execution Analytics */}
      {activeTab === 'coverage-gaps' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">Total Test Cases</div>
              <div className="text-2xl font-bold font-mono">{gapReport.executionAnalytics.totalCases}</div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">RTM Coverage</div>
              <div className="text-2xl font-bold font-mono text-emerald-500">
                {gapReport.executionAnalytics.rtmCoveragePercent}%
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">Uncovered Requirements</div>
              <div className="text-2xl font-bold font-mono text-amber-500">
                {gapReport.uncoveredRequirements.length}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">Failed / Blocked Cases</div>
              <div className="text-2xl font-bold font-mono text-rose-500">
                {(gapReport.executionAnalytics.byStatus.Fail || 0) +
                  (gapReport.executionAnalytics.byStatus.Blocked || 0)}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
              <h3 className="font-semibold text-sm">Execution Status Breakdown</h3>
              {Object.entries(gapReport.executionAnalytics.byStatus).map(([status, count]) => {
                const pct =
                  gapReport.executionAnalytics.totalCases === 0
                    ? 0
                    : Math.round((count / gapReport.executionAnalytics.totalCases) * 100);
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex justify-between">
                      <span>{status}</span>
                      <span className="font-mono">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
              <h3 className="font-semibold text-sm">Detected Coverage &amp; Risk Gaps</h3>
              {gapReport.uncoveredRequirements.map((r) => (
                <div key={r.id} className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <strong>Uncovered Requirement:</strong> {r.reqId} — {r.title}
                </div>
              ))}
              {gapReport.highRiskFeaturesUnderTested.map((hr) => (
                <div key={hr.featureName} className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
                  <strong>High-Risk Gap ({hr.riskScore}/100):</strong> {hr.featureName} — {hr.reason}
                </div>
              ))}
              {gapReport.suitesMissingNegativeOrBva.map((s) => (
                <div key={s.suiteName} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <strong>Suite &quot;{s.suiteName}&quot; missing:</strong> {s.missingTypes.join(', ')}
                </div>
              ))}
              {gapReport.uncoveredRequirements.length === 0 &&
                gapReport.highRiskFeaturesUnderTested.length === 0 &&
                gapReport.suitesMissingNegativeOrBva.length === 0 && (
                  <p className="text-emerald-500">No major coverage gaps detected.</p>
                )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Change Impact Analyzer */}
      {activeTab === 'change-impact' && (
        <div className="space-y-4">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Describe the Requirement / Module Change
            </label>
            <input
              value={changeQuery}
              onChange={(e) => setChangeQuery(e.target.value)}
              placeholder="e.g. promo code tax calculation or vendor csv upload"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <div className="flex flex-wrap gap-2 text-xs">
              {requirements.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setChangeQuery(`${r.module} ${r.title}`)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                >
                  Load {r.reqId}: {r.module}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-slate-500">Impacted Suites</div>
              <div className="text-2xl font-bold font-mono">{impactReport.impactedSuites.length}</div>
              <div className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
                {impactReport.impactedSuites.map((s) => (
                  <div key={s.id}>• {s.name}</div>
                ))}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-slate-500">Regression Cases to Re-Run</div>
              <div className="text-2xl font-bold font-mono text-emerald-500">
                {impactReport.regressionCases.length}
              </div>
              <div className="mt-2 space-y-1 text-slate-600 dark:text-slate-300 max-h-28 overflow-y-auto">
                {impactReport.regressionCases.slice(0, 6).map((c) => (
                  <div key={c.id} className="truncate">
                    • {c.testCaseId}: {c.testCaseDescription}
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-slate-500">Impacted Risk Components</div>
              <div className="text-2xl font-bold font-mono text-rose-500">
                {impactReport.impactedRiskItems.length}
              </div>
              <div className="mt-2 space-y-1">
                {impactReport.impactedRiskItems.map((rf) => (
                  <div key={rf.featureName} className="flex items-center justify-between gap-2">
                    <span className="truncate">{rf.featureName}</span>
                    <PriorityBadge priority={rf.riskLevel} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-xs space-y-1.5">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-emerald-500" /> Regression Recommendations
            </div>
            {impactReport.recommendations.map((rec, i) => (
              <div key={i} className="text-slate-600 dark:text-slate-300">
                • {rec}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Automation Readiness Analyzer */}
      {activeTab === 'automation' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">High Automation ROI</div>
              <div className="text-2xl font-bold font-mono text-emerald-500">
                {automationSummary.high}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">Medium Suitability</div>
              <div className="text-2xl font-bold font-mono text-sky-500">
                {automationSummary.medium}
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
              <div className="text-xs text-slate-500">Manual Exploratory</div>
              <div className="text-2xl font-bold font-mono text-amber-500">
                {automationSummary.manual}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Test Case</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Complexity</th>
                    <th className="px-4 py-3">Recommended Strategy</th>
                    <th className="px-4 py-3">Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {automationList.slice(0, 20).map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-mono font-semibold">{item.testCaseId}</div>
                        <div className="text-slate-600 dark:text-slate-300 truncate">
                          {item.title}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-500">
                        {item.readinessScore}%
                      </td>
                      <td className="px-4 py-3">{item.complexity}</td>
                      <td className="px-4 py-3 font-medium text-sky-600 dark:text-sky-400">
                        {item.recommendedTool}
                      </td>
                      <td className="px-4 py-3 text-slate-500 max-w-sm">{item.rationale}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

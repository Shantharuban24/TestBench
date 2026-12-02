import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Bug,
  Webhook,
  Compass,
  ShieldAlert,
  GitMerge,
  Sun,
  Moon,
  Info,
  RotateCcw,
  ShieldCheck,
  Menu,
  X,
  Download,
  Upload,
  BrainCircuit,
} from 'lucide-react';
import {
  BugReportInput,
  GeneratedTestCase,
  ModuleId,
  RequirementItem,
  RiskFeatureInput,
  TestSuite,
  TraceabilityLink,
  WorkspaceBundle,
} from './types/qa';
import {
  INITIAL_RISK_FEATURES,
  INITIAL_RTM_LINKS,
  INITIAL_RTM_REQUIREMENTS,
  INITIAL_TEST_SUITES,
  TEST_CASE_PRESETS,
} from './data/presets';
import { generateSmartTestCases } from './engines/testCaseEngine';
import { downloadFile } from './utils/export';
import { validateWorkspaceJson } from './utils/workspaceValidation';
import { SmartTestCaseGenerator } from './components/SmartTestCaseGenerator';
import { BugReportStudio } from './components/BugReportStudio';
import { ApiTestDesigner } from './components/ApiTestDesigner';
import { EdgeCaseExplorer } from './components/EdgeCaseExplorer';
import { RiskBasedEngine } from './components/RiskBasedEngine';
import { RequirementTraceabilityMatrix } from './components/RequirementTraceabilityMatrix';
import { QualityIntelligenceHub } from './components/QualityIntelligenceHub';
import { AboutModal } from './components/AboutModal';

const NAV_ITEMS: { id: ModuleId; label: string; icon: React.ReactNode }[] = [
  {
    id: 'test-cases',
    label: 'Test Case Workbench',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'bug-report',
    label: 'Bug Report Studio',
    icon: <Bug className="w-4 h-4" />,
  },
  {
    id: 'api-designer',
    label: 'API Test Designer',
    icon: <Webhook className="w-4 h-4" />,
  },
  {
    id: 'edge-cases',
    label: 'Edge Case Explorer',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'risk-engine',
    label: 'Risk-Based Engine',
    icon: <ShieldAlert className="w-4 h-4" />,
  },
  {
    id: 'rtm',
    label: 'Traceability Matrix',
    icon: <GitMerge className="w-4 h-4" />,
  },
  {
    id: 'intelligence',
    label: 'Quality Intelligence',
    icon: <BrainCircuit className="w-4 h-4" />,
  },
];

function createSeedTestCases(): GeneratedTestCase[] {
  const checkoutCases = generateSmartTestCases(TEST_CASE_PRESETS[0].data, {
    suiteId: 'suite-checkout',
    defaultAssignee: 'QA Team',
  });
  const vendorCases = generateSmartTestCases(TEST_CASE_PRESETS[1].data, {
    suiteId: 'suite-vendor',
    defaultAssignee: 'QA Team',
  });
  return [...checkoutCases, ...vendorCases];
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('test-cases');
  const [darkMode, setDarkMode] = useState<boolean>(() => loadJson('qaforge_dark', true));
  const [aboutOpen, setAboutOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [bugDraft, setBugDraft] = useState<BugReportInput | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [suites, setSuites] = useState<TestSuite[]>(() =>
    loadJson('qaforge_suites_v2', INITIAL_TEST_SUITES)
  );
  const [testCases, setTestCases] = useState<GeneratedTestCase[]>(() => {
    const saved = loadJson<GeneratedTestCase[] | null>('qaforge_test_cases_v2', null);
    if (saved && saved.length > 0) return saved;
    return createSeedTestCases();
  });
  const [riskFeatures, setRiskFeatures] = useState<RiskFeatureInput[]>(() =>
    loadJson('qaforge_risk_features', INITIAL_RISK_FEATURES)
  );
  const [requirements, setRequirements] = useState<RequirementItem[]>(() =>
    loadJson('qaforge_rtm_reqs', INITIAL_RTM_REQUIREMENTS)
  );
  const [rtmLinks, setRtmLinks] = useState<TraceabilityLink[]>(() =>
    loadJson('qaforge_rtm_links', INITIAL_RTM_LINKS)
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('qaforge_dark', JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('qaforge_suites_v2', JSON.stringify(suites));
  }, [suites]);

  useEffect(() => {
    localStorage.setItem('qaforge_test_cases_v2', JSON.stringify(testCases));
  }, [testCases]);

  useEffect(() => {
    localStorage.setItem('qaforge_risk_features', JSON.stringify(riskFeatures));
  }, [riskFeatures]);

  useEffect(() => {
    localStorage.setItem('qaforge_rtm_reqs', JSON.stringify(requirements));
  }, [requirements]);

  useEffect(() => {
    localStorage.setItem('qaforge_rtm_links', JSON.stringify(rtmLinks));
  }, [rtmLinks]);

  const handleSendToRtm = (tc: GeneratedTestCase) => {
    const targetReqId = requirements[0]?.reqId || 'REQ-101';
    setRtmLinks((prev) => {
      if (prev.some((l) => l.sourceTestId === tc.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          id: `link-${Date.now()}-${tc.testCaseId}-${Math.random().toString(36).slice(2, 6)}`,
          reqId: targetReqId,
          sourceTestId: tc.id,
          testCaseId: tc.testCaseId,
          testCaseTitle: tc.testCaseDescription,
          testType: tc.testType,
          status: 'Not Run',
          defectId: '',
        },
      ];
    });
  };

  const handleUnlinkFromRtm = (sourceIdOrTcId: string) => {
    setRtmLinks((prev) =>
      prev.filter((l) => l.sourceTestId !== sourceIdOrTcId && l.testCaseId !== sourceIdOrTcId)
    );
  };

  const handleLogBugFromTestCase = (tc: GeneratedTestCase, suiteName: string) => {
    setBugDraft({
      title: `[${tc.testCaseId}] ${tc.testCaseDescription}`,
      module: suiteName,
      environment: 'QA / Staging',
      buildVersion: 'Current Build',
      severity: tc.priority === 'Critical' ? 'Critical' : tc.priority === 'High' ? 'Major' : 'Minor',
      priority:
        tc.priority === 'Critical'
          ? 'P0 - Immediate'
          : tc.priority === 'High'
            ? 'P1 - High'
            : 'P2 - Medium',
      preconditions: tc.preconditions,
      stepsToReproduce: tc.testSteps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
      testData: tc.testData,
      expectedResult: tc.expectedResult,
      actualResult: tc.actualResult?.trim() || 'Test case failed during execution.',
      reproducibility: 'Always',
      attachments: tc.defectId ? `Ref: ${tc.defectId}` : '',
    });
    setActiveModule('bug-report');
  };

  const handleResetWorkspace = () => {
    setSuites(INITIAL_TEST_SUITES);
    setTestCases(createSeedTestCases());
    setRiskFeatures(INITIAL_RISK_FEATURES);
    setRequirements(INITIAL_RTM_REQUIREMENTS);
    setRtmLinks(INITIAL_RTM_LINKS);
  };

  const handleExportWorkspace = () => {
    const bundle: WorkspaceBundle = {
      version: 1,
      exportedAt: new Date().toISOString(),
      suites,
      testCases,
      riskFeatures,
      requirements,
      rtmLinks,
    };
    downloadFile(
      `testbench-workspace-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  };

  const handleImportWorkspace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateWorkspaceJson(String(reader.result ?? ''), file.size);
      if (!result.valid || !result.bundle) {
        setImportMessage(result.error || 'Invalid workspace JSON');
        setTimeout(() => setImportMessage(null), 3500);
        return;
      }
      const parsed = result.bundle;
      if (Array.isArray(parsed.suites)) setSuites(parsed.suites);
      if (Array.isArray(parsed.testCases)) setTestCases(parsed.testCases);
      if (Array.isArray(parsed.riskFeatures)) setRiskFeatures(parsed.riskFeatures);
      if (Array.isArray(parsed.requirements)) setRequirements(parsed.requirements);
      if (Array.isArray(parsed.rtmLinks)) setRtmLinks(parsed.rtmLinks);
      setImportMessage('Workspace imported');
      setTimeout(() => setImportMessage(null), 2500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
          <span className="font-bold tracking-tight">TestBench</span>
        </div>
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"
          aria-label="Toggle menu"
        >
          {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } lg:flex lg:flex-col lg:w-68 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto border-r border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm justify-between`}
      >
        <div className="p-5 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <div className="font-bold text-base tracking-tight text-slate-900 dark:text-slate-100">
                  TestBench
                </div>
                <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  QA Engineering Workbench
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              Think Beyond Happy Paths. Engineer Better Quality.
            </p>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveModule(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'test-cases' && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    >
                      {testCases.length}
                    </span>
                  )}
                  {item.id === 'rtm' && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    >
                      {requirements.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500"
          >
            <Info className="w-3.5 h-3.5 text-emerald-500" />
            <span>About &amp; QA Philosophy</span>
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetWorkspace}
              title="Reset sample workspace"
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Team Collaboration Utility Bar */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-xs">
          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 font-mono">
            <span>
              Suites: <strong className="text-slate-900 dark:text-slate-100">{suites.length}</strong>
            </span>
            <span>·</span>
            <span>
              Cases: <strong className="text-slate-900 dark:text-slate-100">{testCases.length}</strong>
            </span>
            <span>·</span>
            <span>
              Reqs: <strong className="text-slate-900 dark:text-slate-100">{requirements.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {importMessage && (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                {importMessage}
              </span>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportWorkspace}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-600 dark:text-slate-300"
              title="Import shared workspace JSON from a colleague"
            >
              <Upload className="w-3.5 h-3.5" /> Import JSON
            </button>
            <button
              type="button"
              onClick={handleExportWorkspace}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-600 dark:text-slate-300"
              title="Export workspace JSON to share with colleagues"
            >
              <Download className="w-3.5 h-3.5" /> Share Workspace
            </button>
          </div>
        </div>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {activeModule === 'test-cases' && (
            <SmartTestCaseGenerator
              suites={suites}
              setSuites={setSuites}
              testCases={testCases}
              setTestCases={setTestCases}
              linkedTestCaseIds={
                new Set(rtmLinks.map((l) => l.sourceTestId || l.testCaseId))
              }
              onSendToRtm={handleSendToRtm}
              onUnlinkFromRtm={handleUnlinkFromRtm}
              onLogBug={handleLogBugFromTestCase}
            />
          )}
          {activeModule === 'bug-report' && <BugReportStudio draftReport={bugDraft} />}
          {activeModule === 'api-designer' && <ApiTestDesigner />}
          {activeModule === 'edge-cases' && <EdgeCaseExplorer />}
          {activeModule === 'risk-engine' && (
            <RiskBasedEngine features={riskFeatures} setFeatures={setRiskFeatures} />
          )}
          {activeModule === 'rtm' && (
            <RequirementTraceabilityMatrix
              requirements={requirements}
              setRequirements={setRequirements}
              links={rtmLinks}
              setLinks={setRtmLinks}
            />
          )}
          {activeModule === 'intelligence' && (
            <QualityIntelligenceHub
              suites={suites}
              testCases={testCases}
              requirements={requirements}
              rtmLinks={rtmLinks}
              riskFeatures={riskFeatures}
            />
          )}
        </main>
      </div>

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}

export default App;

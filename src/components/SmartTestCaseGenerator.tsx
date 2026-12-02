import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Download,
  Copy,
  Check,
  Trash2,
  Edit3,
  Plus,
  Search,
  Link2,
  Unlink,
  X,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  CopyPlus,
  SlidersHorizontal,
  ArrowUpDown,
  Layers,
  FileSpreadsheet,
  FileText,
  Bug,
  PlayCircle,
  PenTool,
} from 'lucide-react';
import {
  GeneratedTestCase,
  Priority,
  TestCaseInput,
  TestCaseStatus,
  TestCaseType,
  TestSuite,
} from '../types/qa';
import { generateSmartTestCases } from '../engines/testCaseEngine';
import { TEST_CASE_PRESETS } from '../data/presets';
import {
  copyToClipboard,
  downloadFile,
  exportToPdf,
  exportToXlsx,
  slugify,
  toCsv,
} from '../utils/export';

const ALL_TEST_TYPES: TestCaseType[] = [
  'Positive',
  'Negative',
  'Boundary Value',
  'Edge Case',
  'Validation',
  'Permission & Role-Based',
  'Integration',
  'Regression',
  'State Transition',
  'Data Consistency',
  'Concurrency',
];

const ALL_STATUSES: TestCaseStatus[] = ['Draft', 'Ready', 'Pass', 'Fail', 'Blocked'];
const ALL_PRIORITIES: Priority[] = ['Critical', 'High', 'Medium', 'Low'];

const PRIORITY_RANK: Record<Priority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const STATUS_SELECT_STYLE: Record<TestCaseStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  Ready: 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800',
  Pass: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
  Fail: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800',
  Blocked: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
};

const PRIORITY_SELECT_STYLE: Record<Priority, string> = {
  Critical: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800',
  High: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
  Medium: 'bg-sky-50 text-sky-700 border-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800',
  Low: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
};

interface SmartTestCaseGeneratorProps {
  suites: TestSuite[];
  setSuites: React.Dispatch<React.SetStateAction<TestSuite[]>>;
  testCases: GeneratedTestCase[];
  setTestCases: React.Dispatch<React.SetStateAction<GeneratedTestCase[]>>;
  linkedTestCaseIds: Set<string>;
  onSendToRtm: (tc: GeneratedTestCase) => void;
  onUnlinkFromRtm: (testCaseId: string) => void;
  onLogBug?: (tc: GeneratedTestCase, suiteName: string) => void;
}

export const SmartTestCaseGenerator: React.FC<SmartTestCaseGeneratorProps> = ({
  suites,
  setSuites,
  testCases,
  setTestCases,
  linkedTestCaseIds,
  onSendToRtm,
  onUnlinkFromRtm,
  onLogBug,
}) => {
  const [workbenchMode, setWorkbenchMode] = useState<'design' | 'execution'>('design');
  const [input, setInput] = useState<TestCaseInput>(TEST_CASE_PRESETS[0].data);
  const [briefOpen, setBriefOpen] = useState(false);
  const [activeSuiteId, setActiveSuiteId] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'id' | 'priority' | 'status' | 'type'>('id');

  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingCase, setEditingCase] = useState<GeneratedTestCase | null>(null);
  const [newSuiteModal, setNewSuiteModal] = useState(false);
  const [newSuiteName, setNewSuiteName] = useState('');
  const [newSuiteModule, setNewSuiteModule] = useState('');

  const suiteMap = useMemo(() => {
    const map: Record<string, TestSuite> = {};
    suites.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [suites]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = testCases.filter((tc) => {
      if (activeSuiteId !== 'ALL' && tc.suiteId !== activeSuiteId) return false;
      if (filterType !== 'ALL' && tc.testType !== filterType) return false;
      if (filterPriority !== 'ALL' && tc.priority !== filterPriority) return false;
      if (filterStatus !== 'ALL' && tc.status !== filterStatus) return false;
      if (!q) return true;
      return (
        tc.testCaseId.toLowerCase().includes(q) ||
        tc.scenarioId.toLowerCase().includes(q) ||
        tc.testCaseDescription.toLowerCase().includes(q) ||
        tc.scenarioDescription.toLowerCase().includes(q) ||
        tc.testData.toLowerCase().includes(q) ||
        tc.assignee.toLowerCase().includes(q) ||
        tc.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      if (sortBy === 'type') return a.testType.localeCompare(b.testType);
      return a.testCaseId.localeCompare(b.testCaseId);
    });
  }, [testCases, activeSuiteId, filterType, filterPriority, filterStatus, searchQuery, sortBy]);

  const selectedVisibleIds = useMemo(
    () => filteredCases.filter((c) => selectedIds[c.id]).map((c) => c.id),
    [filteredCases, selectedIds]
  );

  const allVisibleSelected =
    filteredCases.length > 0 && selectedVisibleIds.length === filteredCases.length;

  const statusSummary = useMemo(() => {
    const scope =
      activeSuiteId === 'ALL'
        ? testCases
        : testCases.filter((c) => c.suiteId === activeSuiteId);
    const pass = scope.filter((c) => c.status === 'Pass').length;
    const fail = scope.filter((c) => c.status === 'Fail').length;
    const blocked = scope.filter((c) => c.status === 'Blocked').length;
    const executed = pass + fail + blocked;
    return {
      total: scope.length,
      ready: scope.filter((c) => c.status === 'Ready').length,
      pass,
      fail,
      blocked,
      remaining: scope.length - executed,
      passRate: executed === 0 ? 0 : Math.round((pass / executed) * 100),
    };
  }, [testCases, activeSuiteId]);

  const handleGenerate = (mode: 'new-suite' | 'append') => {
    let targetSuiteId =
      activeSuiteId !== 'ALL' ? activeSuiteId : suites[0]?.id || 'suite-default';

    if (mode === 'new-suite' || suites.length === 0) {
      const createdId = `suite-${Date.now()}`;
      const newSuite: TestSuite = {
        id: createdId,
        name: input.featureName.trim() || 'New Test Suite',
        module: 'Feature Suite',
        createdAt: new Date().toISOString(),
      };
      setSuites((prev) => [...prev, newSuite]);
      targetSuiteId = createdId;
      setActiveSuiteId(createdId);
    }

    const existingInSuite = testCases.filter((c) => c.suiteId === targetSuiteId);
    const startIndex = mode === 'append' ? existingInSuite.length + 1 : 1;
    const startScenarioIndex = mode === 'append' ? existingInSuite.length + 1 : 1;

    const generated = generateSmartTestCases(input, {
      suiteId: targetSuiteId,
      startIndex,
      startScenarioIndex,
    });

    setTestCases((prev) => [...prev, ...generated]);
    setBriefOpen(false);
  };

  const handleCreateSuite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSuiteName.trim()) return;
    const id = `suite-${Date.now()}`;
    setSuites((prev) => [
      ...prev,
      {
        id,
        name: newSuiteName.trim(),
        module: newSuiteModule.trim() || 'General',
        createdAt: new Date().toISOString(),
      },
    ]);
    setActiveSuiteId(id);
    setNewSuiteName('');
    setNewSuiteModule('');
    setNewSuiteModal(false);
  };

  const handleDeleteSuite = (suiteId: string) => {
    setSuites((prev) => prev.filter((s) => s.id !== suiteId));
    setTestCases((prev) => prev.filter((c) => c.suiteId !== suiteId));
    if (activeSuiteId === suiteId) setActiveSuiteId('ALL');
  };

  const updateCaseField = (id: string, patch: Partial<GeneratedTestCase>) => {
    setTestCases((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next: GeneratedTestCase = { ...c, ...patch };
        if (patch.status) {
          if (['Pass', 'Fail', 'Blocked'].includes(patch.status)) {
            next.executedAt = new Date().toISOString();
          } else {
            next.executedAt = undefined;
          }
        }
        return next;
      })
    );
  };

  const handleDuplicate = (tc: GeneratedTestCase) => {
    const suiteCount = testCases.filter((c) => c.suiteId === tc.suiteId).length + 1;
    const copy: GeneratedTestCase = {
      ...tc,
      id: `${tc.suiteId}-dup-${Date.now()}`,
      testCaseId: `TC-${String(suiteCount).padStart(3, '0')}`,
      testCaseDescription: `${tc.testCaseDescription} (Copy)`,
      status: 'Draft',
    };
    setTestCases((prev) => [copy, ...prev]);
  };

  const handleAddManualCase = () => {
    const targetSuiteId =
      activeSuiteId !== 'ALL' ? activeSuiteId : suites[0]?.id || 'suite-default';
    const nextNum = testCases.filter((c) => c.suiteId === targetSuiteId).length + 1;
    const newCase: GeneratedTestCase = {
      id: `manual-${Date.now()}`,
      suiteId: targetSuiteId,
      scenarioId: `SCN-${String(nextNum).padStart(3, '0')}`,
      scenarioDescription: `Custom scenario for ${suiteMap[targetSuiteId]?.name || 'feature'}`,
      testCaseId: `TC-${String(nextNum).padStart(3, '0')}`,
      testCaseDescription: 'New manual test case',
      objective: 'Verify specific business behavior',
      preconditions: input.preconditions || 'User is authenticated.',
      testSteps: ['Navigate to module', 'Enter valid input and submit', 'Verify result'],
      testData: 'Valid dataset',
      expectedResult: 'Expected outcome achieved',
      priority: 'Medium',
      testType: 'Positive',
      status: 'Draft',
      tags: ['manual'],
      assignee: 'Unassigned',
    };
    setTestCases((prev) => [newCase, ...prev]);
    setEditingCase(newCase);
  };

  const handleBulkStatus = (status: TestCaseStatus) => {
    const idSet = new Set(selectedVisibleIds);
    setTestCases((prev) => prev.map((c) => (idSet.has(c.id) ? { ...c, status } : c)));
  };

  const handleBulkPriority = (priority: Priority) => {
    const idSet = new Set(selectedVisibleIds);
    setTestCases((prev) => prev.map((c) => (idSet.has(c.id) ? { ...c, priority } : c)));
  };

  const handleBulkDelete = () => {
    const idSet = new Set(selectedVisibleIds);
    setTestCases((prev) => prev.filter((c) => !idSet.has(c.id)));
    setSelectedIds({});
  };

  const handleBulkRtm = () => {
    const idSet = new Set(selectedVisibleIds);
    filteredCases
      .filter((c) => idSet.has(c.id))
      .forEach((c) => {
        onSendToRtm(c);
      });
  };

  const handleBulkUnlinkRtm = () => {
    const idSet = new Set(selectedVisibleIds);
    filteredCases
      .filter((c) => idSet.has(c.id))
      .forEach((c) => {
        onUnlinkFromRtm(c.id);
      });
  };

  const handleCopyOne = async (tc: GeneratedTestCase) => {
    const text = [
      `${tc.testCaseId} (${tc.scenarioId}) — [${tc.testType} | ${tc.priority} | ${tc.status}]`,
      `Suite: ${suiteMap[tc.suiteId]?.name || tc.suiteId}`,
      `Scenario: ${tc.scenarioDescription}`,
      `Description: ${tc.testCaseDescription}`,
      `Objective: ${tc.objective}`,
      `Preconditions: ${tc.preconditions}`,
      `Steps:\n${tc.testSteps.map((s, i) => `  ${i + 1}. ${s}`).join('\n')}`,
      `Test Data: ${tc.testData}`,
      `Expected Result: ${tc.expectedResult}`,
    ].join('\n');
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(tc.id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const buildExportTable = () => {
    const isExec = workbenchMode === 'execution';
    const headers = [
      'Suite',
      'Scenario ID',
      'Scenario Description',
      'Test Case ID',
      'Test Case Description',
      'Objective',
      'Preconditions',
      'Test Steps',
      'Test Data',
      'Expected Result',
      ...(isExec ? ['Actual Result', 'Execution Status', 'Defect ID', 'Executed At'] : []),
      ...(!isExec ? [] : []),
      'Priority',
      'Test Type',
      'Assignee',
      'Tags',
    ];
    const rows = filteredCases.map((tc) => [
      suiteMap[tc.suiteId]?.name || tc.suiteId,
      tc.scenarioId,
      tc.scenarioDescription,
      tc.testCaseId,
      tc.testCaseDescription,
      tc.objective,
      tc.preconditions,
      tc.testSteps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
      tc.testData,
      tc.expectedResult,
      ...(isExec
        ? [tc.actualResult || '', tc.status, tc.defectId || '', tc.executedAt || '']
        : []),
      tc.priority,
      tc.testType,
      tc.assignee,
      tc.tags.join(', '),
    ]);
    const fileLabel =
      activeSuiteId === 'ALL'
        ? 'all-suites'
        : suiteMap[activeSuiteId]?.name || 'test-suite';
    return {
      headers,
      rows,
      fileLabel: isExec ? `${fileLabel}-execution-report` : `${fileLabel}-test-cases`,
    };
  };

  const handleExportCsv = () => {
    const { headers, rows, fileLabel } = buildExportTable();
    downloadFile(`${slugify(fileLabel)}.csv`, toCsv(headers, rows), 'text/csv');
  };

  const handleExportXlsx = () => {
    const { headers, rows, fileLabel } = buildExportTable();
    void exportToXlsx(
      `${slugify(fileLabel)}.xlsx`,
      workbenchMode === 'execution' ? 'Execution Report' : 'Test Cases',
      headers,
      rows
    );
  };

  const handleExportPdf = () => {
    const { fileLabel } = buildExportTable();
    const isExec = workbenchMode === 'execution';
    const pdfHeaders = isExec
      ? ['ID', 'Test Case', 'Priority', 'Expected Result', 'Actual Result', 'Status', 'Defect']
      : ['ID', 'Test Case', 'Type', 'Priority', 'Steps', 'Expected Result'];
    const pdfRows = filteredCases.map((tc) =>
      isExec
        ? [
            tc.testCaseId,
            tc.testCaseDescription,
            tc.priority,
            tc.expectedResult,
            tc.actualResult || '-',
            tc.status,
            tc.defectId || '-',
          ]
        : [
            tc.testCaseId,
            tc.testCaseDescription,
            tc.testType,
            tc.priority,
            tc.testSteps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
            tc.expectedResult,
          ]
    );
    const baseTitle =
      activeSuiteId === 'ALL'
        ? 'TestBench — All Test Suites'
        : `TestBench — ${suiteMap[activeSuiteId]?.name || 'Test Suite'}`;
    const title = isExec ? `${baseTitle} (Execution Report)` : baseTitle;
    void exportToPdf(`${slugify(fileLabel)}.pdf`, title, pdfHeaders, pdfRows);
  };

  const clearFilters = () => {
    setFilterType('ALL');
    setFilterPriority('ALL');
    setFilterStatus('ALL');
    setSearchQuery('');
  };

  const hasActiveFilters =
    filterType !== 'ALL' || filterPriority !== 'ALL' || filterStatus !== 'ALL' || searchQuery !== '';

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Test Case Workbench &amp; Generator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Organize multi-suite test plans, generate 11-dimension coverage, and update execution status inline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Design Mode / Execution Mode Toggle */}
          <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setWorkbenchMode('design')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition ${
                workbenchMode === 'design'
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" /> Design Mode
            </button>
            <button
              type="button"
              onClick={() => setWorkbenchMode('execution')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition ${
                workbenchMode === 'execution'
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5" /> Execution Mode
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBriefOpen(!briefOpen)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition ${
              briefOpen
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-600/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {briefOpen ? 'Hide Generator Brief' : 'Generate New Cases'}
          </button>
          <button
            type="button"
            onClick={handleAddManualCase}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500"
          >
            <Plus className="w-3.5 h-3.5" /> Add Case
          </button>
          <button
            type="button"
            disabled={filteredCases.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 disabled:opacity-40"
            title="Export filtered test cases to CSV"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            disabled={filteredCases.length === 0}
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 disabled:opacity-40"
            title="Export filtered test cases to Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> .xlsx
          </button>
          <button
            type="button"
            disabled={filteredCases.length === 0}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 disabled:opacity-40"
            title="Export filtered test cases to PDF (.pdf)"
          >
            <FileText className="w-3.5 h-3.5 text-rose-500" /> .pdf
          </button>
        </div>
      </div>

      {/* Suite Switcher Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
            <Layers className="w-3.5 h-3.5" /> Suites:
          </span>
          <button
            type="button"
            onClick={() => setActiveSuiteId('ALL')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition ${
              activeSuiteId === 'ALL'
                ? 'bg-slate-900 text-white dark:bg-emerald-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Suites ({testCases.length})
          </button>
          {suites.map((suite) => {
            const count = testCases.filter((c) => c.suiteId === suite.id).length;
            const active = activeSuiteId === suite.id;
            return (
              <div key={suite.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveSuiteId(suite.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-l-lg transition ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-emerald-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  } ${suites.length > 1 ? '' : 'rounded-r-lg'}`}
                >
                  {suite.name} ({count})
                </button>
                {suites.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSuite(suite.id)}
                    title={`Delete suite "${suite.name}"`}
                    className={`px-1.5 py-1 text-xs rounded-r-lg border-l border-white/15 transition ${
                      active
                        ? 'bg-slate-900 text-slate-300 hover:text-rose-400 dark:bg-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-500'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setNewSuiteModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 hover:text-emerald-500 hover:border-emerald-500"
          >
            <FolderPlus className="w-3.5 h-3.5" /> New Suite
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-slate-500">
            Total: <strong className="text-slate-900 dark:text-slate-100">{statusSummary.total}</strong>
          </span>
          <span className="text-sky-600 dark:text-sky-400">
            Ready: <strong>{statusSummary.ready}</strong>
          </span>
          <span className="text-emerald-600 dark:text-emerald-400">
            Pass: <strong>{statusSummary.pass}</strong>
          </span>
          <span className="text-rose-600 dark:text-rose-400">
            Fail: <strong>{statusSummary.fail}</strong>
          </span>
        </div>
      </div>

      {/* Execution Mode Summary Strip */}
      {workbenchMode === 'execution' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
            <div className="text-[11px] text-slate-500">Pass Rate</div>
            <div className="text-lg font-bold font-mono text-emerald-500">
              {statusSummary.passRate}%
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
            <div className="text-[11px] text-slate-500">Passed</div>
            <div className="text-lg font-bold font-mono text-emerald-500">
              {statusSummary.pass}
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
            <div className="text-[11px] text-slate-500">Failed</div>
            <div className="text-lg font-bold font-mono text-rose-500">
              {statusSummary.fail}
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
            <div className="text-[11px] text-slate-500">Blocked</div>
            <div className="text-lg font-bold font-mono text-amber-500">
              {statusSummary.blocked}
            </div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
            <div className="text-[11px] text-slate-500">Remaining</div>
            <div className="text-lg font-bold font-mono text-slate-400">
              {statusSummary.remaining}
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Generator Brief */}
      {briefOpen && (
        <div className="p-5 rounded-xl border border-emerald-500/30 bg-white dark:bg-slate-900/90 shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Feature Design Brief
              </h2>
              <p className="text-xs text-slate-500">
                Local rule-based generator (11 test categories + boundary value analysis)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {TEST_CASE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setInput(preset.data)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                >
                  Preset: {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Feature Name *
              </label>
              <input
                value={input.featureName}
                onChange={(e) => setInput({ ...input, featureName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                User Roles (comma-separated)
              </label>
              <input
                value={input.userRoles}
                onChange={(e) => setInput({ ...input, userRoles: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Feature Description
              </label>
              <textarea
                rows={2}
                value={input.featureDescription}
                onChange={(e) => setInput({ ...input, featureDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Preconditions
              </label>
              <textarea
                rows={2}
                value={input.preconditions}
                onChange={(e) => setInput({ ...input, preconditions: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Input Fields (comma-separated)
              </label>
              <input
                value={input.inputFields}
                onChange={(e) => setInput({ ...input, inputFields: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Business Requirements (one per line)
              </label>
              <textarea
                rows={3}
                value={input.businessRequirements}
                onChange={(e) => setInput({ ...input, businessRequirements: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Business Rules &amp; Constraints (one per line)
              </label>
              <textarea
                rows={3}
                value={input.businessRules}
                onChange={(e) => setInput({ ...input, businessRules: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBriefOpen(false)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleGenerate('append')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
            >
              <Plus className="w-3.5 h-3.5" /> Append to Active Suite
            </button>
            <button
              type="button"
              onClick={() => handleGenerate('new-suite')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              <Sparkles className="w-3.5 h-3.5" /> Generate as New Suite
            </button>
          </div>
        </div>
      )}

      {/* Multi-Dimensional Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, description, tag, assignee..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div className="inline-flex items-center gap-1 text-xs text-slate-400">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="ALL">All Types</option>
            {ALL_TEST_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="ALL">All Priorities</option>
            {ALL_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="ALL">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-2 py-1 text-xs text-rose-500 hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="id">Sort: Test Case ID</option>
            <option value="priority">Sort: Priority</option>
            <option value="status">Sort: Status</option>
            <option value="type">Sort: Test Type</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedVisibleIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
              {selectedVisibleIds.length} test case(s) selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds({})}
              className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-500"
            >
              Unselect All
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleBulkStatus(e.target.value as TestCaseStatus);
                e.target.value = '';
              }}
              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="" disabled>
                Set Status...
              </option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleBulkPriority(e.target.value as Priority);
                e.target.value = '';
              }}
              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="" disabled>
                Set Priority...
              </option>
              {ALL_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleBulkRtm}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 text-white hover:bg-slate-700"
            >
              <Link2 className="w-3 h-3" /> Link to RTM
            </button>
            <button
              type="button"
              onClick={handleBulkUnlinkRtm}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-rose-500 hover:text-rose-500"
            >
              <Unlink className="w-3 h-3" /> Unlink RTM
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 text-white hover:bg-rose-500"
            >
              <Trash2 className="w-3 h-3" /> Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* High-Density Table with Inline Row Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
        {filteredCases.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No test cases match the current filters. Try clearing filters or generating a new suite.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-3 w-8">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={(e) => {
                        const next: Record<string, boolean> = { ...selectedIds };
                        filteredCases.forEach((c) => {
                          next[c.id] = e.target.checked;
                        });
                        setSelectedIds(next);
                      }}
                      aria-label="Select all visible test cases"
                    />
                  </th>
                  <th className="px-3 py-3 w-8"></th>
                  <th className="px-3 py-3">ID &amp; Suite</th>
                  <th className="px-3 py-3">Test Case &amp; Scenario</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Priority</th>
                  {workbenchMode === 'execution' && (
                    <>
                      <th className="px-3 py-3">Actual Result &amp; Defect</th>
                      <th className="px-3 py-3">Status</th>
                    </>
                  )}
                  <th className="px-3 py-3 text-right">Row Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredCases.map((tc) => {
                  const expanded = Boolean(expandedIds[tc.id]);
                  const checked = Boolean(selectedIds[tc.id]);
                  return (
                    <React.Fragment key={tc.id}>
                      <tr
                        className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                          checked ? 'bg-emerald-500/5' : ''
                        }`}
                      >
                        <td className="px-3 py-3 align-top">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedIds((prev) => ({
                                ...prev,
                                [tc.id]: e.target.checked,
                              }))
                            }
                            aria-label={`Select ${tc.testCaseId}`}
                          />
                        </td>
                        <td className="px-1 py-3 align-top">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedIds((prev) => ({ ...prev, [tc.id]: !prev[tc.id] }))
                            }
                            className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                            title="Expand details"
                          >
                            {expanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-3 align-top whitespace-nowrap">
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {tc.testCaseId}{' '}
                            <span className="text-slate-400 font-normal">· {tc.scenarioId}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                            {suiteMap[tc.suiteId]?.name || 'Default Suite'}
                          </div>
                        </td>
                        <td
                          className="px-3 py-3 align-top max-w-md cursor-pointer"
                          onClick={() =>
                            setExpandedIds((prev) => ({ ...prev, [tc.id]: !prev[tc.id] }))
                          }
                        >
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {tc.testCaseDescription}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {tc.scenarioDescription}
                          </div>
                          {tc.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {tc.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 align-top whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                            {tc.testType}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-top whitespace-nowrap">
                          <select
                            value={tc.priority}
                            onChange={(e) =>
                              updateCaseField(tc.id, { priority: e.target.value as Priority })
                            }
                            className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${PRIORITY_SELECT_STYLE[tc.priority]}`}
                          >
                            {ALL_PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        {workbenchMode === 'execution' && (
                          <>
                            <td className="px-3 py-3 align-top min-w-[220px] space-y-1.5">
                              <input
                                value={tc.actualResult || ''}
                                onChange={(e) =>
                                  updateCaseField(tc.id, { actualResult: e.target.value })
                                }
                                placeholder="Enter actual result..."
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px]"
                              />
                              <div className="flex items-center gap-1.5">
                                <input
                                  value={tc.defectId || ''}
                                  onChange={(e) =>
                                    updateCaseField(tc.id, { defectId: e.target.value })
                                  }
                                  placeholder="Defect ID (opt)"
                                  className="w-24 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[10px]"
                                />
                                {tc.status === 'Fail' && onLogBug && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onLogBug(tc, suiteMap[tc.suiteId]?.name || 'General')
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white hover:bg-rose-500 text-[10px] font-semibold"
                                    title="Open Bug Report Studio pre-filled with this failed case"
                                  >
                                    <Bug className="w-3 h-3" /> Log Bug
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 align-top whitespace-nowrap">
                              <select
                                value={tc.status}
                                onChange={(e) =>
                                  updateCaseField(tc.id, {
                                    status: e.target.value as TestCaseStatus,
                                  })
                                }
                                className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer ${STATUS_SELECT_STYLE[tc.status]}`}
                              >
                                {ALL_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </>
                        )}
                        <td className="px-3 py-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-0.5">
                            {linkedTestCaseIds.has(tc.id) ? (
                              <button
                                type="button"
                                onClick={() => onUnlinkFromRtm(tc.id)}
                                title="Unlink from RTM"
                                className="p-1.5 rounded text-emerald-500 hover:text-rose-500 hover:bg-rose-500/10"
                              >
                                <Unlink className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSendToRtm(tc)}
                                title="Link to RTM"
                                className="p-1.5 rounded text-slate-400 hover:text-emerald-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDuplicate(tc)}
                              title="Duplicate test case"
                              className="p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <CopyPlus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyOne(tc)}
                              title="Copy formatted test case"
                              className="p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {copiedId === tc.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCase(tc)}
                              title="Edit full details"
                              className="p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setTestCases((prev) => prev.filter((c) => c.id !== tc.id))
                              }
                              title="Delete test case"
                              className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {expanded && (
                        <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                          <td colSpan={workbenchMode === 'execution' ? 9 : 7} className="px-6 py-4">
                            <div className="grid md:grid-cols-2 gap-4 text-xs">
                              <div className="space-y-2">
                                <p>
                                  <strong className="text-slate-700 dark:text-slate-200">
                                    Objective:
                                  </strong>{' '}
                                  <span className="text-slate-600 dark:text-slate-300">
                                    {tc.objective}
                                  </span>
                                </p>
                                <p>
                                  <strong className="text-slate-700 dark:text-slate-200">
                                    Preconditions:
                                  </strong>{' '}
                                  <span className="text-slate-600 dark:text-slate-300">
                                    {tc.preconditions}
                                  </span>
                                </p>
                                <p>
                                  <strong className="text-slate-700 dark:text-slate-200">
                                    Test Data:
                                  </strong>{' '}
                                  <code className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                    {tc.testData}
                                  </code>
                                </p>
                                <div className="flex items-center gap-2 pt-1">
                                  <strong className="text-slate-700 dark:text-slate-200">
                                    Assignee:
                                  </strong>
                                  <input
                                    value={tc.assignee}
                                    onChange={(e) =>
                                      updateCaseField(tc.id, { assignee: e.target.value })
                                    }
                                    className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-40"
                                  />
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div>
                                  <strong className="text-slate-700 dark:text-slate-200">
                                    Test Steps:
                                  </strong>
                                  <ol className="list-decimal list-inside mt-1 space-y-0.5 text-slate-600 dark:text-slate-300">
                                    {tc.testSteps.map((step, i) => (
                                      <li key={i}>{step}</li>
                                    ))}
                                  </ol>
                                </div>
                                <p className="text-emerald-700 dark:text-emerald-300">
                                  <strong>Expected Result:</strong> {tc.expectedResult}
                                </p>
                                {workbenchMode === 'execution' && (
                                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                                    <label className="block font-semibold text-slate-700 dark:text-slate-200">
                                      Actual Result (Execution):
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={tc.actualResult || ''}
                                      onChange={(e) =>
                                        updateCaseField(tc.id, { actualResult: e.target.value })
                                      }
                                      placeholder="Record observed actual behavior..."
                                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                                    />
                                    {tc.executedAt && (
                                      <p className="text-[10px] font-mono text-slate-400">
                                        Last Executed: {new Date(tc.executedAt).toLocaleString()}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Suite Modal */}
      {newSuiteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleCreateSuite}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Create New Test Suite</h3>
              <button type="button" onClick={() => setNewSuiteModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Suite Name *</label>
                <input
                  required
                  value={newSuiteName}
                  onChange={(e) => setNewSuiteName(e.target.value)}
                  placeholder="e.g. Refund & Returns Workflow"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Module / Area</label>
                <input
                  value={newSuiteModule}
                  onChange={(e) => setNewSuiteModule(e.target.value)}
                  placeholder="e.g. Order Management"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewSuiteModal(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Create Suite
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full Edit Modal */}
      {editingCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-semibold text-sm">Edit {editingCase.testCaseId}</h3>
              <button
                onClick={() => setEditingCase(null)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">Suite</label>
                  <select
                    value={editingCase.suiteId}
                    onChange={(e) =>
                      setEditingCase({ ...editingCase, suiteId: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {suites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Test Case ID</label>
                  <input
                    value={editingCase.testCaseId}
                    onChange={(e) =>
                      setEditingCase({ ...editingCase, testCaseId: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Scenario ID</label>
                  <input
                    value={editingCase.scenarioId}
                    onChange={(e) =>
                      setEditingCase({ ...editingCase, scenarioId: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium mb-1">Test Type</label>
                  <select
                    value={editingCase.testType}
                    onChange={(e) =>
                      setEditingCase({
                        ...editingCase,
                        testType: e.target.value as TestCaseType,
                      })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {ALL_TEST_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Priority</label>
                  <select
                    value={editingCase.priority}
                    onChange={(e) =>
                      setEditingCase({
                        ...editingCase,
                        priority: e.target.value as Priority,
                      })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {ALL_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Status</label>
                  <select
                    value={editingCase.status}
                    onChange={(e) =>
                      setEditingCase({
                        ...editingCase,
                        status: e.target.value as TestCaseStatus,
                      })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Assignee</label>
                  <input
                    value={editingCase.assignee}
                    onChange={(e) =>
                      setEditingCase({ ...editingCase, assignee: e.target.value })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Scenario Description</label>
                <input
                  value={editingCase.scenarioDescription}
                  onChange={(e) =>
                    setEditingCase({ ...editingCase, scenarioDescription: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Test Case Description</label>
                <input
                  value={editingCase.testCaseDescription}
                  onChange={(e) =>
                    setEditingCase({ ...editingCase, testCaseDescription: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Objective</label>
                <input
                  value={editingCase.objective}
                  onChange={(e) =>
                    setEditingCase({ ...editingCase, objective: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Preconditions</label>
                <input
                  value={editingCase.preconditions}
                  onChange={(e) =>
                    setEditingCase({ ...editingCase, preconditions: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Test Steps (Enter, Shift+Enter, or Ctrl+Enter for next line)
                </label>
                <textarea
                  rows={5}
                  value={editingCase.testSteps.join('\n')}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      const el = e.currentTarget;
                      const start = el.selectionStart;
                      const end = el.selectionEnd;
                      const val = el.value;
                      const nextVal = val.slice(0, start) + '\n' + val.slice(end);
                      setEditingCase({
                        ...editingCase,
                        testSteps: nextVal.split('\n'),
                      });
                      requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = start + 1;
                      });
                    }
                  }}
                  onChange={(e) =>
                    setEditingCase({
                      ...editingCase,
                      testSteps: e.target.value.split('\n'),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Test Data</label>
                  <input
                    value={editingCase.testData}
                    onChange={(e) =>
                      setEditingCase({ ...editingCase, testData: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Tags (comma-separated)</label>
                  <input
                    value={editingCase.tags.join(', ')}
                    onChange={(e) =>
                      setEditingCase({
                        ...editingCase,
                        tags: e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Expected Result</label>
                <textarea
                  rows={2}
                  value={editingCase.expectedResult}
                  onChange={(e) =>
                    setEditingCase({ ...editingCase, expectedResult: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setEditingCase(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const cleaned: GeneratedTestCase = {
                    ...editingCase,
                    testSteps: editingCase.testSteps.map((s) => s.trim()).filter(Boolean),
                  };
                  setTestCases((prev) =>
                    prev.map((c) => (c.id === cleaned.id ? cleaned : c))
                  );
                  setEditingCase(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

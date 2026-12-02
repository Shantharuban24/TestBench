import { describe, expect, it } from 'vitest';
import { generateSmartTestCases } from '../testCaseEngine';
import { buildStructuredBugReport } from '../bugReportEngine';
import {
  buildFullUrl,
  buildSafeCurlSnippet,
  generateApiTestIdeas,
  validateAndFormatJson,
} from '../apiTestEngine';
import { generateEdgeCases } from '../edgeCaseEngine';
import { classifyRiskScore, evaluateRiskFeature } from '../riskEngine';
import { computeRtmMetrics } from '../rtmEngine';
import {
  analyzeAutomationReadiness,
  analyzeChangeImpact,
  analyzeCoverageGaps,
  analyzeRequirementIntelligence,
} from '../intelligenceEngine';
import { toCsv } from '../../utils/export';
import { validateWorkspaceJson } from '../../utils/workspaceValidation';
import {
  API_SPEC_PRESETS,
  BUG_REPORT_PRESETS,
  INITIAL_RISK_FEATURES,
  INITIAL_RTM_LINKS,
  INITIAL_RTM_REQUIREMENTS,
  INITIAL_TEST_SUITES,
  TEST_CASE_PRESETS,
} from '../../data/presets';

describe('Module 1: Smart Test Case Generator Engine', () => {
  it('generates test cases covering all 11 required test types', () => {
    const cases = generateSmartTestCases(TEST_CASE_PRESETS[0].data);
    const types = new Set(cases.map((c) => c.testType));
    expect(types.has('Positive')).toBe(true);
    expect(types.has('Negative')).toBe(true);
    expect(types.has('Boundary Value')).toBe(true);
    expect(types.has('Edge Case')).toBe(true);
    expect(types.has('Validation')).toBe(true);
    expect(types.has('Permission & Role-Based')).toBe(true);
    expect(types.has('Integration')).toBe(true);
    expect(types.has('Regression')).toBe(true);
    expect(types.has('State Transition')).toBe(true);
    expect(types.has('Data Consistency')).toBe(true);
    expect(types.has('Concurrency')).toBe(true);

    cases.forEach((tc) => {
      expect(tc.scenarioId).toMatch(/^SCN-\d{3}$/);
      expect(tc.testCaseId).toMatch(/^TC-\d{3}$/);
      expect(tc.testSteps.length).toBeGreaterThan(0);
      expect(tc.expectedResult.length).toBeGreaterThan(0);
      expect(tc.suiteId).toBe('suite-default');
      expect(tc.status).toBe('Draft');
      expect(tc.tags.length).toBeGreaterThan(0);
    });

    const appended = generateSmartTestCases(TEST_CASE_PRESETS[1].data, {
      suiteId: 'suite-vendor',
      startIndex: 20,
      startScenarioIndex: 20,
      defaultAssignee: 'Alex',
    });
    expect(appended[0].suiteId).toBe('suite-vendor');
    expect(appended[0].testCaseId).toBe('TC-020');
    expect(appended[0].assignee).toBe('Alex');
  });
});

describe('Module 2: Bug Report Studio Engine', () => {
  it('builds a structured 8-section Markdown report with impact analysis', () => {
    const report = buildStructuredBugReport(BUG_REPORT_PRESETS[0].data);
    expect(report.stepsToReproduce.length).toBe(4);
    expect(report.impactAnalysis).toContain('Critical release-blocking defect');
    expect(report.markdown).toContain('## 1. Bug Description');
    expect(report.markdown).toContain('## 7. Impact Analysis');
    expect(report.markdown).toContain('## 8. Additional Notes');
  });
});

describe('Module 3: API Test Designer Engine', () => {
  it('validates and formats JSON and redacts secrets in cURL', () => {
    const valid = validateAndFormatJson('{"a":1,"b":"ok"}');
    expect(valid.valid).toBe(true);
    expect(valid.parsedKeys).toEqual(['a', 'b']);

    const invalid = validateAndFormatJson('{bad json');
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toBeDefined();

    const spec = API_SPEC_PRESETS[0].data;
    const curl = buildSafeCurlSnippet(spec);
    expect(curl).toContain('Bearer <YOUR_TOKEN>');
    expect(buildFullUrl(API_SPEC_PRESETS[1].data)).toContain('category=electronics');
  });

  it('generates all 15 API negative/resilience test categories', () => {
    const ideas = generateApiTestIdeas(API_SPEC_PRESETS[0].data);
    expect(ideas.length).toBe(15);
  });
});

describe('Module 4: Edge Case Explorer Engine', () => {
  it('covers all 23 edge case dimensions and boosts payment/quantity risks', () => {
    const ideas = generateEdgeCases('Cart checkout payment quantity', ['Payments & Pricing']);
    expect(ideas.length).toBe(23);
    const decimal = ideas.find((i) => i.dimension === 'Decimal precision');
    expect(decimal?.risk).toBe('Critical');
  });
});

describe('Module 5: Risk-Based Testing Engine', () => {
  it('computes normalized 0-100 risk scores and classifies thresholds accurately', () => {
    expect(classifyRiskScore(80)).toBe('Critical');
    expect(classifyRiskScore(60)).toBe('High');
    expect(classifyRiskScore(40)).toBe('Medium');
    expect(classifyRiskScore(10)).toBe('Low');

    const maxRisk = evaluateRiskFeature({
      id: '1',
      featureName: 'Payment',
      module: 'Checkout',
      businessImpact: 5,
      failureProbability: 5,
      technicalComplexity: 5,
      integrationDependencies: 5,
      dataSensitivity: 5,
      changeFrequency: 5,
    });
    expect(maxRisk.riskScore).toBe(100);
    expect(maxRisk.riskLevel).toBe('Critical');
  });
});

describe('Module 6: RTM Engine, CSV Security & Workspace Validation', () => {
  it('computes requirement coverage and pass rate accurately', () => {
    const metrics = computeRtmMetrics(
      [
        {
          id: '1',
          reqId: 'REQ-1',
          title: 'Req 1',
          module: 'Core',
          priority: 'High',
          source: 'J-1',
          acceptanceCriteria: 'AC',
        },
        {
          id: '2',
          reqId: 'REQ-2',
          title: 'Req 2',
          module: 'Core',
          priority: 'Medium',
          source: 'J-2',
          acceptanceCriteria: 'AC',
        },
      ],
      [
        {
          id: 'l1',
          reqId: 'REQ-1',
          testCaseId: 'TC-001',
          testCaseTitle: 'Test 1',
          testType: 'Positive',
          status: 'Pass',
          defectId: '',
        },
      ]
    );
    expect(metrics.coveragePercent).toBe(50);
    expect(metrics.uncoveredRequirements.length).toBe(1);
    expect(metrics.passRatePercent).toBe(100);
  });

  it('escapes CSV cells and neutralizes formula injection prefixes', () => {
    const csv = toCsv(['Col1', 'Col2'], [['hello, "world"', '=SUM(A1:A2)']]);
    expect(csv).toBe('Col1,Col2\r\n"hello, ""world""",\'=SUM(A1:A2)');
  });

  it('validates workspace JSON strictly and rejects malformed payloads', () => {
    expect(validateWorkspaceJson('{bad').valid).toBe(false);
    expect(validateWorkspaceJson('[]').valid).toBe(false);
    expect(
      validateWorkspaceJson(JSON.stringify({ testCases: [{ id: '1', testSteps: 'not-array' }] }))
        .valid
    ).toBe(false);
    expect(
      validateWorkspaceJson(
        JSON.stringify({
          version: 1,
          suites: [{ id: 's1', name: 'Suite 1' }],
          testCases: [
            {
              id: 'tc1',
              testCaseId: 'TC-001',
              testCaseDescription: 'Valid case',
              testSteps: ['Step 1'],
            },
          ],
        })
      ).valid
    ).toBe(true);
  });
});

describe('Stage 4: Quality Intelligence Engines', () => {
  it('detects ambiguity, coverage gaps, change impact, and automation readiness', () => {
    const reqReport = analyzeRequirementIntelligence(
      'Users should quickly upload a large file etc.'
    );
    expect(reqReport.ambiguityScore).toBeGreaterThan(30);
    expect(reqReport.findings.length).toBeGreaterThan(2);

    const cases = generateSmartTestCases(TEST_CASE_PRESETS[0].data, {
      suiteId: 'suite-checkout',
    });
    const gaps = analyzeCoverageGaps(
      INITIAL_TEST_SUITES,
      cases,
      INITIAL_RTM_REQUIREMENTS,
      INITIAL_RTM_LINKS,
      INITIAL_RISK_FEATURES
    );
    expect(gaps.uncoveredRequirements.length).toBe(1);
    expect(gaps.executionAnalytics.totalCases).toBe(cases.length);

    const impact = analyzeChangeImpact(
      'promo checkout',
      INITIAL_TEST_SUITES,
      cases,
      INITIAL_RTM_REQUIREMENTS,
      INITIAL_RISK_FEATURES
    );
    expect(impact.regressionCases.length).toBeGreaterThan(0);

    const auto = analyzeAutomationReadiness(cases);
    expect(auto.length).toBe(cases.length);
    expect(auto[0].readinessScore).toBeGreaterThan(0);
  });
});

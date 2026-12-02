import {
  GeneratedTestCase,
  Priority,
  RequirementItem,
  RiskFeatureInput,
  TestSuite,
  TraceabilityLink,
} from '../types/qa';
import { evaluateRiskFeature } from './riskEngine';
import { computeRtmMetrics } from './rtmEngine';

/* 1. Requirement Intelligence Engine */
export interface AmbiguityFinding {
  id: string;
  category:
    | 'Ambiguous Wording'
    | 'Missing Acceptance Criteria'
    | 'Conflicting Rules'
    | 'Undefined Validation'
    | 'Missing Negative Scenarios';
  severity: Priority;
  excerpt: string;
  explanation: string;
  clarifyingQuestion: string;
}

export interface RequirementIntelligenceReport {
  ambiguityScore: number; // 0-100
  readinessLabel: 'Ready for Dev/QA' | 'Needs Clarification' | 'High Ambiguity Risk';
  findings: AmbiguityFinding[];
}

const AMBIGUOUS_TERMS: { pattern: RegExp; term: string; question: string }[] = [
  {
    pattern: /\b(fast|quickly|rapidly|instant|real-time|smooth|seamless)\b/gi,
    term: 'Subjective performance/UX term',
    question: 'What is the exact SLA in milliseconds (e.g., p95 <= 500ms) or measurable UX target?',
  },
  {
    pattern: /\b(user-friendly|intuitive|clean|easy|simple|nice|modern)\b/gi,
    term: 'Subjective usability term',
    question: 'What concrete UI/accessibility criteria (e.g., WCAG AA, max clicks) define this?',
  },
  {
    pattern: /\b(etc\.?|and so on|similar|appropriate|as needed|reasonable|normal)\b/gi,
    term: 'Open-ended / unspecified scope',
    question: 'List every concrete case explicitly so no scenario is left to assumption.',
  },
  {
    pattern: /\b(large|many|multiple|few|several|some|bulk|high volume)\b/gi,
    term: 'Unbounded quantity/volume term',
    question: 'What are the exact minimum, maximum, and pagination/batch limits (e.g., max 5,000 rows)?',
  },
  {
    pattern: /\b(may|might|could|should probably|optionally)\b/gi,
    term: 'Weak / non-deterministic requirement modal',
    question: 'Is this behavior mandatory ("must") or conditional—and what triggers each branch?',
  },
];

export function analyzeRequirementIntelligence(rawText: string): RequirementIntelligenceReport {
  const text = rawText.trim();
  const findings: AmbiguityFinding[] = [];
  let idx = 1;

  if (!text) {
    return {
      ambiguityScore: 100,
      readinessLabel: 'High Ambiguity Risk',
      findings: [
        {
          id: 'req-empty',
          category: 'Missing Acceptance Criteria',
          severity: 'Critical',
          excerpt: '(empty requirement)',
          explanation: 'No requirement text provided.',
          clarifyingQuestion: 'Provide the user story, business rules, and acceptance criteria.',
        },
      ],
    };
  }

  AMBIGUOUS_TERMS.forEach(({ pattern, term, question }) => {
    const matches = text.match(pattern);
    if (matches && matches.length > 0) {
      const unique = Array.from(new Set(matches.map((m) => m.toLowerCase())));
      findings.push({
        id: `amb-${idx++}`,
        category: 'Ambiguous Wording',
        severity: unique.length > 2 ? 'High' : 'Medium',
        excerpt: unique.join(', '),
        explanation: `${term} detected (${unique.join(', ')}). Testers cannot assert pass/fail without measurable thresholds.`,
        clarifyingQuestion: question,
      });
    }
  });

  if (!/(given|when|then|acceptance criteria|must|shall|verify|expected)/i.test(text)) {
    findings.push({
      id: `amb-${idx++}`,
      category: 'Missing Acceptance Criteria',
      severity: 'High',
      excerpt: 'No testable Given/When/Then or "must" assertions found',
      explanation: 'Requirement describes intent without explicit verifiable acceptance criteria.',
      clarifyingQuestion: 'What are the exact Given/When/Then acceptance criteria for sign-off?',
    });
  }

  const hasPositiveBound = /\b(always|mandatory|required|must)\b/i.test(text);
  const hasContradiction = /\b(never|optional|skip|bypass|except)\b/i.test(text);
  if (hasPositiveBound && hasContradiction) {
    findings.push({
      id: `amb-${idx++}`,
      category: 'Conflicting Rules',
      severity: 'High',
      excerpt: 'Mixed mandatory ("always/must") and exception ("optional/never/skip") clauses',
      explanation: 'Potential rule conflict or unstated precedence order between mandatory rules and exceptions.',
      clarifyingQuestion: 'Which rule takes precedence when an exception condition overlaps with a mandatory constraint?',
    });
  }

  if (/(email|price|amount|discount|date|time|file|upload|csv|password|quantity|limit)/i.test(text)) {
    if (!/(\d+|max|min|limit|format|mb|kb|utf-8|iso|decimal|currency)/i.test(text)) {
      findings.push({
        id: `amb-${idx++}`,
        category: 'Undefined Validation',
        severity: 'High',
        excerpt: 'Input/data domain mentioned without explicit min/max, format, or size constraints',
        explanation: 'Data fields (e.g., price, quantity, date, file upload) lack boundary values or format rules.',
        clarifyingQuestion: 'What are the exact min/max bounds, allowed formats, decimal precision, and error messages?',
      });
    }
  }

  if (!/(error|fail|reject|invalid|timeout|unauthorized|400|401|403|404|409|500|fallback|retry)/i.test(text)) {
    findings.push({
      id: `amb-${idx++}`,
      category: 'Missing Negative Scenarios',
      severity: 'Medium',
      excerpt: 'Happy-path only description',
      explanation: 'Requirement does not specify failure handling, error messages, or retry/rollback behavior.',
      clarifyingQuestion: 'What should happen on invalid input, permission denial, duplicate submission, or downstream timeout?',
    });
  }

  const penalty = findings.reduce(
    (sum, f) => sum + (f.severity === 'Critical' ? 30 : f.severity === 'High' ? 22 : 12),
    0
  );
  const ambiguityScore = Math.min(100, penalty);
  const readinessLabel =
    ambiguityScore >= 60
      ? 'High Ambiguity Risk'
      : ambiguityScore >= 25
        ? 'Needs Clarification'
        : 'Ready for Dev/QA';

  return { ambiguityScore, readinessLabel, findings };
}

/* 2. Test Coverage Gap Analyzer & Execution Analytics */
export interface CoverageGapReport {
  uncoveredRequirements: RequirementItem[];
  suitesMissingNegativeOrBva: { suiteName: string; missingTypes: string[] }[];
  highRiskFeaturesUnderTested: { featureName: string; riskScore: number; reason: string }[];
  executionAnalytics: {
    totalCases: number;
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
    byType: { type: string; count: number }[];
    rtmCoveragePercent: number;
    rtmPassRatePercent: number;
  };
}

export function analyzeCoverageGaps(
  suites: TestSuite[],
  testCases: GeneratedTestCase[],
  requirements: RequirementItem[],
  rtmLinks: TraceabilityLink[],
  riskFeatures: RiskFeatureInput[]
): CoverageGapReport {
  const rtm = computeRtmMetrics(requirements, rtmLinks);

  const suitesMissingNegativeOrBva = suites
    .map((suite) => {
      const cases = testCases.filter((c) => c.suiteId === suite.id);
      const types = new Set(cases.map((c) => c.testType));
      const missingTypes: string[] = [];
      if (!types.has('Negative')) missingTypes.push('Negative');
      if (!types.has('Boundary Value')) missingTypes.push('Boundary Value');
      if (!types.has('Permission & Role-Based')) missingTypes.push('Permission & Role-Based');
      if (!types.has('Concurrency')) missingTypes.push('Concurrency');
      return { suiteName: suite.name, missingTypes };
    })
    .filter((s) => s.missingTypes.length > 0);

  const highRiskFeaturesUnderTested = riskFeatures
    .map(evaluateRiskFeature)
    .filter((rf) => rf.riskLevel === 'Critical' || rf.riskLevel === 'High')
    .map((rf) => {
      const matching = testCases.filter((tc) =>
        `${tc.testCaseDescription} ${tc.scenarioDescription} ${tc.tags.join(' ')}`
          .toLowerCase()
          .includes(rf.featureName.toLowerCase().split(' ')[0])
      );
      if (matching.length < 3) {
        return {
          featureName: rf.featureName,
          riskScore: rf.riskScore,
          reason: `Only ${matching.length} matching test case(s) found for a ${rf.riskLevel}-risk component.`,
        };
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const byStatus: Record<string, number> = { Draft: 0, Ready: 0, Pass: 0, Fail: 0, Blocked: 0 };
  const byPriority: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  const typeCounts: Record<string, number> = {};

  testCases.forEach((tc) => {
    byStatus[tc.status] = (byStatus[tc.status] || 0) + 1;
    byPriority[tc.priority] = (byPriority[tc.priority] || 0) + 1;
    typeCounts[tc.testType] = (typeCounts[tc.testType] || 0) + 1;
  });

  const byType = Object.entries(typeCounts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);

  return {
    uncoveredRequirements: rtm.uncoveredRequirements,
    suitesMissingNegativeOrBva,
    highRiskFeaturesUnderTested,
    executionAnalytics: {
      totalCases: testCases.length,
      byStatus,
      byPriority,
      byType,
      rtmCoveragePercent: rtm.coveragePercent,
      rtmPassRatePercent: rtm.passRatePercent,
    },
  };
}

/* 3. Change Impact Analyzer */
export interface ChangeImpactReport {
  keywords: string[];
  impactedSuites: TestSuite[];
  impactedRequirements: RequirementItem[];
  regressionCases: GeneratedTestCase[];
  impactedRiskItems: { featureName: string; riskScore: number; riskLevel: Priority }[];
  recommendations: string[];
}

export function analyzeChangeImpact(
  changeDescription: string,
  suites: TestSuite[],
  testCases: GeneratedTestCase[],
  requirements: RequirementItem[],
  riskFeatures: RiskFeatureInput[]
): ChangeImpactReport {
  const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'when']);
  const keywords = Array.from(
    new Set(
      changeDescription
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !stopWords.has(w))
    )
  );

  const matchesText = (text: string) =>
    keywords.length > 0 && keywords.some((kw) => text.toLowerCase().includes(kw));

  const impactedRequirements = requirements.filter((r) =>
    matchesText(`${r.reqId} ${r.title} ${r.module} ${r.acceptanceCriteria}`)
  );

  const regressionCases = testCases.filter((tc) =>
    matchesText(
      `${tc.testCaseDescription} ${tc.scenarioDescription} ${tc.testData} ${tc.tags.join(' ')}`
    )
  );

  const impactedSuiteIds = new Set(regressionCases.map((c) => c.suiteId));
  const impactedSuites = suites.filter(
    (s) => impactedSuiteIds.has(s.id) || matchesText(`${s.name} ${s.module}`)
  );

  const impactedRiskItems = riskFeatures
    .map(evaluateRiskFeature)
    .filter((rf) => matchesText(`${rf.featureName} ${rf.module}`))
    .map((rf) => ({
      featureName: rf.featureName,
      riskScore: rf.riskScore,
      riskLevel: rf.riskLevel,
    }));

  const recommendations: string[] = [];
  if (impactedRiskItems.some((r) => r.riskLevel === 'Critical' || r.riskLevel === 'High')) {
    recommendations.push('Run full regression + concurrency & integration checks on impacted Critical/High-risk modules.');
  }
  if (regressionCases.length > 0) {
    recommendations.push(`Re-execute ${regressionCases.length} directly impacted test case(s) across ${impactedSuites.length} suite(s).`);
  } else {
    recommendations.push('No existing test cases matched these keywords — generate targeted test cases in Test Case Workbench.');
  }
  recommendations.push('Verify adjacent API contracts and downstream data synchronization after the change.');

  return {
    keywords,
    impactedSuites,
    impactedRequirements,
    regressionCases,
    impactedRiskItems,
    recommendations,
  };
}

/* 4. Automation Readiness Analyzer */
export interface AutomationCandidate {
  id: string;
  testCaseId: string;
  title: string;
  testType: string;
  priority: Priority;
  readinessScore: number; // 0-100
  suitability: 'High' | 'Medium' | 'Manual Recommended';
  complexity: 'Low' | 'Medium' | 'High';
  recommendedTool: 'Playwright (E2E / API)' | 'Selenium + TestNG (POM)' | 'API / Postman / JS' | 'Manual Exploratory';
  rationale: string;
}

export function analyzeAutomationReadiness(testCases: GeneratedTestCase[]): AutomationCandidate[] {
  return testCases.map((tc) => {
    let score = 60;
    if (tc.priority === 'Critical') score += 20;
    else if (tc.priority === 'High') score += 12;

    if (['Positive', 'Negative', 'Validation', 'Boundary Value', 'Regression'].includes(tc.testType)) {
      score += 20;
    } else if (['Integration', 'Data Consistency', 'Permission & Role-Based'].includes(tc.testType)) {
      score += 15;
    } else if (tc.testType === 'Concurrency') {
      score += 5;
    } else if (tc.testType === 'Edge Case') {
      score -= 10;
    }

    score = Math.min(100, Math.max(20, score));

    const suitability: AutomationCandidate['suitability'] =
      score >= 75 ? 'High' : score >= 55 ? 'Medium' : 'Manual Recommended';

    const complexity: AutomationCandidate['complexity'] =
      tc.testType === 'Concurrency' || tc.testType === 'Integration'
        ? 'High'
        : tc.testSteps.length > 3 || tc.testType === 'State Transition'
          ? 'Medium'
          : 'Low';

    let recommendedTool: AutomationCandidate['recommendedTool'] = 'Playwright (E2E / API)';
    let rationale = 'Deterministic steps and repeatable assertions make this ideal for Playwright CI.';

    if (['Integration', 'Data Consistency', 'Validation'].includes(tc.testType) && /api|http|400|401|403|409/i.test(`${tc.expectedResult} ${tc.testSteps.join(' ')}`)) {
      recommendedTool = 'API / Postman / JS';
      rationale = 'Fastest ROI at the API layer (Postman/Newman or Playwright APIRequestContext).';
    } else if (tc.testType === 'Regression' || tc.testType === 'Positive') {
      recommendedTool = 'Selenium + TestNG (POM)';
      rationale = 'Stable core user journey suited for Page Object Model UI regression (Selenium or Playwright).';
    } else if (suitability === 'Manual Recommended') {
      recommendedTool = 'Manual Exploratory';
      rationale = 'Visual/exploratory nuance makes human testing higher value than brittle script maintenance.';
    }

    return {
      id: tc.id,
      testCaseId: tc.testCaseId,
      title: tc.testCaseDescription,
      testType: tc.testType,
      priority: tc.priority,
      readinessScore: score,
      suitability,
      complexity,
      recommendedTool,
      rationale,
    };
  });
}

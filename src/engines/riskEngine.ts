import { EvaluatedRiskFeature, Priority, RiskFeatureInput } from '../types/qa';

export const RISK_WEIGHTS = {
  businessImpact: 0.25,
  failureProbability: 0.2,
  technicalComplexity: 0.15,
  integrationDependencies: 0.15,
  dataSensitivity: 0.15,
  changeFrequency: 0.1,
} as const;

export const RISK_THRESHOLDS = {
  Critical: 75,
  High: 55,
  Medium: 35,
  Low: 0,
} as const;

function clampRating(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.min(5, Math.max(1, Math.round(val)));
}

export function classifyRiskScore(score: number): Priority {
  if (score >= RISK_THRESHOLDS.Critical) return 'Critical';
  if (score >= RISK_THRESHOLDS.High) return 'High';
  if (score >= RISK_THRESHOLDS.Medium) return 'Medium';
  return 'Low';
}

export function evaluateRiskFeature(input: RiskFeatureInput): EvaluatedRiskFeature {
  const bi = clampRating(input.businessImpact);
  const fp = clampRating(input.failureProbability);
  const tc = clampRating(input.technicalComplexity);
  const id = clampRating(input.integrationDependencies);
  const ds = clampRating(input.dataSensitivity);
  const cf = clampRating(input.changeFrequency);

  const weighted =
    bi * RISK_WEIGHTS.businessImpact +
    fp * RISK_WEIGHTS.failureProbability +
    tc * RISK_WEIGHTS.technicalComplexity +
    id * RISK_WEIGHTS.integrationDependencies +
    ds * RISK_WEIGHTS.dataSensitivity +
    cf * RISK_WEIGHTS.changeFrequency;

  // Normalize 1..5 weighted average to 0..100 scale: ((weighted - 1) / 4) * 100
  const riskScore = Math.round(((weighted - 1) / 4) * 100);
  const riskLevel = classifyRiskScore(riskScore);

  const recommendations: string[] = [];
  if (riskLevel === 'Critical') {
    recommendations.push('Mandatory E2E + API automation gate in CI before release sign-off.');
    recommendations.push('Dedicated exploratory testing session targeting concurrency & failure recovery.');
  } else if (riskLevel === 'High') {
    recommendations.push('Prioritize full functional, negative, and boundary test coverage.');
    recommendations.push('Include in core regression suite with automated API contract checks.');
  } else if (riskLevel === 'Medium') {
    recommendations.push('Execute targeted happy-path + key negative scenarios during SIT.');
  } else {
    recommendations.push('Cover via smoke/sanity checklist and periodic regression.');
  }

  if (id >= 4) {
    recommendations.push('High integration dependency: add contract tests, timeout/503 mocks, and retry validation.');
  }
  if (ds >= 4) {
    recommendations.push('High data sensitivity: verify RBAC, IDOR prevention, PII masking, and audit logging.');
  }
  if (tc >= 4 || fp >= 4) {
    recommendations.push('High complexity/failure likelihood: apply state-transition & boundary value analysis.');
  }
  if (cf >= 4) {
    recommendations.push('Frequent code churn: prioritize deterministic automated regression tests to prevent silent breakage.');
  }

  const suggestedTestDepth =
    riskLevel === 'Critical'
      ? 'Exhaustive (Positive, Negative, BVA, Concurrency, Integration, Security & Exploratory)'
      : riskLevel === 'High'
        ? 'Deep (Positive, Negative, BVA, State Transition & API Regression)'
        : riskLevel === 'Medium'
          ? 'Standard (Happy Path, Key Validations & Smoke Regression)'
          : 'Lightweight (Sanity & Basic Smoke)';

  return {
    ...input,
    businessImpact: bi,
    failureProbability: fp,
    technicalComplexity: tc,
    integrationDependencies: id,
    dataSensitivity: ds,
    changeFrequency: cf,
    riskScore,
    riskLevel,
    recommendations,
    suggestedTestDepth,
  };
}

export function evaluateAndSortRiskFeatures(items: RiskFeatureInput[]): EvaluatedRiskFeature[] {
  return items.map(evaluateRiskFeature).sort((a, b) => b.riskScore - a.riskScore);
}

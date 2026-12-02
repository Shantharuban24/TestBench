import { BugReportInput } from '../types/qa';

export interface StructuredBugReport {
  bugDescription: string;
  stepsToReproduce: string[];
  expectedResult: string;
  actualResult: string;
  environmentSummary: string;
  severityAndPriority: string;
  impactAnalysis: string;
  additionalNotes: string;
  markdown: string;
}

export function computeImpactAnalysis(input: BugReportInput): string {
  const mod = input.module.trim() || 'the affected module';
  const severityNote: Record<BugReportInput['severity'], string> = {
    Blocker: `Critical release-blocking defect in ${mod}. Prevents core user journeys or corrupts production data with no known workaround.`,
    Critical: `High-severity failure in ${mod}. Severely degrades business-critical functionality, revenue flow, or data integrity.`,
    Major: `Significant functional defect in ${mod}. Impacts expected behavior for a key workflow; a temporary workaround may exist.`,
    Minor: `Localized or non-blocking issue in ${mod}. Minimal impact on core business logic; affects polish or edge interactions.`,
    Trivial: `Cosmetic or low-impact discrepancy in ${mod} with no functional or data-integrity impact.`,
  };

  const reproNote =
    input.reproducibility === 'Always'
      ? 'Reproduces 100% deterministically under the stated preconditions.'
      : input.reproducibility === 'Intermittent'
        ? 'Reproduces intermittently — investigate race conditions, caching, or async timing.'
        : `Reproducibility reported as "${input.reproducibility}" — attach correlation IDs/logs for triage.`;

  return `${severityNote[input.severity]} ${reproNote}`;
}

export function buildStructuredBugReport(input: BugReportInput): StructuredBugReport {
  const title = input.title.trim() || 'Untitled Defect Report';
  const moduleName = input.module.trim() || 'General';
  const preconditions = input.preconditions.trim() || 'None specified.';
  const testData = input.testData.trim() || 'Standard test dataset.';

  const steps = input.stepsToReproduce
    .split(/\n+/)
    .map((s) => s.replace(/^\d+[.)]\s*/, '').trim())
    .filter(Boolean);

  const effectiveSteps = steps.length > 0 ? steps : ['Navigate to the affected module.', 'Execute the failing action.'];

  const bugDescription = `${title}\n\nAffected Module: ${moduleName}\nPreconditions: ${preconditions}`;
  const expectedResult = input.expectedResult.trim() || 'Expected behavior not specified.';
  const actualResult = input.actualResult.trim() || 'Actual behavior not specified.';
  const environmentSummary = `Environment: ${input.environment.trim() || 'QA / Staging'} | Build: ${
    input.buildVersion.trim() || 'N/A'
  } | Reproducibility: ${input.reproducibility}`;
  const severityAndPriority = `Severity: ${input.severity} | Priority: ${input.priority}`;
  const impactAnalysis = computeImpactAnalysis(input);
  const additionalNotes = [
    `Test Data: ${testData}`,
    `Evidence / Attachments: ${input.attachments.trim() || 'None attached.'}`,
  ].join('\n');

  const markdown = [
    `# Bug Report: ${title}`,
    '',
    `## 1. Bug Description`,
    `**Module:** ${moduleName}`,
    `**Preconditions:** ${preconditions}`,
    '',
    `## 2. Steps to Reproduce`,
    ...effectiveSteps.map((step, i) => `${i + 1}. ${step}`),
    '',
    `## 3. Expected Result`,
    expectedResult,
    '',
    `## 4. Actual Result`,
    actualResult,
    '',
    `## 5. Environment`,
    `- **Environment:** ${input.environment.trim() || 'QA / Staging'}`,
    `- **Build Version:** ${input.buildVersion.trim() || 'N/A'}`,
    `- **Reproducibility:** ${input.reproducibility}`,
    '',
    `## 6. Severity and Priority`,
    `- **Severity:** ${input.severity}`,
    `- **Priority:** ${input.priority}`,
    '',
    `## 7. Impact Analysis`,
    impactAnalysis,
    '',
    `## 8. Additional Notes`,
    `- **Test Data:** ${testData}`,
    `- **Attachments / Evidence:** ${input.attachments.trim() || 'None'}`,
    '',
  ].join('\n');

  return {
    bugDescription,
    stepsToReproduce: effectiveSteps,
    expectedResult,
    actualResult,
    environmentSummary,
    severityAndPriority,
    impactAnalysis,
    additionalNotes,
    markdown,
  };
}

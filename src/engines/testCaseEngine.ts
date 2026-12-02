import { GeneratedTestCase, Priority, TestCaseInput, TestCaseType } from '../types/qa';

function splitList(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitLines(raw: string): string[] {
  return raw
    .split(/\n+/)
    .map((s) => s.replace(/^[-*\d.)\s]+/, '').trim())
    .filter(Boolean);
}

function inferFieldBoundaryData(field: string): {
  valid: string;
  minBoundary: string;
  maxBoundary: string;
  invalid: string;
} {
  const lower = field.toLowerCase();
  if (/(email|mail)/.test(lower)) {
    return {
      valid: `${field}: "qa.engineer@enterprise-domain.com"`,
      minBoundary: `${field}: "a@b.co" (minimum valid email length)`,
      maxBoundary: `${field}: 254-char RFC 5321 max-length email address`,
      invalid: `${field}: "invalid-email@@domain" / missing TLD`,
    };
  }
  if (/(price|amount|total|discount|cost|balance|fee|rate)/.test(lower)) {
    return {
      valid: `${field}: 149.99`,
      minBoundary: `${field}: 0.00 and 0.01 (smallest positive currency unit)`,
      maxBoundary: `${field}: 999999.99 (max supported decimal precision)`,
      invalid: `${field}: -10.00, 0.001 (3 decimals), "ABC"`,
    };
  }
  if (/(qty|quantity|count|stock|limit|age|items)/.test(lower)) {
    return {
      valid: `${field}: 5`,
      minBoundary: `${field}: 1 (minimum allowed) and 0 (lower bound)`,
      maxBoundary: `${field}: Max allowed integer / inventory cap (e.g. 9999)`,
      invalid: `${field}: -1, 1.5 (non-integer), 2147483648 (overflow)`,
    };
  }
  if (/(date|time|expiry|start|end|schedule)/.test(lower)) {
    return {
      valid: `${field}: "2026-12-15T10:30:00Z"`,
      minBoundary: `${field}: Current UTC timestamp / today's boundary (00:00:00Z)`,
      maxBoundary: `${field}: Leap day (2028-02-29) / End-of-year (2026-12-31T23:59:59Z)`,
      invalid: `${field}: Past date, "2026-02-30", malformed ISO string`,
    };
  }
  if (/(phone|mobile|zip|postal|code|sku|id)/.test(lower)) {
    return {
      valid: `${field}: "SKU-2026-8841"`,
      minBoundary: `${field}: Minimum character length (e.g., 3 chars)`,
      maxBoundary: `${field}: Maximum character length (e.g., 64 chars)`,
      invalid: `${field}: Special chars "<script>", whitespace-only, over-length`,
    };
  }
  return {
    valid: `${field}: "Valid_${field.replace(/\s+/g, '_')}_01"`,
    minBoundary: `${field}: 1 character (minimum non-empty length)`,
    maxBoundary: `${field}: 255 characters (maximum field length)`,
    invalid: `${field}: Empty "", null, or >255 chars with special symbols`,
  };
}

export interface GenerateTestCaseOptions {
  suiteId?: string;
  startIndex?: number;
  startScenarioIndex?: number;
  defaultAssignee?: string;
}

export function generateSmartTestCases(
  input: TestCaseInput,
  options: GenerateTestCaseOptions = {}
): GeneratedTestCase[] {
  const suiteId = options.suiteId || 'suite-default';
  const defaultAssignee = options.defaultAssignee || 'Unassigned';
  const feature = input.featureName.trim() || 'Target Feature';
  const description = input.featureDescription.trim() || `${feature} workflow`;
  const basePreconditions =
    input.preconditions.trim() || `User is authenticated and ${feature} module is enabled in the environment.`;
  const roles = splitList(input.userRoles);
  const effectiveRoles = roles.length > 0 ? roles : ['Standard User', 'Admin'];
  const fields = splitList(input.inputFields);
  const effectiveFields = fields.length > 0 ? fields : ['Primary Input', 'Status'];
  const requirements = splitLines(input.businessRequirements);
  const rules = splitLines(input.businessRules);

  const cases: GeneratedTestCase[] = [];
  let scnCounter = options.startScenarioIndex ?? 1;
  let tcCounter = options.startIndex ?? 1;

  const pushCase = (
    scenarioDesc: string,
    params: {
      testCaseDescription: string;
      objective: string;
      preconditions?: string;
      testSteps: string[];
      testData: string;
      expectedResult: string;
      priority: Priority;
      testType: TestCaseType;
      sameScenarioAsPrevious?: boolean;
    }
  ) => {
    const scenarioId = `SCN-${String(
      params.sameScenarioAsPrevious ? Math.max(1, scnCounter - 1) : scnCounter++
    ).padStart(3, '0')}`;
    const testCaseId = `TC-${String(tcCounter++).padStart(3, '0')}`;
    const featureTag = feature
      .toLowerCase()
      .split(/\s+/)
      .slice(0, 2)
      .join('-');
    cases.push({
      id: `${suiteId}-${testCaseId}-${Date.now()}-${tcCounter}`,
      suiteId,
      scenarioId,
      scenarioDescription: scenarioDesc,
      testCaseId,
      testCaseDescription: params.testCaseDescription,
      objective: params.objective,
      preconditions: params.preconditions || basePreconditions,
      testSteps: params.testSteps,
      testData: params.testData,
      expectedResult: params.expectedResult,
      priority: params.priority,
      testType: params.testType,
      status: 'Draft',
      tags: [featureTag, params.testType.toLowerCase().replace(/[^a-z0-9]+/g, '-')],
      assignee: defaultAssignee,
    });
  };

  // 1. Positive Scenarios (Core happy path + requirements)
  const validFieldData = effectiveFields.map((f) => inferFieldBoundaryData(f).valid).join('; ');
  pushCase(`Verify end-to-end happy path execution for ${feature}`, {
    testCaseDescription: `Successfully complete ${feature} with valid inputs and authorized role (${effectiveRoles[0]})`,
    objective: `Confirm core functional flow of ${description} works as specified when all preconditions and inputs are valid.`,
    testSteps: [
      `Log in as ${effectiveRoles[0]} and navigate to ${feature}.`,
      `Enter valid values for ${effectiveFields.join(', ')}.`,
      `Submit/trigger the primary ${feature} action.`,
      `Verify confirmation response, UI state update, and persisted record.`,
    ],
    testData: validFieldData,
    expectedResult: `${feature} completes with success confirmation; data is persisted accurately and downstream state reflects the update.`,
    priority: 'Critical',
    testType: 'Positive',
  });

  if (requirements.length > 0) {
    requirements.slice(0, 3).forEach((req, idx) => {
      pushCase(`Verify business requirement #${idx + 1} for ${feature}`, {
        testCaseDescription: `Validate requirement: "${req}"`,
        objective: `Ensure ${feature} satisfies documented business requirement #${idx + 1}.`,
        testSteps: [
          `Navigate to ${feature} as ${effectiveRoles[0]}.`,
          `Configure input data matching requirement: ${req}.`,
          `Execute the workflow and inspect output and audit trail.`,
        ],
        testData: validFieldData,
        expectedResult: `System behavior strictly satisfies: ${req}.`,
        priority: idx === 0 ? 'Critical' : 'High',
        testType: 'Positive',
      });
    });
  }

  // 2. Negative Scenarios (Rules violations & invalid operations)
  if (rules.length > 0) {
    rules.slice(0, 3).forEach((rule, idx) => {
      pushCase(`Challenge business rule #${idx + 1} in ${feature}`, {
        testCaseDescription: `Attempt action violating business rule: "${rule}"`,
        objective: `Verify the system blocks execution and returns a clear error when "${rule}" is violated.`,
        testSteps: [
          `Open ${feature} as ${effectiveRoles[0]}.`,
          `Set up inputs that intentionally violate: ${rule}.`,
          `Attempt to submit/commit the action.`,
        ],
        testData: `Rule violation payload against: ${rule}`,
        expectedResult: `Operation is rejected gracefully with an actionable validation/business error; no partial state is saved.`,
        priority: 'High',
        testType: 'Negative',
      });
    });
  } else {
    pushCase(`Reject invalid workflow execution in ${feature}`, {
      testCaseDescription: `Submit ${feature} with malformed/disallowed data`,
      objective: `Verify ${feature} rejects invalid requests cleanly without server errors or partial writes.`,
      testSteps: [
        `Open ${feature} as ${effectiveRoles[0]}.`,
        `Provide invalid/corrupted input for ${effectiveFields[0]}.`,
        `Submit the request and inspect error handling.`,
      ],
      testData: inferFieldBoundaryData(effectiveFields[0]).invalid,
      expectedResult: `System rejects the request with a clear field-level error message and HTTP 400/422 (no 500 error).`,
      priority: 'High',
      testType: 'Negative',
    });
  }

  // 3. Validation Scenarios (Mandatory fields & format checks)
  effectiveFields.slice(0, 3).forEach((field) => {
    const info = inferFieldBoundaryData(field);
    pushCase(`Validate input constraints for "${field}" in ${feature}`, {
      testCaseDescription: `Submit ${feature} with missing/null/invalid "${field}"`,
      objective: `Verify client and server-side validation enforces required format and non-empty rules for ${field}.`,
      testSteps: [
        `Navigate to ${feature}.`,
        `Leave "${field}" empty or supply invalid format (${info.invalid}).`,
        `Populate remaining fields with valid values and submit.`,
      ],
      testData: `${field}: "" / null / ${info.invalid}`,
      expectedResult: `Submission is blocked; clear inline validation message is shown for "${field}" and no record is created.`,
      priority: 'High',
      testType: 'Validation',
    });
  });

  // 4. Boundary Value Analysis
  effectiveFields.slice(0, 2).forEach((field) => {
    const info = inferFieldBoundaryData(field);
    pushCase(`Boundary Value Analysis for "${field}" in ${feature}`, {
      testCaseDescription: `Test lower and upper valid boundaries for "${field}"`,
      objective: `Verify exact boundary limits (min, max, and just-outside-bounds) for ${field}.`,
      testSteps: [
        `Test "${field}" at minimum valid boundary: ${info.minBoundary}.`,
        `Test "${field}" at maximum valid boundary: ${info.maxBoundary}.`,
        `Test "${field}" at 1 unit beyond max / below min.`,
      ],
      testData: `Min: ${info.minBoundary} | Max: ${info.maxBoundary} | Out-of-bounds: ${info.invalid}`,
      expectedResult: `Min and Max boundary values succeed cleanly; out-of-bounds values are rejected with exact range error.`,
      priority: 'High',
      testType: 'Boundary Value',
    });
  });

  // 5. Edge Cases (Unicode, special chars, session/refresh)
  pushCase(`Explore unexpected input & browser edge cases in ${feature}`, {
    testCaseDescription: `Submit ${feature} with Unicode, emoji, SQL/XSS-like strings, and leading/trailing spaces`,
    objective: `Ensure ${feature} safely sanitizes, encodes, and stores special/multi-byte characters without truncation or injection.`,
    testSteps: [
      `Enter Unicode ("Café-München-🚀"), quotes ("O'Reilly"), and "<script>alert(1)</script>" into text fields.`,
      `Submit the form and reload the detail view.`,
      `Inspect rendered output and exported/API data.`,
    ],
    testData: `${effectiveFields[0]}: "  Café-München-🚀 <test> & 'quote'  "`,
    expectedResult: `Input is safely escaped (no script execution), trimmed/stored accurately, and renders without mojibake.`,
    priority: 'Medium',
    testType: 'Edge Case',
  });

  // 6. Permission & Role-Based Scenarios
  if (effectiveRoles.length > 1) {
    const primaryRole = effectiveRoles[0];
    const secondaryRole = effectiveRoles[effectiveRoles.length - 1];
    pushCase(`Enforce Role-Based Access Control (RBAC) for ${feature}`, {
      testCaseDescription: `Verify "${secondaryRole}" permissions vs "${primaryRole}" in ${feature}`,
      objective: `Confirm least-privilege enforcement in both UI and backend APIs for ${feature}.`,
      preconditions: `Active accounts exist for roles: ${effectiveRoles.join(', ')}.`,
      testSteps: [
        `Log in as ${secondaryRole} and verify visible actions in ${feature}.`,
        `Attempt to invoke privileged ${primaryRole} endpoint/action directly via API or URL.`,
        `Verify unauthenticated user cannot access ${feature}.`,
      ],
      testData: `Roles: ${effectiveRoles.join(', ')}`,
      expectedResult: `Authorized role succeeds; unauthorized role receives HTTP 403 Forbidden and UI hides/disables restricted controls.`,
      priority: 'Critical',
      testType: 'Permission & Role-Based',
    });
  } else {
    pushCase(`Enforce authorization checks for ${feature}`, {
      testCaseDescription: `Attempt ${feature} with unauthenticated or read-only/revoked session`,
      objective: `Verify ${feature} cannot be executed without valid permissions.`,
      testSteps: [
        `Clear session token or use a non-privileged account.`,
        `Attempt to access ${feature} UI and backend endpoint.`,
      ],
      testData: `Role: Unauthorized / Expired Token`,
      expectedResult: `Access denied with HTTP 401/403 and redirect to login.`,
      priority: 'Critical',
      testType: 'Permission & Role-Based',
    });
  }

  // 7. State Transition Scenarios
  pushCase(`Verify valid and invalid state transitions in ${feature}`, {
    testCaseDescription: `Attempt illegal state transition (e.g., skipping intermediate states or acting on finalized record)`,
    objective: `Ensure ${feature} state machine prevents out-of-order or terminal-state mutations.`,
    testSteps: [
      `Create a record in ${feature} and move it to a terminal/completed state.`,
      `Attempt to re-submit, edit, or transition directly to an incompatible state.`,
      `Verify state history/audit log remains intact.`,
    ],
    testData: `Record in terminal/locked state`,
    expectedResult: `Invalid transition is blocked with conflict error (HTTP 409); record state remains unchanged.`,
    priority: 'High',
    testType: 'State Transition',
  });

  // 8. Integration Scenarios
  pushCase(`Verify downstream/upstream integration behavior for ${feature}`, {
    testCaseDescription: `Validate ${feature} behavior during downstream service timeout or partial failure`,
    objective: `Confirm ${feature} handles integration dependencies, retries, and error propagation safely.`,
    testSteps: [
      `Trigger ${feature} under normal integration health and verify downstream payload/event.`,
      `Simulate downstream dependency timeout (504) or 503 error.`,
      `Verify fallback, retry/idempotency, and user-facing error message.`,
    ],
    testData: `Simulated downstream 503 / timeout after 5000ms`,
    expectedResult: `On success, downstream receives accurate payload; on failure, transaction rolls back cleanly with no orphaned data.`,
    priority: 'High',
    testType: 'Integration',
  });

  // 9. Data Consistency Scenarios
  pushCase(`Verify data consistency across UI, database, and audit logs for ${feature}`, {
    testCaseDescription: `Cross-check persisted values, rounding, timestamps, and list/detail views after ${feature}`,
    objective: `Ensure no discrepancy exists between submitted values, stored records, API responses, and UI summaries.`,
    testSteps: [
      `Execute ${feature} with known test data.`,
      `Compare UI confirmation values against API GET response and list-view summary.`,
      `Verify timestamps use consistent UTC/timezone formatting and numeric precision is preserved.`,
    ],
    testData: validFieldData,
    expectedResult: `All views, API payloads, and audit records match 100% with zero precision loss.`,
    priority: 'Medium',
    testType: 'Data Consistency',
  });

  // 10. Concurrency Scenarios
  pushCase(`Verify concurrency & duplicate submission handling in ${feature}`, {
    testCaseDescription: `Trigger rapid double-click and simultaneous updates from two sessions on the same ${feature} record`,
    objective: `Prevent race conditions, duplicate records, or lost updates under concurrent load.`,
    testSteps: [
      `Double-click the submit button rapidly within 200ms.`,
      `Open the same record in two separate browser sessions (User A and User B).`,
      `Submit conflicting updates simultaneously and inspect resulting state.`,
    ],
    testData: `2 concurrent requests with identical/conflicting payloads`,
    expectedResult: `Idempotency/debouncing prevents duplicate creation; optimistic locking detects stale version (HTTP 409) without silent overwrite.`,
    priority: 'Critical',
    testType: 'Concurrency',
  });

  // 11. Regression Scenarios
  pushCase(`Verify regression impact of ${feature} on adjacent workflows`, {
    testCaseDescription: `Confirm existing core journeys remain unaffected after ${feature} changes`,
    objective: `Protect critical baseline functionality, search/filtering, notifications, and reporting linked to ${feature}.`,
    testSteps: [
      `Execute ${feature} and verify existing search/filter/export views still include the record.`,
      `Run smoke checks on adjacent modules sharing the same data model.`,
      `Verify backward compatibility for existing records created prior to this change.`,
    ],
    testData: `Legacy record + newly created ${feature} record`,
    expectedResult: `All legacy records and adjacent workflows continue operating without regression.`,
    priority: 'Medium',
    testType: 'Regression',
  });

  return cases;
}

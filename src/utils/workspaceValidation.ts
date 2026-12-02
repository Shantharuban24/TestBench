import { WorkspaceBundle } from '../types/qa';

const MAX_WORKSPACE_BYTES = 5 * 1024 * 1024; // 5 MB

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isString(val: unknown): val is string {
  return typeof val === 'string';
}

export interface WorkspaceValidationResult {
  valid: boolean;
  bundle?: WorkspaceBundle;
  error?: string;
}

export function validateWorkspaceJson(
  rawText: string,
  byteLength: number = rawText.length
): WorkspaceValidationResult {
  if (byteLength > MAX_WORKSPACE_BYTES) {
    return { valid: false, error: 'File exceeds 5 MB workspace limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'Malformed JSON syntax.' };
  }

  if (!isPlainObject(parsed)) {
    return { valid: false, error: 'Workspace root must be a JSON object.' };
  }

  if (parsed.version !== undefined && typeof parsed.version !== 'number') {
    return { valid: false, error: 'Invalid workspace version field.' };
  }

  const hasAnySection =
    Array.isArray(parsed.suites) ||
    Array.isArray(parsed.testCases) ||
    Array.isArray(parsed.riskFeatures) ||
    Array.isArray(parsed.requirements) ||
    Array.isArray(parsed.rtmLinks);

  if (!hasAnySection) {
    return { valid: false, error: 'Workspace JSON contains no recognized TestBench sections.' };
  }

  if (parsed.suites !== undefined) {
    if (!Array.isArray(parsed.suites)) {
      return { valid: false, error: 'Invalid "suites" array.' };
    }
    for (const s of parsed.suites) {
      if (!isPlainObject(s) || !isString(s.id) || !isString(s.name)) {
        return { valid: false, error: 'Each suite must include string "id" and "name".' };
      }
    }
  }

  if (parsed.testCases !== undefined) {
    if (!Array.isArray(parsed.testCases)) {
      return { valid: false, error: 'Invalid "testCases" array.' };
    }
    for (const tc of parsed.testCases) {
      if (
        !isPlainObject(tc) ||
        !isString(tc.id) ||
        !isString(tc.testCaseId) ||
        !isString(tc.testCaseDescription) ||
        !Array.isArray(tc.testSteps) ||
        !tc.testSteps.every(isString)
      ) {
        return {
          valid: false,
          error: 'Each test case must include id, testCaseId, testCaseDescription, and string[] testSteps.',
        };
      }
    }
  }

  if (parsed.requirements !== undefined) {
    if (!Array.isArray(parsed.requirements)) {
      return { valid: false, error: 'Invalid "requirements" array.' };
    }
    for (const r of parsed.requirements) {
      if (!isPlainObject(r) || !isString(r.id) || !isString(r.reqId) || !isString(r.title)) {
        return { valid: false, error: 'Each requirement must include id, reqId, and title.' };
      }
    }
  }

  if (parsed.riskFeatures !== undefined) {
    if (!Array.isArray(parsed.riskFeatures)) {
      return { valid: false, error: 'Invalid "riskFeatures" array.' };
    }
    for (const f of parsed.riskFeatures) {
      if (!isPlainObject(f) || !isString(f.id) || !isString(f.featureName)) {
        return { valid: false, error: 'Each risk feature must include id and featureName.' };
      }
    }
  }

  if (parsed.rtmLinks !== undefined) {
    if (!Array.isArray(parsed.rtmLinks)) {
      return { valid: false, error: 'Invalid "rtmLinks" array.' };
    }
    for (const l of parsed.rtmLinks) {
      if (!isPlainObject(l) || !isString(l.id) || !isString(l.reqId) || !isString(l.testCaseId)) {
        return { valid: false, error: 'Each RTM link must include id, reqId, and testCaseId.' };
      }
    }
  }

  return { valid: true, bundle: parsed as unknown as WorkspaceBundle };
}

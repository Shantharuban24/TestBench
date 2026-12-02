import { ApiRequestSpec, ApiTestIdea } from '../types/qa';

export interface JsonValidationResult {
  valid: boolean;
  formatted?: string;
  error?: string;
  parsedKeys: string[];
}

export function validateAndFormatJson(raw: string): JsonValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, formatted: '', parsedKeys: [] };
  }
  try {
    const parsed = JSON.parse(trimmed);
    const keys =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? Object.keys(parsed)
        : [];
    return {
      valid: true,
      formatted: JSON.stringify(parsed, null, 2),
      parsedKeys: keys,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax',
      parsedKeys: [],
    };
  }
}

export function buildFullUrl(spec: ApiRequestSpec): string {
  const base = spec.endpointUrl.trim() || 'https://api.example.com/v1/resource';
  const enabledParams = spec.queryParams.filter((p) => p.enabled && p.key.trim());
  if (enabledParams.length === 0) return base;
  const qs = enabledParams
    .map((p) => `${encodeURIComponent(p.key.trim())}=${encodeURIComponent(p.value)}`)
    .join('&');
  return base.includes('?') ? `${base}&${qs}` : `${base}?${qs}`;
}

export function buildSafeCurlSnippet(spec: ApiRequestSpec): string {
  const url = buildFullUrl(spec);
  const lines = [`curl -X ${spec.method} "${url}"`];
  spec.headers
    .filter((h) => h.enabled && h.key.trim())
    .forEach((h) => {
      const isSecret = /auth|token|key|secret/i.test(h.key);
      const val = isSecret ? '<REDACTED_CREDENTIAL>' : h.value;
      lines.push(`  -H "${h.key.trim()}: ${val}"`);
    });

  if (spec.authType === 'Bearer Token') {
    lines.push(`  -H "Authorization: Bearer <YOUR_TOKEN>"`);
  } else if (spec.authType === 'API Key') {
    lines.push(`  -H "X-API-Key: <YOUR_API_KEY>"`);
  } else if (spec.authType === 'Basic Auth') {
    lines.push(`  -H "Authorization: Basic <BASE64_CREDENTIALS>"`);
  }

  if (['POST', 'PUT', 'PATCH'].includes(spec.method) && spec.payloadJson.trim()) {
    lines.push(`  -d '${spec.payloadJson.trim()}'`);
  }
  return lines.join(' \\\n');
}

export function generateApiTestIdeas(spec: ApiRequestSpec): ApiTestIdea[] {
  const jsonInfo = validateAndFormatJson(spec.payloadJson);
  const keys = jsonInfo.parsedKeys;
  const primaryField = keys[0] || 'primaryField';
  const hasBody = ['POST', 'PUT', 'PATCH'].includes(spec.method);
  const url = spec.endpointUrl.trim() || '/v1/resource';
  const sla = spec.responseSlaMs || 500;
  const headerKeys = spec.headers.filter((h) => h.enabled && h.key.trim()).map((h) => h.key.trim());
  const firstHeader = headerKeys[0] || 'Content-Type';

  const ideas: ApiTestIdea[] = [
    {
      id: 'api-1',
      category: 'Missing Mandatory Headers',
      title: `Omit required header "${firstHeader}"`,
      priority: 'High',
      requestMutation: `Remove "${firstHeader}" (and Authorization if required) from ${spec.method} ${url}`,
      expectedStatus: '400 Bad Request / 401 Unauthorized',
      validationPoint: 'API rejects request with clear header validation error rather than 500.',
    },
    {
      id: 'api-2',
      category: 'Invalid Authentication',
      title: `Send malformed or wrong-role ${spec.authType === 'None' ? 'credentials' : spec.authType}`,
      priority: 'Critical',
      requestMutation: `Set Authorization header to an invalid/tampered credential or lower-privilege user token`,
      expectedStatus: '401 Unauthorized / 403 Forbidden',
      validationPoint: 'Zero data leakage in error body; WWW-Authenticate or standard error schema returned.',
    },
    {
      id: 'api-3',
      category: 'Expired Tokens',
      title: 'Replay request with an expired JWT / API token',
      priority: 'Critical',
      requestMutation: `Use a token with exp claim in the past (e.g., -5 minutes)`,
      expectedStatus: '401 Unauthorized',
      validationPoint: 'Token expiry is strictly enforced; clock skew tolerance does not exceed policy.',
    },
    {
      id: 'api-4',
      category: 'Missing Fields',
      title: hasBody ? `Omit mandatory payload field "${primaryField}"` : 'Omit mandatory query/path parameter',
      priority: 'High',
      requestMutation: hasBody
        ? `Remove "${primaryField}" key completely from JSON request body`
        : `Omit required query parameter from ${url}`,
      expectedStatus: '400 Bad Request / 422 Unprocessable Entity',
      validationPoint: `Error response explicitly identifies missing field "${primaryField}".`,
    },
    {
      id: 'api-5',
      category: 'Null Values',
      title: `Send explicit null for "${primaryField}"`,
      priority: 'High',
      requestMutation: hasBody
        ? `Set { "${primaryField}": null } in JSON body`
        : `Pass ?${primaryField}=null or empty param`,
      expectedStatus: '400 Bad Request / 422 Unprocessable Entity',
      validationPoint: 'Server distinguishes null from omitted field and avoids NullPointerException (500).',
    },
    {
      id: 'api-6',
      category: 'Empty Strings',
      title: `Send empty string "" and whitespace-only "   " for "${primaryField}"`,
      priority: 'Medium',
      requestMutation: `Set "${primaryField}" to "" and then "   "`,
      expectedStatus: '400 Bad Request / 422 Unprocessable Entity',
      validationPoint: 'Whitespace trimming occurs before length validation; empty values are rejected.',
    },
    {
      id: 'api-7',
      category: 'Invalid Data Types',
      title: `Pass mismatched JSON type for "${primaryField}"`,
      priority: 'High',
      requestMutation: `Pass array [], boolean true, or numeric/string mismatch for "${primaryField}"`,
      expectedStatus: '400 Bad Request',
      validationPoint: 'Strict schema deserialization rejects type coercion surprises.',
    },
    {
      id: 'api-8',
      category: 'Invalid JSON',
      title: 'Send syntactically malformed JSON payload',
      priority: 'High',
      requestMutation: `Send truncated JSON { "${primaryField}": "val" (missing closing brace) or trailing comma`,
      expectedStatus: '400 Bad Request',
      validationPoint: 'Parser error is caught cleanly with a generic client error (no stack trace exposed).',
    },
    {
      id: 'api-9',
      category: 'Duplicate Requests',
      title: 'Send identical concurrent/repeated requests (Idempotency check)',
      priority: 'Critical',
      requestMutation: `Fire 2 identical ${spec.method} requests back-to-back within 100ms`,
      expectedStatus: spec.method === 'POST' ? '201 + 409 Conflict (or idempotent 200)' : '200 OK (idempotent)',
      validationPoint: 'No duplicate records or double charges created; idempotency key honored if supported.',
    },
    {
      id: 'api-10',
      category: 'Invalid Resource IDs',
      title: 'Request non-existent, negative, or malformed resource ID',
      priority: 'High',
      requestMutation: `Replace path/query ID with 999999999, -1, "invalid-uuid", or another tenant's ID (IDOR check)`,
      expectedStatus: '404 Not Found / 400 Bad Request / 403 Forbidden',
      validationPoint: 'Cross-tenant IDs never leak existence or data; malformed IDs return 400/404.',
    },
    {
      id: 'api-11',
      category: 'Unsupported HTTP Methods',
      title: `Send unsupported HTTP method instead of ${spec.method}`,
      priority: 'Medium',
      requestMutation: `Send ${spec.method === 'GET' ? 'DELETE' : 'TRACE'} or PATCH to ${url}`,
      expectedStatus: '405 Method Not Allowed',
      validationPoint: 'Response returns 405 with accurate Allow header.',
    },
    {
      id: 'api-12',
      category: 'Incorrect Content Types',
      title: 'Send Content-Type: text/plain or application/xml',
      priority: 'Medium',
      requestMutation: `Change Content-Type header to text/plain while sending JSON body`,
      expectedStatus: '415 Unsupported Media Type',
      validationPoint: 'Server rejects unsupported media type instead of attempting blind parsing.',
    },
    {
      id: 'api-13',
      category: 'Boundary Values',
      title: 'Test min/max numeric limits, string lengths, and pagination caps',
      priority: 'High',
      requestMutation: `Send 0, -1, MAX_INT, 10,000-char string, or pageSize=10000`,
      expectedStatus: '200/201 for valid bounds; 400/422 for out-of-bounds',
      validationPoint: 'Integer overflow, truncation, and unbounded query OOM are prevented.',
    },
    {
      id: 'api-14',
      category: 'Unexpected Response Structures',
      title: 'Validate response schema, extra fields, and error envelope consistency',
      priority: 'Medium',
      requestMutation: `Inspect response JSON against contract for ${spec.expectedStatus} and 4xx error responses`,
      expectedStatus: `${spec.expectedStatus} (and consistent 4xx error schema)`,
      validationPoint: 'No unexpected internal fields (e.g., passwordHash, stackTrace); Content-Type is application/json.',
    },
    {
      id: 'api-15',
      category: 'Response Time Expectations',
      title: `Verify p95 latency stays within ${sla}ms SLA`,
      priority: 'Medium',
      requestMutation: `Measure response time across 10 sequential + 10 concurrent ${spec.method} calls`,
      expectedStatus: `${spec.expectedStatus} within <= ${sla}ms`,
      validationPoint: `Response completes under ${sla}ms without connection pool exhaustion or N+1 query spikes.`,
    },
  ];

  return ideas;
}

import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Wand2,
  Play,
  Copy,
  Check,
  AlertTriangle,
  Download,
  CheckSquare,
  Square,
} from 'lucide-react';
import {
  ApiRequestSpec,
  AuthType,
  HttpMethod,
  KeyValuePair,
  ValidationCheckItem,
} from '../types/qa';
import {
  buildFullUrl,
  buildSafeCurlSnippet,
  generateApiTestIdeas,
  validateAndFormatJson,
} from '../engines/apiTestEngine';
import { API_SPEC_PRESETS } from '../data/presets';
import { copyToClipboard, downloadFile, slugify } from '../utils/export';
import { PriorityBadge } from './Badge';

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const AUTH_TYPES: AuthType[] = ['None', 'Bearer Token', 'API Key', 'Basic Auth'];

const DEFAULT_CHECKLIST: ValidationCheckItem[] = [
  { id: 'c1', label: 'HTTP Status Code matches expected contract', checked: true },
  { id: 'c2', label: 'Content-Type header is application/json; charset=utf-8', checked: true },
  { id: 'c3', label: 'Response schema matches OpenAPI / JSON Schema (types & required keys)', checked: true },
  { id: 'c4', label: 'No sensitive fields (tokens, passwords, internal stack traces) leaked', checked: true },
  { id: 'c5', label: 'Response latency is within p95 SLA threshold', checked: false },
  { id: 'c6', label: 'Idempotency / Correlation-ID header echoed in response headers', checked: false },
];

export const ApiTestDesigner: React.FC = () => {
  const [spec, setSpec] = useState<ApiRequestSpec>(API_SPEC_PRESETS[0].data);
  const [checklist, setChecklist] = useState<ValidationCheckItem[]>(DEFAULT_CHECKLIST);
  const [newCheckLabel, setNewCheckLabel] = useState('');
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [liveResult, setLiveResult] = useState<{
    status?: number;
    durationMs?: number;
    body?: string;
    error?: string;
  } | null>(null);
  const [running, setRunning] = useState(false);

  const jsonValidation = useMemo(
    () => validateAndFormatJson(spec.payloadJson),
    [spec.payloadJson]
  );

  const apiTestIdeas = useMemo(() => generateApiTestIdeas(spec), [spec]);
  const fullUrl = useMemo(() => buildFullUrl(spec), [spec]);
  const curlSnippet = useMemo(() => buildSafeCurlSnippet(spec), [spec]);

  const handleFormatJson = () => {
    if (jsonValidation.valid && jsonValidation.formatted !== undefined) {
      setSpec({ ...spec, payloadJson: jsonValidation.formatted });
    }
  };

  const updateKvList = (
    field: 'headers' | 'queryParams',
    id: string,
    patch: Partial<KeyValuePair>
  ) => {
    setSpec({
      ...spec,
      [field]: spec[field].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const addKvItem = (field: 'headers' | 'queryParams') => {
    setSpec({
      ...spec,
      [field]: [
        ...spec[field],
        { id: `${field}-${Date.now()}`, key: '', value: '', enabled: true },
      ],
    });
  };

  const removeKvItem = (field: 'headers' | 'queryParams', id: string) => {
    setSpec({
      ...spec,
      [field]: spec[field].filter((item) => item.id !== id),
    });
  };

  const handleCopyCurl = async () => {
    const ok = await copyToClipboard(curlSnippet);
    if (ok) {
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1500);
    }
  };

  const handleTryLiveRequest = async () => {
    setRunning(true);
    setLiveResult(null);
    const start = performance.now();
    try {
      const headersObj: Record<string, string> = {};
      spec.headers
        .filter((h) => h.enabled && h.key.trim())
        .forEach((h) => {
          headersObj[h.key.trim()] = h.value;
        });

      const init: RequestInit = {
        method: spec.method,
        headers: headersObj,
      };
      if (['POST', 'PUT', 'PATCH'].includes(spec.method) && spec.payloadJson.trim()) {
        init.body = spec.payloadJson;
      }

      const res = await fetch(fullUrl, init);
      const durationMs = Math.round(performance.now() - start);
      const text = await res.text();
      setLiveResult({
        status: res.status,
        durationMs,
        body: text.slice(0, 3000),
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      setLiveResult({
        durationMs,
        error:
          err instanceof Error
            ? `${err.message}. Note: Browser CORS policies block cross-origin requests to APIs that do not return Access-Control-Allow-Origin.`
            : 'Request failed due to network or CORS restriction.',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleExportPlan = () => {
    const md = [
      `# API Test Plan: ${spec.name || spec.endpointUrl}`,
      `- **Method:** ${spec.method}`,
      `- **Endpoint:** ${fullUrl}`,
      `- **Auth Type:** ${spec.authType}`,
      `- **Expected Status:** ${spec.expectedStatus}`,
      `- **Latency SLA:** <= ${spec.responseSlaMs}ms`,
      '',
      `## Safe cURL Template`,
      '```bash',
      curlSnippet,
      '```',
      '',
      `## Response Validation Checklist`,
      ...checklist.map((c) => `- [${c.checked ? 'x' : ' '}] ${c.label}`),
      '',
      `## Generated Negative & Edge Test Cases (${apiTestIdeas.length})`,
      ...apiTestIdeas.map(
        (idea, idx) =>
          `### ${idx + 1}. [${idea.priority}] ${idea.category} — ${idea.title}\n- **Mutation:** ${idea.requestMutation}\n- **Expected Status:** ${idea.expectedStatus}\n- **Validation:** ${idea.validationPoint}`
      ),
    ].join('\n');
    downloadFile(`${slugify(spec.name || 'api-test-plan')}.md`, md, 'text/markdown');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            API Test Designer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Design REST contracts, validate JSON payloads, and generate 15 categories of API negative tests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {API_SPEC_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setSpec(p.data);
                setLiveResult(null);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-500/60"
            >
              Preset: {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Request Builder */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4">
        <div className="grid md:grid-cols-12 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Method
            </label>
            <select
              value={spec.method}
              onChange={(e) => setSpec({ ...spec, method: e.target.value as HttpMethod })}
              className="w-full px-3 py-2 text-sm font-mono font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {HTTP_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-7">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Endpoint URL
            </label>
            <input
              value={spec.endpointUrl}
              onChange={(e) => setSpec({ ...spec, endpointUrl: e.target.value })}
              placeholder="https://api.example.com/v1/orders"
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Auth Type
            </label>
            <select
              value={spec.authType}
              onChange={(e) => setSpec({ ...spec, authType: e.target.value as AuthType })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {AUTH_TYPES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Test Case Name
            </label>
            <input
              value={spec.name}
              onChange={(e) => setSpec({ ...spec, name: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Expected HTTP Status
            </label>
            <input
              type="number"
              value={spec.expectedStatus}
              onChange={(e) => setSpec({ ...spec, expectedStatus: Number(e.target.value) || 200 })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Response SLA (ms)
            </label>
            <input
              type="number"
              value={spec.responseSlaMs}
              onChange={(e) => setSpec({ ...spec, responseSlaMs: Number(e.target.value) || 500 })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
          </div>
        </div>

        {/* Headers & Query Params */}
        <div className="grid lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wider text-slate-500">Headers</span>
              <button
                type="button"
                onClick={() => addKvItem('headers')}
                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Header
              </button>
            </div>
            {spec.headers.map((h) => (
              <div key={h.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={h.enabled}
                  onChange={(e) => updateKvList('headers', h.id, { enabled: e.target.checked })}
                />
                <input
                  value={h.key}
                  onChange={(e) => updateKvList('headers', h.id, { key: e.target.value })}
                  placeholder="Header key"
                  className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
                <input
                  value={h.value}
                  onChange={(e) => updateKvList('headers', h.id, { value: e.target.value })}
                  placeholder="Value"
                  className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeKvItem('headers', h.id)}
                  className="p-1 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wider text-slate-500">
                Query Parameters
              </span>
              <button
                type="button"
                onClick={() => addKvItem('queryParams')}
                className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Param
              </button>
            </div>
            {spec.queryParams.map((q) => (
              <div key={q.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={q.enabled}
                  onChange={(e) => updateKvList('queryParams', q.id, { enabled: e.target.checked })}
                />
                <input
                  value={q.key}
                  onChange={(e) => updateKvList('queryParams', q.id, { key: e.target.value })}
                  placeholder="Param key"
                  className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
                <input
                  value={q.value}
                  onChange={(e) => updateKvList('queryParams', q.id, { value: e.target.value })}
                  placeholder="Value"
                  className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeKvItem('queryParams', q.id)}
                  className="p-1 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* JSON Payload */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              JSON Request Payload
            </label>
            <div className="flex items-center gap-2">
              {spec.payloadJson.trim() && (
                <span
                  className={`text-xs font-medium ${
                    jsonValidation.valid ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {jsonValidation.valid ? 'Valid JSON' : `Invalid JSON: ${jsonValidation.error}`}
                </span>
              )}
              <button
                type="button"
                onClick={handleFormatJson}
                disabled={!jsonValidation.valid}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 hover:border-emerald-500 disabled:opacity-40"
              >
                <Wand2 className="w-3 h-3" /> Format JSON
              </button>
            </div>
          </div>
          <textarea
            rows={6}
            value={spec.payloadJson}
            onChange={(e) => setSpec({ ...spec, payloadJson: e.target.value })}
            placeholder='{"customerId": "cust_101", "items": []}'
            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        {/* Safe Execution & cURL */}
        <div className="p-3.5 rounded-lg border border-amber-500/25 bg-amber-500/5 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300 max-w-2xl">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              <strong>Client-Side Execution Notice:</strong> Browser requests are subject to target
              CORS headers. Never enter production API keys or secrets in client-side tools.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTryLiveRequest}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700"
            >
              <Play className="w-3.5 h-3.5" /> {running ? 'Sending...' : 'Send Browser Request'}
            </button>
            <button
              type="button"
              onClick={handleExportPlan}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
            >
              <Download className="w-3.5 h-3.5" /> Export API Plan
            </button>
          </div>
        </div>

        {liveResult && (
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono space-y-1">
            {liveResult.error ? (
              <div className="text-rose-500">Error ({liveResult.durationMs}ms): {liveResult.error}</div>
            ) : (
              <>
                <div className="text-emerald-500">
                  HTTP {liveResult.status} ({liveResult.durationMs}ms)
                </div>
                <pre className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 max-h-40 overflow-y-auto">
                  {liveResult.body || '(empty body)'}
                </pre>
              </>
            )}
          </div>
        )}

        {/* Safe cURL + Validation Checklist */}
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sanitized cURL Preview (Credentials Redacted)
              </span>
              <button
                type="button"
                onClick={handleCopyCurl}
                className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"
              >
                {copiedCurl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCurl ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="text-[11px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap overflow-x-auto">
              {curlSnippet}
            </pre>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              Response Validation Checklist
            </span>
            <div className="space-y-1.5">
              {checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setChecklist((prev) =>
                      prev.map((c) => (c.id === item.id ? { ...c, checked: !c.checked } : c))
                    )
                  }
                  className="flex items-center gap-2 text-left text-xs text-slate-700 dark:text-slate-300 hover:text-emerald-500 w-full"
                >
                  {item.checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                value={newCheckLabel}
                onChange={(e) => setNewCheckLabel(e.target.value)}
                placeholder="Add custom assertion..."
                className="flex-1 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCheckLabel.trim()) return;
                  setChecklist((prev) => [
                    ...prev,
                    { id: `chk-${Date.now()}`, label: newCheckLabel.trim(), checked: false },
                  ]);
                  setNewCheckLabel('');
                }}
                className="px-2.5 py-1 text-xs rounded bg-slate-800 text-white hover:bg-slate-700"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Generated 15 API Test Ideas */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Auto-Generated API Negative &amp; Resilience Test Matrix ({apiTestIdeas.length} Categories)
        </h2>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {apiTestIdeas.map((idea) => (
            <div
              key={idea.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {idea.category}
                </span>
                <PriorityBadge priority={idea.priority} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">{idea.title}</h3>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>Mutation:</strong> {idea.requestMutation}
              </p>
              <p className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                Expected: {idea.expectedStatus}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                <strong>Assert:</strong> {idea.validationPoint}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

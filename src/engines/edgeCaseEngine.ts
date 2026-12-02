import { EdgeCaseCategory, EdgeCaseDimension, EdgeCaseIdea, Priority } from '../types/qa';

interface DimensionTemplate {
  dimension: EdgeCaseDimension;
  category: EdgeCaseCategory;
  baseRisk: Priority;
  scenario: (ctx: string) => string;
  howToTest: (ctx: string) => string;
  failureMode: string;
  boostKeywords?: RegExp;
}

const EDGE_CASE_TEMPLATES: DimensionTemplate[] = [
  {
    dimension: 'Missing data',
    category: 'Input & Data Integrity',
    baseRisk: 'High',
    scenario: (ctx) => `Omit optional and conditionally required fields during ${ctx}.`,
    howToTest: () => `Remove keys from API payload or leave dependent UI sections unpopulated before submitting.`,
    failureMode: 'Unhandled undefined/KeyError crashes or silent default fallback corrupting business records.',
  },
  {
    dimension: 'Null values',
    category: 'Input & Data Integrity',
    baseRisk: 'High',
    scenario: (ctx) => `Inject explicit null values for nested objects and primitive fields in ${ctx}.`,
    howToTest: () => `Send {"field": null} via API or clear pre-populated database fields and re-load the UI.`,
    failureMode: 'NullPointerException / TypeError on .trim() or .toLowerCase() causing HTTP 500 or blank UI.',
  },
  {
    dimension: 'Empty values',
    category: 'Input & Data Integrity',
    baseRisk: 'Medium',
    scenario: (ctx) => `Submit empty strings "", empty arrays [], and whitespace-only "   " in ${ctx}.`,
    howToTest: () => `Enter spaces-only in required inputs and pass [] for collection fields.`,
    failureMode: 'Passes naive truthy/required checks and saves blank records into the database.',
  },
  {
    dimension: 'Special characters',
    category: 'Input & Data Integrity',
    baseRisk: 'High',
    scenario: (ctx) => `Use quotes, HTML tags, SQL/CSV-injection characters (=cmd, ', ", \\, %) in ${ctx}.`,
    howToTest: () => `Input "O'Reilly & Sons <script>alert(1)</script> =1+1" and verify UI, API, and CSV exports.`,
    failureMode: 'XSS rendering, broken JSON/CSV exports, or search query syntax errors.',
  },
  {
    dimension: 'Unicode characters',
    category: 'Input & Data Integrity',
    baseRisk: 'Medium',
    scenario: (ctx) => `Test multi-byte UTF-8, RTL text (Arabic/Hebrew), accents, and 4-byte emojis in ${ctx}.`,
    howToTest: () => `Submit "Zürich-東京-🚀-اختبار" and verify length calculation, storage, and PDF/CSV rendering.`,
    failureMode: 'Character count mismatch (UTF-16 vs UTF-8), mojibake encoding, or DB truncation.',
  },
  {
    dimension: 'Duplicate submissions',
    category: 'Concurrency & State',
    baseRisk: 'Critical',
    scenario: (ctx) => `Replay identical ${ctx} payload twice with and without idempotency keys.`,
    howToTest: () => `Send the same POST request twice via proxy/script or re-submit a cached form POST.`,
    failureMode: 'Duplicate orders, double billing, or duplicate catalog SKUs created.',
    boostKeywords: /(payment|checkout|order|create|submit|vendor|import)/i,
  },
  {
    dimension: 'Rapid repeated clicks',
    category: 'Concurrency & State',
    baseRisk: 'High',
    scenario: (ctx) => `Double/triple-click primary action button rapidly (<200ms) during ${ctx}.`,
    howToTest: () => `Click Submit repeatedly before loading spinner appears, or throttle network to Slow 3G and click.`,
    failureMode: 'Multiple concurrent API calls fired; UI shows success for one while failing or duplicating another.',
  },
  {
    dimension: 'Concurrent updates',
    category: 'Concurrency & State',
    baseRisk: 'Critical',
    scenario: (ctx) => `Two users or tabs edit the exact same entity simultaneously in ${ctx}.`,
    howToTest: () => `Open record in Session A and Session B; save A, then save stale state from B.`,
    failureMode: 'Last-write-wins silently overwrites Session A changes without optimistic locking (ETag/version) warning.',
  },
  {
    dimension: 'Invalid state transitions',
    category: 'Concurrency & State',
    baseRisk: 'Critical',
    scenario: (ctx) => `Attempt out-of-order or terminal state mutations in ${ctx} (e.g. Cancel after Shipped).`,
    howToTest: () => `Replay state-changing API call after record has already moved to a terminal state.`,
    failureMode: 'State machine bypassed; invalid workflow state triggers downstream side effects (e.g., refund after void).',
  },
  {
    dimension: 'Session expiration',
    category: 'Session & Navigation',
    baseRisk: 'High',
    scenario: (ctx) => `Let auth token/session expire while user is mid-flow in ${ctx}, then submit.`,
    howToTest: () => `Clear/expire session cookie or JWT in DevTools while form is filled, then click Submit.`,
    failureMode: 'Unsaved work is lost on hard redirect, or silent 401 leaves UI spinning forever.',
  },
  {
    dimension: 'Network interruption',
    category: 'Session & Navigation',
    baseRisk: 'High',
    scenario: (ctx) => `Drop network connection mid-request or toggle Offline/Online during ${ctx}.`,
    howToTest: () => `Use DevTools Network -> Offline right after clicking Submit, then restore connection and retry.`,
    failureMode: 'Ambiguous state: user retries and creates duplicate because server actually processed the first call.',
  },
  {
    dimension: 'Browser refresh during submission',
    category: 'Session & Navigation',
    baseRisk: 'Medium',
    scenario: (ctx) => `Press F5 / reload browser while ${ctx} request is in-flight or on confirmation screen.`,
    howToTest: () => `Throttle network to Slow 3G, submit, and immediately reload tab.`,
    failureMode: 'Duplicate form re-submission prompt or lost confirmation/tracking state.',
  },
  {
    dimension: 'Back-button navigation',
    category: 'Session & Navigation',
    baseRisk: 'Medium',
    scenario: (ctx) => `Use browser Back button after completing ${ctx} and attempt to re-submit stale page.`,
    howToTest: () => `Complete workflow, click Browser Back, inspect cached form state, and submit again.`,
    failureMode: 'Stale bfcache page allows re-submission of already consumed token/cart/step.',
  },
  {
    dimension: 'Permission changes',
    category: 'Session & Navigation',
    baseRisk: 'High',
    scenario: (ctx) => `Revoke or downgrade user role while user still has ${ctx} open in browser.`,
    howToTest: () => `Admin revokes User A permission in Tab 1; User A clicks privileged action in Tab 2.`,
    failureMode: 'UI still shows enabled button and backend relies only on UI hiding instead of server-side RBAC.',
  },
  {
    dimension: 'Large data volumes',
    category: 'Scale & Boundaries',
    baseRisk: 'High',
    scenario: (ctx) => `Load or process 10,000+ rows, huge payloads, or deep pagination in ${ctx}.`,
    howToTest: () => `Import/query dataset with 10k+ items; test page 500, export all, and long text blobs.`,
    failureMode: 'Browser tab freeze, API gateway 504 timeout, or memory spike during serialization.',
    boostKeywords: /(catalog|bulk|import|export|list|search|report|sku)/i,
  },
  {
    dimension: 'Maximum and minimum limits',
    category: 'Scale & Boundaries',
    baseRisk: 'High',
    scenario: (ctx) => `Probe exact min/max boundaries (0, 1, max-1, max, max+1) for all limits in ${ctx}.`,
    howToTest: () => `Test 0 items, 1 item, exact max field length, and max+1 across UI and API.`,
    failureMode: 'Off-by-one errors (< vs <=) or inconsistent limits between frontend validation and DB column.',
  },
  {
    dimension: 'Decimal precision',
    category: 'Scale & Boundaries',
    baseRisk: 'Critical',
    scenario: (ctx) => `Test floating-point arithmetic, tax/discount rounding, and 0.001 / 0.1+0.2 cases in ${ctx}.`,
    howToTest: () => `Apply percentage discounts on odd amounts (e.g., 19.99 * 15%) across multiple line items.`,
    failureMode: 'Penny discrepancy between line-item sum and order total due to IEEE-754 float math.',
    boostKeywords: /(price|tax|discount|payment|currency|total|invoice|cart)/i,
  },
  {
    dimension: 'Negative quantities',
    category: 'Scale & Boundaries',
    baseRisk: 'Critical',
    scenario: (ctx) => `Attempt negative numbers (-1, -999) in quantity, price, or offset fields in ${ctx}.`,
    howToTest: () => `Bypass HTML min="1" via DevTools or API and send negative quantity/discount.`,
    failureMode: 'Negative quantity reduces cart total or credits user balance instead of charging.',
    boostKeywords: /(qty|quantity|cart|order|stock|inventory|price|discount)/i,
  },
  {
    dimension: 'Dependency failures',
    category: 'Integrations & Resilience',
    baseRisk: 'Critical',
    scenario: (ctx) => `Simulate 503/504/malformed response from downstream service (payment, ERP, webhook) in ${ctx}.`,
    howToTest: (ctx) => `Mock downstream dependency timeout or error in staging/proxy and trigger ${ctx}.`,
    failureMode: 'Unhandled exception leaves local DB updated while downstream system is out of sync.',
  },
  {
    dimension: 'Partial success scenarios',
    category: 'Integrations & Resilience',
    baseRisk: 'High',
    scenario: (ctx) => `Batch or multi-step ${ctx} succeeds on step 1/N items and fails on step 2/M items.`,
    howToTest: () => `Submit a bulk batch with 3 valid items and 1 invalid item; verify atomicity vs per-item status.`,
    failureMode: 'All-or-nothing vs partial commit ambiguity; user receives generic error without knowing which items succeeded.',
  },
  {
    dimension: 'Data synchronization failures',
    category: 'Integrations & Resilience',
    baseRisk: 'High',
    scenario: (ctx) => `Check eventual consistency lag, stale read-replicas, or webhook out-of-order delivery in ${ctx}.`,
    howToTest: () => `Update entity and immediately query search index/cache; deliver update webhook before create webhook.`,
    failureMode: 'Stale cache serves old state or out-of-order event overwrites newer data.',
  },
  {
    dimension: 'Time zone differences',
    category: 'Localization & Temporal',
    baseRisk: 'Medium',
    scenario: (ctx) => `Execute ${ctx} across UTC, UTC-8, and UTC+5:30 client/server timezones near midnight.`,
    howToTest: () => `Set browser/OS timezone to America/Los_Angeles vs Asia/Kolkata around 23:55 and inspect saved dates.`,
    failureMode: 'Off-by-one-day bug in date-only fields or promo expiry firing hours too early/late.',
  },
  {
    dimension: 'Date and time boundaries',
    category: 'Localization & Temporal',
    baseRisk: 'Medium',
    scenario: (ctx) => `Test leap day (Feb 29), DST transition, month-end (30 vs 31), and year rollover in ${ctx}.`,
    howToTest: () => `Test schedules/filters spanning 2028-02-29, 2026-12-31 23:59:59, and DST clock-change hours.`,
    failureMode: 'Date math breaks on month-end or DST shifts duration by ±1 hour.',
  },
];

export function generateEdgeCases(featureInput: string, contextTags: string[] = []): EdgeCaseIdea[] {
  const ctx = featureInput.trim() || 'the target feature';
  const combinedText = `${ctx} ${contextTags.join(' ')}`;

  return EDGE_CASE_TEMPLATES.map((tpl, index) => {
    let risk: Priority = tpl.baseRisk;
    if (tpl.boostKeywords && tpl.boostKeywords.test(combinedText) && risk === 'High') {
      risk = 'Critical';
    }
    return {
      id: `edge-${index + 1}`,
      dimension: tpl.dimension,
      category: tpl.category,
      risk,
      scenario: tpl.scenario(ctx),
      howToTest: tpl.howToTest(ctx),
      failureMode: tpl.failureMode,
      explored: false,
    };
  });
}

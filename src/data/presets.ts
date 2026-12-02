import {
  ApiRequestSpec,
  BugReportInput,
  RequirementItem,
  RiskFeatureInput,
  TestCaseInput,
  TestSuite,
  TraceabilityLink,
} from '../types/qa';

export const INITIAL_TEST_SUITES: TestSuite[] = [
  {
    id: 'suite-checkout',
    name: 'Checkout & Promo Engine',
    module: 'E-Commerce Core',
    createdAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 'suite-vendor',
    name: 'Vendor Bulk SKU Upload',
    module: 'Vendor Portal',
    createdAt: '2026-12-01T10:30:00Z',
  },
];

export const TEST_CASE_PRESETS: { label: string; data: TestCaseInput }[] = [
  {
    label: 'E-Commerce Promo & Checkout Engine',
    data: {
      featureName: 'Multi-Tier Cart Promo & Checkout Engine',
      featureDescription:
        'Applies tiered coupon codes, loyalty points, and tax recalculation during cart checkout with inventory reservation.',
      businessRequirements:
        'Users can apply one promo code per order.\nLoyalty points can cover up to 50% of subtotal.\nInventory is reserved for 10 minutes upon checkout initiation.',
      preconditions:
        'User is logged in with at least 1 in-stock SKU in cart; active promo campaign exists in catalog.',
      userRoles: 'Guest Shopper, Registered Customer, VIP Member, Store Admin',
      inputFields: 'Promo Code, Loyalty Points, Shipping Zip Code, Payment Amount, Quantity',
      businessRules:
        'Expired or single-use redeemed coupons must be rejected.\nPromo discount cannot reduce order total below $0.00.\nOut-of-stock SKUs must block checkout before payment capture.',
    },
  },
  {
    label: 'Vendor Portal Bulk SKU Upload',
    data: {
      featureName: 'Vendor Portal Bulk Product Catalog Import',
      featureDescription:
        'Allows approved vendors to upload CSV/XLSX product feeds to create or update catalog SKUs, pricing, and stock levels.',
      businessRequirements:
        'Support up to 5,000 SKUs per upload.\nValidate mandatory SKU, Title, Price, and Stock columns.\nGenerate row-level error report for partial failures.',
      preconditions: 'Vendor account is verified and has Catalog Write permission.',
      userRoles: 'Vendor Operator, Vendor Admin, Marketplace Merchandiser',
      inputFields: 'CSV File, SKU Code, Product Title, Unit Price, Stock Quantity, Currency',
      businessRules:
        'Duplicate SKUs within the same file must be flagged.\nNegative unit price or negative stock must be rejected.\nVendors cannot overwrite SKUs owned by another vendor.',
    },
  },
];

export const BUG_REPORT_PRESETS: { label: string; data: BugReportInput }[] = [
  {
    label: 'Double Payment Charge on Rapid Double-Click',
    data: {
      title: 'Checkout submits duplicate payment capture request on rapid double-click of "Place Order"',
      module: 'Checkout & Payment Gateway Integration',
      environment: 'Staging (AWS us-east-1, Chrome 131 / Windows 11)',
      buildVersion: 'v2.14.3-rc2',
      severity: 'Blocker',
      priority: 'P0 - Immediate',
      preconditions: 'Logged-in customer has 2 in-stock items in cart and valid saved card selected.',
      stepsToReproduce:
        '1. Proceed to Checkout Step 3 (Payment Review).\n2. Throttle network to Slow 3G (or click normally twice within 150ms).\n3. Double-click the "Place Order" button.\n4. Observe Network tab and Order History.',
      testData: 'User: qa.buyer01@example.com | SKU: CAT-9081 (Qty: 2) | Total: $149.98',
      expectedResult:
        '"Place Order" button disables immediately on first click and backend enforces idempotency key so only 1 order & 1 charge are created.',
      actualResult:
        'Two concurrent POST /api/v1/orders requests are dispatched; payment gateway captures $149.98 twice and creates 2 separate order IDs.',
      reproducibility: 'Always',
      attachments: 'HAR_double_charge_capture.har, payment_gateway_logs_req_8821.png',
    },
  },
  {
    label: 'Vendor CSV Import Drops Unicode SKUs',
    data: {
      title: 'Vendor bulk catalog CSV import silently truncates UTF-8 characters in Product Title',
      module: 'Vendor Portal — Catalog Ingestion',
      environment: 'UAT (v2.14.1, Edge 130)',
      buildVersion: 'v2.14.1',
      severity: 'Major',
      priority: 'P1 - High',
      preconditions: 'Vendor Admin logged into Vendor Portal -> Bulk Upload.',
      stepsToReproduce:
        '1. Prepare UTF-8 CSV with product title "Café Espresso Maker — Zürich Edition".\n2. Upload CSV via Bulk Catalog Import.\n3. Open imported SKU in Catalog Management.',
      testData: 'SKU: VDR-4410 | Title: "Café Espresso Maker — Zürich Edition" | Price: 299.00',
      expectedResult: 'Product title is stored and displayed with exact UTF-8 characters intact.',
      actualResult: 'Title is stored as "Caf? Espresso Maker ? Z?rich Edition" due to Latin-1 stream decoding.',
      reproducibility: 'Always',
      attachments: 'utf8_sample_feed.csv, catalog_detail_screenshot.png',
    },
  },
];

export const API_SPEC_PRESETS: { label: string; data: ApiRequestSpec }[] = [
  {
    label: 'POST /v1/orders (E-Commerce Order Creation)',
    data: {
      name: 'Create Customer Order',
      method: 'POST',
      endpointUrl: 'https://api.sandbox-commerce.example.com/v1/orders',
      headers: [
        { id: 'h1', key: 'Content-Type', value: 'application/json', enabled: true },
        { id: 'h2', key: 'X-Idempotency-Key', value: 'idem-9f82c1-001', enabled: true },
        { id: 'h3', key: 'X-Correlation-ID', value: 'qa-trace-2026-01', enabled: true },
      ],
      queryParams: [{ id: 'q1', key: 'dryRun', value: 'false', enabled: false }],
      authType: 'Bearer Token',
      authPlaceholder: 'Bearer <SANDBOX_JWT_TOKEN>',
      payloadJson: JSON.stringify(
        {
          customerId: 'cust_10492',
          currency: 'USD',
          promoCode: 'SAVE15',
          items: [
            { sku: 'SKU-1001', quantity: 2, unitPrice: 49.99 },
            { sku: 'SKU-2045', quantity: 1, unitPrice: 25.0 },
          ],
          shippingAddressId: 'addr_882',
        },
        null,
        2
      ),
      expectedStatus: 201,
      responseSlaMs: 450,
    },
  },
  {
    label: 'GET /v1/catalog/products (Catalog Search)',
    data: {
      name: 'Search Product Catalog',
      method: 'GET',
      endpointUrl: 'https://api.sandbox-commerce.example.com/v1/catalog/products',
      headers: [{ id: 'h1', key: 'Accept', value: 'application/json', enabled: true }],
      queryParams: [
        { id: 'q1', key: 'category', value: 'electronics', enabled: true },
        { id: 'q2', key: 'page', value: '1', enabled: true },
        { id: 'q3', key: 'pageSize', value: '25', enabled: true },
      ],
      authType: 'API Key',
      authPlaceholder: 'X-API-Key: <SANDBOX_KEY>',
      payloadJson: '',
      expectedStatus: 200,
      responseSlaMs: 250,
    },
  },
];

export const INITIAL_RISK_FEATURES: RiskFeatureInput[] = [
  {
    id: 'risk-1',
    featureName: 'Payment Capture & Idempotency',
    module: 'Checkout',
    businessImpact: 5,
    failureProbability: 4,
    technicalComplexity: 5,
    integrationDependencies: 5,
    dataSensitivity: 5,
    changeFrequency: 3,
  },
  {
    id: 'risk-2',
    featureName: 'Vendor Bulk SKU CSV Ingestion',
    module: 'Vendor Portal',
    businessImpact: 4,
    failureProbability: 4,
    technicalComplexity: 4,
    integrationDependencies: 3,
    dataSensitivity: 3,
    changeFrequency: 4,
  },
  {
    id: 'risk-3',
    featureName: 'Promo Code & Tax Calculation',
    module: 'Pricing Engine',
    businessImpact: 5,
    failureProbability: 3,
    technicalComplexity: 4,
    integrationDependencies: 3,
    dataSensitivity: 2,
    changeFrequency: 5,
  },
  {
    id: 'risk-4',
    featureName: 'Product Wishlist Sharing',
    module: 'Customer Account',
    businessImpact: 2,
    failureProbability: 2,
    technicalComplexity: 2,
    integrationDependencies: 1,
    dataSensitivity: 2,
    changeFrequency: 2,
  },
];

export const INITIAL_RTM_REQUIREMENTS: RequirementItem[] = [
  {
    id: 'req-1',
    reqId: 'REQ-101',
    title: 'Single Promo Code Per Order Enforcement',
    module: 'Checkout',
    priority: 'High',
    source: 'ECOM-412',
    acceptanceCriteria: 'Applying a second promo code replaces or rejects with clear message; total >= $0.00.',
  },
  {
    id: 'req-2',
    reqId: 'REQ-102',
    title: 'Idempotent Order Submission & Double-Click Guard',
    module: 'Checkout',
    priority: 'Critical',
    source: 'ECOM-418',
    acceptanceCriteria: 'Rapid double-click or duplicate X-Idempotency-Key must never create 2 orders.',
  },
  {
    id: 'req-3',
    reqId: 'REQ-103',
    title: 'Vendor Catalog UTF-8 CSV Validation',
    module: 'Vendor Portal',
    priority: 'High',
    source: 'VDR-209',
    acceptanceCriteria: 'Preserve UTF-8 titles and reject negative price/stock per row.',
  },
  {
    id: 'req-4',
    reqId: 'REQ-104',
    title: 'RBAC Isolation Between Vendors',
    module: 'Vendor Portal',
    priority: 'Critical',
    source: 'SEC-088',
    acceptanceCriteria: 'Vendor A cannot read or overwrite Vendor B SKUs via UI or API.',
  },
];

export const INITIAL_RTM_LINKS: TraceabilityLink[] = [
  {
    id: 'link-1',
    reqId: 'REQ-101',
    testCaseId: 'TC-001',
    testCaseTitle: 'Verify single promo code discount & $0.00 floor',
    testType: 'Positive',
    status: 'Pass',
    defectId: '',
  },
  {
    id: 'link-2',
    reqId: 'REQ-102',
    testCaseId: 'TC-009',
    testCaseTitle: 'Trigger rapid double-click on Place Order',
    testType: 'Concurrency',
    status: 'Fail',
    defectId: 'BUG-402',
  },
  {
    id: 'link-3',
    reqId: 'REQ-103',
    testCaseId: 'TC-014',
    testCaseTitle: 'Upload UTF-8 product titles & negative price rows',
    testType: 'Validation',
    status: 'Fail',
    defectId: 'BUG-409',
  },
];

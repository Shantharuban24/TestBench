export type ModuleId =
  | 'test-cases'
  | 'bug-report'
  | 'api-designer'
  | 'edge-cases'
  | 'risk-engine'
  | 'rtm'
  | 'intelligence';

export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TestCaseType =
  | 'Positive'
  | 'Negative'
  | 'Boundary Value'
  | 'Edge Case'
  | 'Validation'
  | 'Permission & Role-Based'
  | 'Integration'
  | 'Regression'
  | 'State Transition'
  | 'Data Consistency'
  | 'Concurrency';

export interface TestCaseInput {
  featureName: string;
  featureDescription: string;
  businessRequirements: string;
  preconditions: string;
  userRoles: string;
  inputFields: string;
  businessRules: string;
}

export type TestCaseStatus = 'Draft' | 'Ready' | 'Pass' | 'Fail' | 'Blocked';

export interface TestSuite {
  id: string;
  name: string;
  module: string;
  createdAt: string;
}

export interface GeneratedTestCase {
  id: string;
  suiteId: string;
  scenarioId: string;
  scenarioDescription: string;
  testCaseId: string;
  testCaseDescription: string;
  objective: string;
  preconditions: string;
  testSteps: string[];
  testData: string;
  expectedResult: string;
  priority: Priority;
  testType: TestCaseType;
  status: TestCaseStatus;
  tags: string[];
  assignee: string;
  actualResult?: string;
  defectId?: string;
  executedAt?: string;
}

export type BugSeverity = 'Blocker' | 'Critical' | 'Major' | 'Minor' | 'Trivial';
export type BugPriority = 'P0 - Immediate' | 'P1 - High' | 'P2 - Medium' | 'P3 - Low';
export type Reproducibility = 'Always' | 'Intermittent' | 'Once' | 'Unable to Reproduce';

export interface BugReportInput {
  title: string;
  module: string;
  environment: string;
  buildVersion: string;
  severity: BugSeverity;
  priority: BugPriority;
  preconditions: string;
  stepsToReproduce: string;
  testData: string;
  expectedResult: string;
  actualResult: string;
  reproducibility: Reproducibility;
  attachments: string;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type AuthType = 'None' | 'Bearer Token' | 'API Key' | 'Basic Auth';

export interface KeyValuePair {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface ApiRequestSpec {
  name: string;
  method: HttpMethod;
  endpointUrl: string;
  headers: KeyValuePair[];
  queryParams: KeyValuePair[];
  authType: AuthType;
  authPlaceholder: string;
  payloadJson: string;
  expectedStatus: number;
  responseSlaMs: number;
}

export interface ApiTestIdea {
  id: string;
  category:
    | 'Missing Mandatory Headers'
    | 'Invalid Authentication'
    | 'Expired Tokens'
    | 'Missing Fields'
    | 'Null Values'
    | 'Empty Strings'
    | 'Invalid Data Types'
    | 'Invalid JSON'
    | 'Duplicate Requests'
    | 'Invalid Resource IDs'
    | 'Unsupported HTTP Methods'
    | 'Incorrect Content Types'
    | 'Boundary Values'
    | 'Unexpected Response Structures'
    | 'Response Time Expectations';
  title: string;
  priority: Priority;
  requestMutation: string;
  expectedStatus: string;
  validationPoint: string;
}

export interface ValidationCheckItem {
  id: string;
  label: string;
  checked: boolean;
}

export type EdgeCaseCategory =
  | 'Input & Data Integrity'
  | 'Concurrency & State'
  | 'Session & Navigation'
  | 'Scale & Boundaries'
  | 'Integrations & Resilience'
  | 'Localization & Temporal';

export type EdgeCaseDimension =
  | 'Missing data'
  | 'Null values'
  | 'Empty values'
  | 'Special characters'
  | 'Unicode characters'
  | 'Duplicate submissions'
  | 'Rapid repeated clicks'
  | 'Concurrent updates'
  | 'Session expiration'
  | 'Network interruption'
  | 'Browser refresh during submission'
  | 'Back-button navigation'
  | 'Permission changes'
  | 'Invalid state transitions'
  | 'Large data volumes'
  | 'Time zone differences'
  | 'Date and time boundaries'
  | 'Decimal precision'
  | 'Negative quantities'
  | 'Maximum and minimum limits'
  | 'Dependency failures'
  | 'Partial success scenarios'
  | 'Data synchronization failures';

export interface EdgeCaseIdea {
  id: string;
  dimension: EdgeCaseDimension;
  category: EdgeCaseCategory;
  risk: Priority;
  scenario: string;
  howToTest: string;
  failureMode: string;
  explored: boolean;
}

export interface RiskFeatureInput {
  id: string;
  featureName: string;
  module: string;
  businessImpact: number; // 1-5
  failureProbability: number; // 1-5
  technicalComplexity: number; // 1-5
  integrationDependencies: number; // 1-5
  dataSensitivity: number; // 1-5
  changeFrequency: number; // 1-5
}

export interface EvaluatedRiskFeature extends RiskFeatureInput {
  riskScore: number; // 0-100
  riskLevel: Priority;
  recommendations: string[];
  suggestedTestDepth: string;
}

export type ExecutionStatus = 'Pass' | 'Fail' | 'Blocked' | 'Not Run';

export interface RequirementItem {
  id: string;
  reqId: string;
  title: string;
  module: string;
  priority: Priority;
  source: string;
  acceptanceCriteria: string;
}

export interface TraceabilityLink {
  id: string;
  reqId: string;
  sourceTestId?: string;
  testCaseId: string;
  testCaseTitle: string;
  testType: TestCaseType | string;
  status: ExecutionStatus;
  defectId: string;
}

export interface WorkspaceBundle {
  version: 1;
  exportedAt: string;
  suites: TestSuite[];
  testCases: GeneratedTestCase[];
  riskFeatures: RiskFeatureInput[];
  requirements: RequirementItem[];
  rtmLinks: TraceabilityLink[];
}

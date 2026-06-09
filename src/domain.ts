export type Severity = "info" | "warning" | "critical";

export type SignalKind = "alert" | "metric" | "log" | "deploy" | "runbook";

export interface Incident {
  id: string;
  title: string;
  startedAt: string;
  affectedService: string;
  symptoms: string[];
  customerImpact: string;
  declaredBy: string;
}

export interface ServiceProfile {
  id: string;
  ownerTeam: string;
  dependencies: string[];
  runbooks: string[];
  enabledTools: string[];
  escalationChannel: string;
}

export interface Signal {
  id: string;
  kind: SignalKind;
  service: string;
  severity: Severity;
  timestamp: string;
  summary: string;
  details: Record<string, string | number | boolean>;
}

export interface ToolResponse {
  tool: string;
  status: "ok" | "missing" | "degraded";
  signals: Signal[];
  notes: string[];
}

export interface IntegrationTool {
  name: string;
  description: string;
  query(incident: Incident, service: ServiceProfile): ToolResponse;
}

export interface TriageFinding {
  service: string;
  severity: Severity;
  confidence: number;
  summary: string;
  supportingSignals: string[];
}

export interface CoordinationEvent {
  channel: string;
  message: string;
}

export interface RemediationPlan {
  title: string;
  safetyGate: string;
  steps: string[];
  rollback: string;
}

export interface ToolGap {
  team: string;
  missingCapability: string;
  proposedToolName: string;
  approvalRequired: boolean;
}

export interface RunEvaluation {
  score: number;
  strengths: string[];
  improvements: string[];
}

export interface WorkflowReport {
  incident: Incident;
  disclaimer: string;
  queriedTools: string[];
  findings: TriageFinding[];
  coordination: CoordinationEvent[];
  remediation: RemediationPlan;
  toolGaps: ToolGap[];
  evaluation: RunEvaluation;
}

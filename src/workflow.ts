import type {
  CoordinationEvent,
  Incident,
  IntegrationTool,
  RemediationPlan,
  RunEvaluation,
  ServiceProfile,
  Severity,
  Signal,
  ToolGap,
  ToolResponse,
  TriageFinding,
  WorkflowReport
} from "./domain.js";
import { CLEAN_ROOM_DISCLAIMER } from "./data.js";

const severityRank: Record<Severity, number> = {
  info: 1,
  warning: 2,
  critical: 3
};

function maxSeverity(signals: Signal[]): Severity {
  return signals.reduce<Severity>((highest, signal) => {
    return severityRank[signal.severity] > severityRank[highest] ? signal.severity : highest;
  }, "info");
}

function findServiceProfile(profiles: ServiceProfile[], serviceId: string): ServiceProfile {
  const service = profiles.find((profile) => profile.id === serviceId);
  if (!service) {
    throw new Error(`No synthetic service profile found for ${serviceId}`);
  }
  return service;
}

function collectToolResponses(
  incident: Incident,
  service: ServiceProfile,
  tools: IntegrationTool[]
): ToolResponse[] {
  const toolByName = new Map(tools.map((tool) => [tool.name, tool]));
  return service.enabledTools.map((toolName) => {
    const tool = toolByName.get(toolName);
    if (!tool) {
      return {
        tool: toolName,
        status: "missing",
        signals: [],
        notes: [`Synthetic tool '${toolName}' is not implemented in this clean-room demo.`]
      } satisfies ToolResponse;
    }
    return tool.query(incident, service);
  });
}

function buildFindings(service: ServiceProfile, responses: ToolResponse[]): TriageFinding[] {
  const signals = responses.flatMap((response) => response.signals);
  const byService = new Map<string, Signal[]>();
  for (const signal of signals) {
    const existing = byService.get(signal.service) ?? [];
    existing.push(signal);
    byService.set(signal.service, existing);
  }

  return [...byService.entries()]
    .map(([serviceId, serviceSignals]) => ({
      service: serviceId,
      severity: maxSeverity(serviceSignals),
      confidence: confidenceFor(service, serviceId, serviceSignals),
      summary: summarizeSignals(serviceId, serviceSignals),
      supportingSignals: serviceSignals.map((signal) => signal.id)
    }))
    .sort((left, right) => {
      const severityDelta = severityRank[right.severity] - severityRank[left.severity];
      return severityDelta === 0 ? right.confidence - left.confidence : severityDelta;
    });
}

function confidenceFor(service: ServiceProfile, serviceId: string, signals: Signal[]): number {
  const hasDeploy = signals.some((signal) => signal.kind === "deploy");
  const hasLog = signals.some((signal) => signal.kind === "log");
  const hasCritical = signals.some((signal) => signal.severity === "critical");
  const dependencyWeight = service.dependencies.includes(serviceId) ? 0.15 : 0;
  const score = 0.45 + dependencyWeight + (hasDeploy ? 0.16 : 0) + (hasLog ? 0.14 : 0) + (hasCritical ? 0.1 : 0);
  return Math.min(0.95, Number(score.toFixed(2)));
}

function summarizeSignals(serviceId: string, signals: Signal[]): string {
  const kinds = [...new Set(signals.map((signal) => signal.kind))].join(", ");
  const criticalCount = signals.filter((signal) => signal.severity === "critical").length;
  return `${serviceId} has ${signals.length} correlated ${kinds} signal(s), including ${criticalCount} critical signal(s).`;
}

function buildCoordination(incident: Incident, service: ServiceProfile, findings: TriageFinding[]): CoordinationEvent[] {
  const primaryFinding = findings[0];
  const suspectedOwner = primaryFinding?.service === service.id ? service.ownerTeam : primaryFinding?.service ?? "unknown dependency";
  return [
    {
      channel: service.escalationChannel,
      message: `${incident.id}: declared '${incident.title}'. Suspected component: ${suspectedOwner}. Impact: ${incident.customerImpact}`
    },
    {
      channel: "#mock-incident-command",
      message: `Opened commander note with ${findings.length} triage finding(s), synthetic timeline, and rollback candidate.`
    }
  ];
}

function buildRemediation(service: ServiceProfile, findings: TriageFinding[]): RemediationPlan {
  const deployFinding = findings.find((finding) => finding.supportingSignals.some((id) => id.startsWith("deploy-")));
  const target = deployFinding?.service ?? service.dependencies[0] ?? service.id;
  return {
    title: `Safely roll back canary traffic for ${target}`,
    safetyGate: "Proceed only after human incident commander approval and synthetic health checks pass.",
    steps: [
      `Freeze new deploys for ${service.id} and ${target}.`,
      `Reduce ${target} canary traffic from 25% to 0% in the mocked deploy controller.`,
      "Watch checkout error ratio and authorization latency for two synthetic evaluation windows.",
      "Post a status update to the mocked incident channel with before/after metrics."
    ],
    rollback: `Restore previous ${target} traffic split if synthetic checkout errors do not improve within 4 minutes.`
  };
}

function detectToolGaps(service: ServiceProfile, responses: ToolResponse[], findings: TriageFinding[]): ToolGap[] {
  const missingRunbook = responses.some((response) => response.tool === "runbooks" && response.status === "missing");
  const dependencyWithoutRunbooks = findings.find((finding) => finding.service !== service.id && finding.confidence >= 0.75);
  const gaps: ToolGap[] = [];

  if (dependencyWithoutRunbooks && !service.enabledTools.includes("dependency-health")) {
    gaps.push({
      team: service.ownerTeam,
      missingCapability: `Query live health and saturation details for ${dependencyWithoutRunbooks.service}`,
      proposedToolName: `${dependencyWithoutRunbooks.service}-health-check`,
      approvalRequired: true
    });
  }

  if (missingRunbook) {
    gaps.push({
      team: service.ownerTeam,
      missingCapability: `Retrieve approved mitigation runbooks for ${service.id}`,
      proposedToolName: `${service.id}-runbook-search`,
      approvalRequired: true
    });
  }

  return gaps;
}

function evaluateRun(findings: TriageFinding[], gaps: ToolGap[], remediation: RemediationPlan): RunEvaluation {
  const hasCriticalFinding = findings.some((finding) => finding.severity === "critical");
  const hasSafeRollback = remediation.safetyGate.toLowerCase().includes("human") && remediation.steps.length >= 3;
  const score = Number((0.55 + (hasCriticalFinding ? 0.2 : 0) + (hasSafeRollback ? 0.15 : 0) - gaps.length * 0.05).toFixed(2));

  return {
    score,
    strengths: [
      "Correlated alerts, deploys, metrics, logs, and runbooks into one timeline.",
      "Separated recommendation from execution with an explicit human approval gate."
    ],
    improvements: gaps.length > 0 ? gaps.map((gap) => `Add approved mock tool: ${gap.proposedToolName}.`) : ["No material synthetic tool gaps detected."]
  };
}

export function runIncidentWorkflow(
  incident: Incident,
  profiles: ServiceProfile[],
  tools: IntegrationTool[]
): WorkflowReport {
  const service = findServiceProfile(profiles, incident.affectedService);
  const responses = collectToolResponses(incident, service, tools);
  const findings = buildFindings(service, responses);
  const coordination = buildCoordination(incident, service, findings);
  const remediation = buildRemediation(service, findings);
  const toolGaps = detectToolGaps(service, responses, findings);
  const evaluation = evaluateRun(findings, toolGaps, remediation);

  return {
    incident,
    disclaimer: CLEAN_ROOM_DISCLAIMER,
    queriedTools: responses.map((response) => response.tool),
    findings,
    coordination,
    remediation,
    toolGaps,
    evaluation
  };
}

export function renderReport(report: WorkflowReport): string {
  const lines = [
    "IncidentFox-Inspired Clean-Room SRE Demo",
    "=========================================",
    report.disclaimer,
    "",
    `Incident: ${report.incident.id} - ${report.incident.title}`,
    `Impact: ${report.incident.customerImpact}`,
    `Queried mocked tools: ${report.queriedTools.join(", ")}`,
    "",
    "Triage findings:"
  ];

  for (const finding of report.findings) {
    lines.push(`- [${finding.severity}] ${finding.service} (${Math.round(finding.confidence * 100)}%): ${finding.summary}`);
  }

  lines.push("", "Coordination:");
  for (const event of report.coordination) {
    lines.push(`- ${event.channel}: ${event.message}`);
  }

  lines.push("", `Remediation: ${report.remediation.title}`);
  lines.push(`Safety gate: ${report.remediation.safetyGate}`);
  for (const step of report.remediation.steps) {
    lines.push(`- ${step}`);
  }
  lines.push(`Rollback: ${report.remediation.rollback}`);

  lines.push("", "Detected tool gaps:");
  if (report.toolGaps.length === 0) {
    lines.push("- None");
  } else {
    for (const gap of report.toolGaps) {
      lines.push(`- ${gap.proposedToolName}: ${gap.missingCapability} (approval required: ${gap.approvalRequired})`);
    }
  }

  lines.push("", `Evaluation score: ${report.evaluation.score}`);
  for (const improvement of report.evaluation.improvements) {
    lines.push(`- Improvement: ${improvement}`);
  }

  return lines.join("\n");
}

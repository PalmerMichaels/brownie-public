import type { Incident, IntegrationTool, ServiceProfile, Signal, ToolResponse } from "./domain.js";

function relatedServices(service: ServiceProfile): Set<string> {
  return new Set([service.id, ...service.dependencies]);
}

function byKind(signals: Signal[], kind: Signal["kind"], service: ServiceProfile): Signal[] {
  const services = relatedServices(service);
  return signals.filter((signal) => signal.kind === kind && services.has(signal.service));
}

export function createMockTools(signals: Signal[]): IntegrationTool[] {
  return [
    {
      name: "metrics",
      description: "Mock metrics query over synthetic service timeseries.",
      query(_incident: Incident, service: ServiceProfile): ToolResponse {
        const metricSignals = byKind(signals, "metric", service);
        return {
          tool: "metrics",
          status: "ok",
          signals: metricSignals,
          notes: [`Read ${metricSignals.length} synthetic metric signals for ${service.id}.`]
        };
      }
    },
    {
      name: "logs",
      description: "Mock log search over synthetic structured events.",
      query(_incident: Incident, service: ServiceProfile): ToolResponse {
        const logSignals = byKind(signals, "log", service);
        return {
          tool: "logs",
          status: "ok",
          signals: logSignals,
          notes: [`Searched mocked logs for ${service.id} and dependencies.`]
        };
      }
    },
    {
      name: "deploys",
      description: "Mock deployment tracker for recent releases.",
      query(_incident: Incident, service: ServiceProfile): ToolResponse {
        const deploySignals = byKind(signals, "deploy", service);
        return {
          tool: "deploys",
          status: "ok",
          signals: deploySignals,
          notes: [`Compared deploy timestamps with incident start for ${service.id}.`]
        };
      }
    },
    {
      name: "runbooks",
      description: "Mock runbook retrieval for service-approved actions.",
      query(_incident: Incident, service: ServiceProfile): ToolResponse {
        const runbookSignals = byKind(signals, "runbook", service).filter((signal) => {
          const runbook = signal.details.runbook;
          return typeof runbook === "string" && service.runbooks.includes(runbook);
        });
        return {
          tool: "runbooks",
          status: runbookSignals.length > 0 ? "ok" : "missing",
          signals: runbookSignals,
          notes: runbookSignals.length > 0 ? ["Found service-approved synthetic runbook."] : ["No matching synthetic runbook found."]
        };
      }
    },
    {
      name: "chatops",
      description: "Mock chat coordination channel.",
      query(incident: Incident, service: ServiceProfile): ToolResponse {
        return {
          tool: "chatops",
          status: "ok",
          signals: [],
          notes: [`Prepared ${service.escalationChannel} coordination summary for ${incident.id}.`]
        };
      }
    }
  ];
}

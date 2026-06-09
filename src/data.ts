import type { Incident, ServiceProfile, Signal } from "./domain.js";

export const CLEAN_ROOM_DISCLAIMER =
  "Clean-room public demo: this is not IncidentFox, is not affiliated with IncidentFox or YC, uses only synthetic data, and performs no real integrations or remediation.";

export const syntheticIncident: Incident = {
  id: "INC-2026-0417",
  title: "Checkout API elevated errors after payment-router deploy",
  startedAt: "2026-04-17T09:14:00.000Z",
  affectedService: "checkout-api",
  symptoms: [
    "HTTP 502 responses above 12% for checkout requests",
    "Payment authorization latency above 2.5 seconds",
    "Support queue reports duplicate payment retry confusion"
  ],
  customerImpact: "Some synthetic shoppers cannot complete checkout for 11 minutes.",
  declaredBy: "mock-pagerduty"
};

export const serviceProfiles: ServiceProfile[] = [
  {
    id: "checkout-api",
    ownerTeam: "commerce-platform",
    dependencies: ["payment-router", "ledger-db", "inventory-api"],
    runbooks: ["rollback-canary", "drain-payment-router", "enable-readonly-checkout-banner"],
    enabledTools: ["metrics", "logs", "deploys", "runbooks", "chatops"],
    escalationChannel: "#inc-commerce-platform"
  },
  {
    id: "payment-router",
    ownerTeam: "payments",
    dependencies: ["ledger-db", "card-network-sandbox"],
    runbooks: ["rollback-canary", "switch-card-network-route"],
    enabledTools: ["metrics", "logs", "deploys"],
    escalationChannel: "#inc-payments"
  },
  {
    id: "ledger-db",
    ownerTeam: "storage",
    dependencies: [],
    runbooks: ["reduce-writer-pool", "promote-read-replica"],
    enabledTools: ["metrics", "logs"],
    escalationChannel: "#inc-storage"
  }
];

export const syntheticSignals: Signal[] = [
  {
    id: "alert-checkout-502",
    kind: "alert",
    service: "checkout-api",
    severity: "critical",
    timestamp: "2026-04-17T09:15:00.000Z",
    summary: "Checkout 502 error ratio crossed 12%",
    details: { errorRatio: 0.124, threshold: 0.03 }
  },
  {
    id: "metric-checkout-latency",
    kind: "metric",
    service: "checkout-api",
    severity: "critical",
    timestamp: "2026-04-17T09:16:00.000Z",
    summary: "p95 checkout latency is 3100ms",
    details: { p95Ms: 3100, baselineMs: 480 }
  },
  {
    id: "deploy-payment-router-canary",
    kind: "deploy",
    service: "payment-router",
    severity: "warning",
    timestamp: "2026-04-17T09:09:00.000Z",
    summary: "Canary version 2026.04.17-rc3 reached 25% traffic",
    details: { version: "2026.04.17-rc3", trafficPercent: 25, owner: "payments" }
  },
  {
    id: "log-payment-timeout",
    kind: "log",
    service: "payment-router",
    severity: "critical",
    timestamp: "2026-04-17T09:16:20.000Z",
    summary: "Card authorization timed out waiting for ledger write token",
    details: { timeoutMs: 2400, route: "authorize", canaryOnly: true }
  },
  {
    id: "metric-ledger-connections",
    kind: "metric",
    service: "ledger-db",
    severity: "warning",
    timestamp: "2026-04-17T09:16:30.000Z",
    summary: "Ledger writer connection pool at 91% saturation",
    details: { saturation: 0.91, baseline: 0.42 }
  },
  {
    id: "runbook-checkout-rollback",
    kind: "runbook",
    service: "checkout-api",
    severity: "info",
    timestamp: "2026-04-17T09:17:00.000Z",
    summary: "Rollback canary when errors correlate with payment-router deployment",
    details: { runbook: "rollback-canary", expectedRecoveryMinutes: 4 }
  }
];

import test from "node:test";
import assert from "node:assert/strict";
import { serviceProfiles, syntheticIncident, syntheticSignals } from "../src/data.js";
import { createMockTools } from "../src/mockIntegrations.js";
import { renderReport, runIncidentWorkflow } from "../src/workflow.js";

test("incident workflow correlates deploy, logs, metrics, and remediation", () => {
  const report = runIncidentWorkflow(syntheticIncident, serviceProfiles, createMockTools(syntheticSignals));

  assert.equal(report.incident.id, "INC-2026-0417");
  assert.deepEqual(report.queriedTools, ["metrics", "logs", "deploys", "runbooks", "chatops"]);
  assert.ok(report.findings.some((finding) => finding.service === "payment-router" && finding.severity === "critical"));
  assert.match(report.remediation.title, /payment-router/);
  assert.match(report.remediation.safetyGate, /human incident commander approval/);
  assert.ok(report.evaluation.score >= 0.8);
});

test("workflow detects a mock integration gap for dependency health", () => {
  const report = runIncidentWorkflow(syntheticIncident, serviceProfiles, createMockTools(syntheticSignals));

  assert.equal(report.toolGaps.length, 1);
  assert.equal(report.toolGaps[0]?.proposedToolName, "payment-router-health-check");
  assert.equal(report.toolGaps[0]?.approvalRequired, true);
});

test("rendered report includes clean-room disclaimer and sections", () => {
  const report = runIncidentWorkflow(syntheticIncident, serviceProfiles, createMockTools(syntheticSignals));
  const rendered = renderReport(report);

  assert.match(rendered, /Clean-room public demo/);
  assert.match(rendered, /Triage findings:/);
  assert.match(rendered, /Detected tool gaps:/);
  assert.match(rendered, /Evaluation score:/);
});

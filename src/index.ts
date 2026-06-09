#!/usr/bin/env node
import { serviceProfiles, syntheticIncident, syntheticSignals } from "./data.js";
import { createMockTools } from "./mockIntegrations.js";
import { renderReport, runIncidentWorkflow } from "./workflow.js";

const report = runIncidentWorkflow(syntheticIncident, serviceProfiles, createMockTools(syntheticSignals));

console.log(renderReport(report));

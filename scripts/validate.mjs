import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const output = execFileSync(process.execPath, ["dist/src/index.js"], {
  cwd: new URL("..", import.meta.url),
  encoding: "utf8"
});

assert.match(output, /IncidentFox-Inspired Clean-Room SRE Demo/);
assert.match(output, /Clean-room public demo/);
assert.match(output, /payment-router-health-check/);
assert.match(output, /Safely roll back canary traffic for payment-router/);

console.log("Validation passed: CLI demo output contains expected workflow, disclaimer, and tool-gap proposal.");

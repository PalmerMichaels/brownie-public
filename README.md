# IncidentFox-Inspired Clean-Room SRE Demo

This repository contains an original TypeScript CLI demo for a public AI SRE workflow inspired only by public descriptions of IncidentFox on YC. It demonstrates how an incident assistant could triage a production incident, query mocked integrations, coordinate responders, propose a human-approved remediation, identify missing tooling, and evaluate the response afterward.

## Disclaimers

- This is not IncidentFox and is not affiliated with IncidentFox, Y Combinator, or any related company.
- This is a clean-room public implementation. It does not copy proprietary code, private behavior, product UI, prompts, or upstream implementation details.
- All data is synthetic. All integrations are mocked in-memory. No real Slack, PagerDuty, Kubernetes, cloud, database, observability, or incident-management systems are contacted.
- The remediation workflow is illustrative only and intentionally requires human approval before any simulated action.

## Demonstrated Workflow

The demo runs one deterministic synthetic incident:

1. A checkout incident is declared from mocked alert symptoms.
2. Mock metric, log, deploy, runbook, and chatops tools are queried.
3. Signals are correlated across `checkout-api`, `payment-router`, and `ledger-db`.
4. A triage report identifies a likely payment-router canary regression.
5. A safe rollback plan is proposed with a human approval gate and rollback condition.
6. A missing dependency health integration is proposed for review.
7. A post-run quality score and improvement list are produced.

## Run Locally

Install dependencies:

```bash
npm install
```

Run the demo:

```bash
npm run demo
```

Run tests and validation:

```bash
npm run validate
```

## Project Structure

- `PLAN.md` records the requested implementation plan.
- `src/data.ts` contains synthetic incidents, services, and signals.
- `src/mockIntegrations.ts` contains deterministic mocked integration tools.
- `src/workflow.ts` contains the clean-room triage, coordination, remediation, gap-detection, and evaluation logic.
- `src/index.ts` is the CLI entrypoint.
- `test/workflow.test.ts` validates core workflow behavior.
- `scripts/validate.mjs` validates compiled CLI output.

## Clean-Room Boundary

The implementation intentionally uses generic SRE concepts and public product-category behavior rather than any proprietary system design. The code is small, deterministic, and auditable so it can be reviewed without hidden services or credentials.

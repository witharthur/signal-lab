---
name: signal-lab-observability-endpoint
description: Add or review metrics, structured logs, Loki labels, and Sentry integration for Signal Lab backend changes.
---

# Signal Lab Observability Endpoint

## When to Use
- When adding or changing a NestJS endpoint in `apps/backend/src/`.
- When a scenario flow changes and observability must stay truthful.
- When reviewing whether a backend change is "demo-ready" for Grafana, Loki, and Sentry.

## Goal
Every backend behaviour change in Signal Lab should leave behind:
- a Prometheus metric change,
- a structured JSON log line that Loki can filter,
- and a clear Sentry decision: breadcrumb, exception, or explicit no-op.

## Workflow
1. Identify the user-visible behaviour:
   - What scenario or API path changed?
   - Which status codes are expected?
2. Update metrics:
   - Reuse `scenario_runs_total`, `scenario_run_duration_seconds`, and `http_requests_total` when possible.
   - Add labels only if they help filtering without exploding cardinality.
3. Update structured logs:
   - Log JSON, not prose-only strings.
   - Include `scenarioType`, `scenarioId`, `duration`, and `error` when relevant.
4. Update Sentry handling:
   - Validation-style failures can use breadcrumbs.
   - Unexpected failures should capture exceptions.
   - Never hardcode the DSN.
5. Verify the demo surfaces:
   - `/metrics` reflects the change.
   - Grafana queries still make sense.
   - Loki can find the log with `{app="signal-lab"}` and, ideally, `scenarioType=...`.

## Done Checklist
- Metrics increment or observe the new behaviour.
- Logs contain enough fields to debug the flow in Loki.
- Sentry behaviour is explicit and env-driven.
- README/checklist text still matches the actual verification flow.

# Check Observability

Audit whether Signal Lab is observability-ready.

## Instructions
- Inspect the backend path or scenario that changed.
- Verify:
  - metrics are incremented or observed,
  - logs are structured and Loki-friendly,
  - Sentry behaviour is explicit,
  - Grafana dashboard queries still reflect the current signals.
- Run only the smallest verification commands needed.
- Report gaps as a flat checklist with file paths and concrete fixes.

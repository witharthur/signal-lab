# Health Check

Perform a repository-level readiness check for Signal Lab.

## Instructions
- Verify Docker services, backend health, frontend availability, and the three observability surfaces:
  - `/metrics`
  - Grafana dashboard
  - Loki labels/query
- If the stack is down, identify the failing service first instead of proposing broad fixes.
- Summarize the result as:
  - passing checks,
  - failing checks,
  - exact command or URL used for each check.

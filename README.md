# Signal Lab

Signal Lab is a local operations console for generating and inspecting observability signals across API responses, logs, metrics, and error tracking.

## Stack

- Next.js App Router frontend
- NestJS backend
- PostgreSQL with Prisma
- Prometheus
- Grafana
- Loki
- Sentry integration
- Docker Compose for local orchestration

## Start

```bash
docker compose up -d --build
```

Services:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:3001`
- Grafana: `http://localhost:3100`
- Prometheus: `http://localhost:9090`

## Stop

```bash
docker compose down
```

Full reset including volumes:

```bash
docker compose down -v
```

## Main Endpoints

- `GET /api/health`
- `POST /api/scenarios/run`
- `GET /api/scenarios/runs`
- `GET /metrics`
- `GET /api/docs`

## Example Request

```powershell
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3001/api/scenarios/run" `
  -ContentType "application/json" `
  -Body '{"type":"success","name":"smoke-cycle-01"}'
```

Supported scenario types:

- `success`
- `validation_error`
- `system_error`
- `slow_request`
- `teapot`

## Notes

- Docker Desktop must be running before startup.
- `SENTRY_DSN` is optional. Without it, the application still runs and returns the expected API behavior, but external Sentry events are not sent.
- Repo-scoped Cursor assets live under `.cursor/`.

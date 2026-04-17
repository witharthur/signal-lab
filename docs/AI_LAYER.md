# Signal Lab AI Layer

This file documents the repo-scoped Cursor setup for Signal Lab.

## Rules

| Rule file | Purpose |
| --- | --- |
| `.cursor/rules/00-stack-constraints.mdc` | Locks the required stack, repo layout, and npm workspace choice. |
| `.cursor/rules/10-frontend-patterns.mdc` | Keeps Russian UI copy, RHF, TanStack Query, and shadcn/ui consistent. |
| `.cursor/rules/20-prisma-patterns.mdc` | Makes `prisma/schema.prisma` the source of truth and requires migrations. |
| `.cursor/rules/30-observability-conventions.mdc` | Defines metric names, structured logging, Loki labels, and Sentry expectations. |
| `.cursor/rules/40-error-handling.mdc` | Fixes backend/frontend error handling rules and response shape. |
| `.cursor/rules/50-demo-and-docs.mdc` | Keeps the repo interview-ready and README-driven. |

## Custom Skills

| Skill | When to use |
| --- | --- |
| `signal-lab-observability-endpoint` | Any backend change that must emit metrics, logs, and Sentry signals. |
| `signal-lab-nest-endpoint` | New or updated NestJS endpoints, DTOs, Swagger contracts, and Prisma writes. |
| `signal-lab-frontend-surface` | Frontend forms, lists, status surfaces, and demo-facing UX updates. |
| `signal-lab-orchestrator` | Large PRD execution with resumable phases and explicit fast/default model routing. |

## Commands

| Command | What it does |
| --- | --- |
| `/add-endpoint` | Builds a backend endpoint using repo conventions and observability checks. |
| `/check-obs` | Audits metrics, logs, Sentry, and dashboard expectations. |
| `/run-prd` | Runs the orchestrator workflow for a PRD file or PRD text. |
| `/health-check` | Verifies Docker services, API, frontend, Grafana, and Loki readiness. |

## Hooks

| Hook | Problem it solves |
| --- | --- |
| `beforeSubmitPrompt -> .cursor/hooks/context-reminders.mjs` | Reminds the agent to add Prisma migrations or sync frontend/docs after backend contract changes. |
| `beforeShellCommand -> .cursor/hooks/guard-shell-command.mjs` | Blocks destructive shell commands and package-manager drift away from npm. |

## Marketplace Plugins And Skills

Cursor plugins install with `/add-plugin ...`. The repo keeps the exact install list here so a fresh Cursor workspace can reproduce the same setup.

### Install order

1. `/add-plugin vercel`
2. `/add-plugin prisma`
3. `/add-plugin sentry`
4. `/add-plugin context7-plugin`
5. `/add-plugin database-skills`

### Selected marketplace skills

| Skill | Plugin | Why it is included |
| --- | --- | --- |
| `nextjs` | `vercel` | Deep App Router guidance for layouts, routing, and data boundaries. |
| `shadcn` | `vercel` | Keeps shadcn/ui usage and Tailwind integration high-quality. |
| `agent-browser-verify` | `vercel` | Runs a browser gut-check when the dev server starts or changes. |
| `documentation-lookup` | `context7-plugin` | Fetches up-to-date framework docs without polluting the main prompt. |
| `sentry-node-sdk` | `sentry` | Helps with correct server-side Sentry integration in NestJS/Node. |
| `postgres` | `database-skills` | Adds PostgreSQL query, indexing, and troubleshooting guidance. |

### What custom skills cover that marketplace does not

- The custom skills know the exact Signal Lab ports, metric names, scenario domain, and review workflow.
- The orchestrator skill adds repo-specific resumability through `.execution/<timestamp>/context.json`.
- The observability custom skill is tuned to the Signal Lab demo path, not just generic monitoring advice.

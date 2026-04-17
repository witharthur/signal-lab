# Coordination Guide

## Phase 1 — Analysis (`fast`)
- Extract functional requirements, hidden bonuses, mandatory stack constraints, demo expectations, and documentation obligations.
- Summarize them into `phases.analysis.result`.

## Phase 2 — Codebase (`fast`)
- Scan the repo structure, existing apps, docker config, Prisma state, and `.cursor` assets.
- Record what already exists and what is missing.

## Phase 3 — Planning (`default`)
- Produce a high-level implementation plan grouped by domain:
  - infra,
  - backend,
  - frontend,
  - observability,
  - AI layer,
  - docs.

## Phase 4 — Decomposition (`default`)
- Break the work into 5-10 minute tasks.
- Each task must include:
  - `id`
  - `title`
  - `domain`
  - `complexity`
  - `model`
  - `skill`
  - `dependsOn`

## Phase 5 — Implementation (`fast` for most tasks)
- Execute tasks by dependency order.
- Update each task status in `context.json`.
- Reuse custom skills:
  - `signal-lab-nest-endpoint`
  - `signal-lab-observability-endpoint`
  - `signal-lab-frontend-surface`

## Phase 6 — Review (`fast`, readonly)
- Review database, backend, frontend, observability, and docs separately.
- Retry an implementation task up to 3 times if review feedback is actionable.

## Phase 7 — Report (`default`)
- Summarize:
  - completed tasks,
  - failed tasks,
  - retry count,
  - model split,
  - remaining manual steps.

---
name: signal-lab-orchestrator
description: Execute a Signal Lab PRD through resumable phases with a repo-scoped context file and explicit fast/default model routing.
---

# Signal Lab Orchestrator

## When to Use
- When the request references a PRD in `prds/`.
- When a feature is large enough that one chat should stay high-level and delegate concrete work.
- When you need a resumable execution record in `.execution/<timestamp>/context.json`.

## Primary Rule
The orchestrator coordinates work. It does not behave like a single giant prompt. Keep the main chat focused on:
- phase transitions,
- state updates,
- dependency ordering,
- and final reporting.

Delegate implementation details to smaller, bounded prompts whenever Cursor supports that workflow.

## Phase Order
1. `analysis`
2. `codebase`
3. `planning`
4. `decomposition`
5. `implementation`
6. `review`
7. `report`

Read the coordination file before starting the phases.

## Startup Procedure
1. Accept either raw PRD text or a repo-relative path such as `prds/002_prd-observability-demo.md`.
2. Create `.execution/<timestamp>/`.
3. Copy `CONTEXT_TEMPLATE.json` to `.execution/<timestamp>/context.json`.
4. Fill in:
   - `executionId`
   - `prdPath`
   - `status`
   - `currentPhase`
5. Save results after every phase, not only at the end.

## Model Routing
- `fast`:
  - codebase scan,
  - DTO or schema edits,
  - controller/service scaffolds,
  - isolated frontend component work,
  - read-only review passes.
- `default`:
  - architecture planning,
  - complex cross-system integration,
  - trade-off analysis,
  - final synthesis and report.

Target at least 80% of tasks for `fast`.

## Resume Rules
- If `context.json` already exists, load it first.
- Skip completed phases.
- Continue from `currentPhase`.
- Failed tasks remain in the file with notes; they should not erase successful work.

## Required Outputs
- `context.json`
- atomic task list with `complexity` and `model`
- readable final report with completed, failed, and next-step items

## Companion Files
- `COORDINATION.md`
- `CONTEXT_TEMPLATE.json`
- `EXAMPLE.md`

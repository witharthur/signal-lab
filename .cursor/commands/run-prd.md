# Run PRD

Execute a Signal Lab PRD through the orchestrator.

## Instructions
- Use the `signal-lab-orchestrator` skill.
- Accept either a PRD path like `prds/002_prd-observability-demo.md` or pasted PRD text.
- Create or resume `.execution/<timestamp>/context.json`.
- Keep the main chat focused on orchestration state, not long implementation dumps.
- End with:
  - completed tasks,
  - failed tasks,
  - retry count,
  - next manual checks.

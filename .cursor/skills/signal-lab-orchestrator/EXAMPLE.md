# Example Invocation

Prompt:

`Run the orchestrator for prds/002_prd-observability-demo.md`

Expected first actions:
1. Create `.execution/<timestamp>/context.json` from the template.
2. Fill analysis and codebase phases.
3. Produce a task list with explicit `fast` versus `default` routing.
4. Start implementation only after decomposition is written down.

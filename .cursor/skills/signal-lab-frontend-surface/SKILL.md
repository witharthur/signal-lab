---
name: signal-lab-frontend-surface
description: Build or update Signal Lab frontend flows with Russian UI copy, RHF forms, TanStack Query, and shadcn/ui components.
---

# Signal Lab Frontend Surface

## When to Use
- When changing `apps/frontend/app/` pages or `apps/frontend/components/`.
- When adding a new form, history view, status card, or observability helper.
- When updating the UI after a backend contract change.

## Rules of the Surface
- UI copy is Russian.
- Code stays in English.
- Forms use React Hook Form.
- API reads/writes use TanStack Query from `lib/api.ts`.
- UI primitives come from `components/ui`.

## Workflow
1. Define the contract first:
   - what data comes from the API,
   - what mutation writes it,
   - how loading/success/error states should look.
2. Keep API calls centralized in `apps/frontend/lib/api.ts`.
3. Use shadcn/ui building blocks before inventing custom primitives.
4. Prefer explicit status presentation:
   - green for success,
   - amber for warning/teapot,
   - red for errors.
5. If the page helps a demo, surface direct links or instructions instead of hiding them behind menus.

## Done Checklist
- RHF handles the form state.
- TanStack Query handles reads and writes.
- Errors are visible to the user.
- Copy is Russian and sounds intentional, not machine-translated.
- Mobile layout remains readable.

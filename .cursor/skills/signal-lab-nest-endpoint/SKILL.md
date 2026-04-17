---
name: signal-lab-nest-endpoint
description: Scaffold or extend Signal Lab NestJS endpoints using the repo conventions, Swagger, Prisma, and error handling rules.
---

# Signal Lab Nest Endpoint

## When to Use
- When creating a new controller/service pair in `apps/backend/src/`.
- When extending scenario endpoints with DTOs, Prisma writes, or Swagger metadata.
- When refactoring backend domain logic and you want to preserve the repo conventions.

## Required Shape
- DTOs live next to the feature under `dto/`.
- Controllers stay thin.
- Services own domain behaviour and Prisma writes.
- Swagger decorators describe inputs and outputs.
- Errors resolve to explicit Nest exceptions with stable JSON responses.

## Workflow
1. Start with the API contract:
   - route path,
   - request DTO,
   - response shape,
   - success and error codes.
2. Implement DTO validation with `class-validator`.
3. Add controller method with Swagger decorators and the correct `@HttpCode(...)` when needed.
4. Implement service logic:
   - persist state via Prisma if the endpoint mutates data,
   - keep branching readable,
   - do not hide domain errors.
5. If data changes, update:
   - `prisma/schema.prisma`,
   - a migration folder,
   - frontend API client types if the response changed.
6. Pass the result through the observability skill before calling the work done.

## Guardrails
- Do not use raw SQL when Prisma can express the change.
- Do not return ad-hoc exception shapes.
- Do not add global abstractions unless at least two endpoints benefit from them.

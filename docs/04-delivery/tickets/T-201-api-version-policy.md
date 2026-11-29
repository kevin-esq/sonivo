# T-201 — Implement approved API v1 route policy

**Metadata:** phase 2; status **Merged (#393)**; priority P0; size M; risk high; depends on T-202 (merged #388); blocks T-203; suggested owner Kevin.

## Context and why

Current routes use /api/... and web/mobile/E2E consume them. Versioning alters public contract. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md) and [phase 2](../phases/PHASE-2-CONTRACTS.md).

## Exact scope

Implement accepted ADR-0120: canonical `/api/v1` REST routes, temporary `/api/...` aliases, first-party web/Android/iOS migration, named v1 OpenAPI JSON in Development and Staging only, and compatibility tests. Preserve health, SignalR, signed administration, Stripe webhook, OAuth callbacks, and OpenID Connect protocol routes.

## Out of scope

No unrelated behavior, broad rename, new project, secret/provider mutation, or package addition without owner approval. Do not exceed listed paths.

## Files/paths likely touched

Program.cs; ApiVersioning middleware; API endpoint files; API.md; DECISIONS.md; API tests/snapshots; web API callers; native API endpoint catalogs; BOARD.md; .scratch/NOW.md

## Implementation plan

1. Rewrite eligible legacy paths before routing so they select the same v1 endpoint.
2. Move canonical route declarations and first-party clients to `/api/v1` without duplicating endpoint mappings.
3. Keep the existing built-in OpenAPI generator and expose its v1 JSON only in Development and Staging.
4. Update API route documentation, characterization snapshots, and ticket tracking.

## Acceptance criteria

- [x] Owner approved URL path versioning, old aliases, and alias retirement three months after the first public v1 release.
- [x] Public REST endpoints and first-party clients use `/api/v1`; old routes resolve through tested aliases.
- [x] Health, hubs, signed admin routes, Stripe webhook, Google callbacks, and OpenID Connect paths remain unchanged.
- [x] OpenAPI v1 JSON is available in Development and Staging, absent in Production; no Swagger UI package is added.
- [x] Endpoint inventory, OpenAPI baseline, route alias behavior, and relevant web/native route tests pass.
- [x] No secret, personal data, localized UI copy, or unrelated file changes.
- [x] One PR opened using the repository template: #393.

## Tests to add or update
**Commands and expected results:** use the relevant commands in [README.md](../README.md#validation-command-reference). Commands exit 0, focused regression tests pass, and required external infrastructure is available. Report unmet prerequisites; never claim an unrun check.


Review route/client inventory and OpenAPI doc names.

## Rollback plan

Revert the route/client commit and its tests, then revert ADR-0120 and document edits in the same PR. Alias middleware can be removed only after the owner-approved retirement window and compatibility review.

## Risks and warning signs

Alias rewrite must run before routing. Exclusion mistakes could alter signed webhook verification, OAuth redirects, health monitoring, or authorization paths. Stop if route inventory shows a changed exclusion or auth/rate-limit metadata.

## Suggested branch and commits

- Branch: feature/t-201-api-versioning
- Commit: feat(api): version public routes under v1

## Definition of Done

Acceptance passes; applicable checks green; docs English; BOARD.md and .scratch/NOW.md reflect current status; PR uses .github/pull_request_template.md; owner review and Git authorization are explicit. Merge remains a separate owner action.

## Execution prompt

> Work only on T-201 in Sonivo. Read AGENTS.md, docs/00-context/CONTEXT.md, accepted decisions in docs/03-architecture/DECISIONS.md, and this ticket. Verify paths/status before editing. Implement only this scope. Preserve routes, Group authorization, host-only cookies, antiforgery, RLS, and SignalR unless an accepted decision changes them. Write engineering docs, comments, logs, tests, branch names, and commits in English; never translate locale files, fixtures, or user content. Add/update behavior tests. Run listed checks and report exact results. Update docs/04-delivery/BOARD.md and .scratch/NOW.md when ticket state changes. Do not install packages or change providers without explicit owner approval. Do not commit, push, open PR, or merge unless current authorization explicitly permits it.


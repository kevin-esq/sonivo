# T-806 — Place API v1 endpoint modules under versioned feature folders

**Metadata:** phase 8; status **Merged (#397)**; priority P1; size M; risk medium; depends on T-201, T-203, and T-805; blocks none; suggested owner Kevin.

## Context and why

The repository has an accepted `/api/v1` path contract (ADR-0120) and capability-owned endpoint files, but those files currently sit beside version-neutral API configuration. A versioned folder makes HTTP contract ownership visible while preserving the modular monolith's capability boundaries.

## Exact scope

Move already-extracted public REST endpoint modules whose routes are under `/api/v1` into `apps/api/src/Sonivo.Api/Endpoints/V1/<Capability>/`. Keep their source bytes and C# namespaces unchanged. Keep endpoint call order, route metadata, and all observable behavior unchanged.

## Out of scope

- No route, response, authorization, antiforgery, rate-limit, RLS, or OpenAPI changes.
- No `Asp.Versioning` dependency or framework upgrade. ADR-0120 explicitly chose built-in OpenAPI and no new package; any versioning-library adoption requires a separately accepted ADR amendment and upgrade workflow.
- No movement of health routes, SignalR hubs, OAuth/OIDC protocol endpoints, or signed `/api/admin/v1` routes.
- No extraction of inline mappings from `Program.cs`; that larger follow-up needs route-by-route ordering and capture analysis.
- No changes to the npm workspace, Docker, or unrelated app directories.

## Files/paths likely touched

Verified source modules: `apps/api/src/Sonivo.Api/{Billing,BillingAdministration,Features,Observability,Realtime,Repertoire,Reports,Scheduling,Session,Tasks,Tenancy}/`. Destination: `apps/api/src/Sonivo.Api/Endpoints/V1/` grouped by capability. API route inventory and OpenAPI snapshot tests under `apps/api/tests/Sonivo.Api.Tests/` are verification gates, not expected snapshot changes.

## Implementation plan

1. Confirm every moved file contains only versioned public REST endpoint mappings.
2. Move eligible endpoint files under `Endpoints/V1/<Capability>` without editing contents or namespaces.
3. Leave mixed protocol/operational files and inline `Program.cs` mappings in place.
4. Build the solution and run API tests, endpoint inventory, and OpenAPI baseline.
5. Update this ticket, BOARD, and NOW with exact file moves and validation.

## Acceptance criteria

- [x] Eligible extracted versioned REST endpoint modules live under `Endpoints/V1/<Capability>`.
- [x] Moved source contents and namespaces are unchanged (Git detects all 15 as 100% renames).
- [x] Endpoint inventory and OpenAPI snapshot tests passed in the API suite; snapshots are unchanged.
- [x] No middleware, service registration, route mapping behavior, or package reference changed.
- [ ] One reviewable PR follows `.github/pull_request_template.md` after separate Git authorization.

## Tests to add or update

No new test was needed for pure file moves. `dotnet restore Sonivo.slnx` passed (10 projects, 0 errors, 3 NU1510 warnings); `dotnet build Sonivo.slnx --no-restore` passed (10 projects, 0 errors, 4 warnings: 3 NU1510 and existing CS8602); the API suite passed 356/356, including route inventory and OpenAPI baseline coverage; `git diff --check` passed. All 15 moved files are detected as 100% renames.

## Rollback plan

Move each file back to its original capability folder. No runtime state or migration is involved.

## Risks and warning signs

`Program.cs` still contains inline v1 REST mappings. `ObservabilityEndpoints.cs` mixes versioned client-error reporting with unversioned health routes. Protocol/auth setup and signed admin mappings remain in their existing owners. These need separate route-by-route extraction work. Any content, namespace, metadata, or route change stops this ticket and requires a separate review.

## Suggested branch and commits

- Branch: `feature/t-806-api-v1-feature-folders`
- Commit: `refactor(api): place v1 endpoint modules under version folders`

## Definition of Done

Acceptance criteria and applicable validation pass; docs are English; BOARD and NOW match the branch; human review and Git checkpoint are explicit.

## Execution prompt

> Work only on T-806. Read AGENTS.md, CONTEXT.md, accepted ADR-0120, Phase 8, and this ticket. Preserve route paths, methods, endpoint names, JSON contracts, authorization, antiforgery, rate limits, RLS, middleware order, SignalR, and OpenAPI. Move only existing public REST v1 endpoint modules into `Endpoints/V1/<Capability>`; preserve file contents and namespaces. Do not add packages, change behavior, or move protocol/operational routes. Keep docs, tests, comments, branch names, and commits in English. Run the exact validation listed here and report anything unavailable. Update BOARD and NOW. Do not commit, push, open a PR, or merge unless current authorization explicitly permits it.

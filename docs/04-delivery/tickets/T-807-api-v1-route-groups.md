# T-807 — Group v1 endpoint routes and colocate versioned DTOs

**Metadata:** phase 8; status **Merged (#398)**; priority P1; size M; risk medium; depends on T-806; blocks none; suggested owner Kevin.

## Context and why

T-806 places extracted public REST modules under `Endpoints/V1/<Capability>`, but those modules still repeat `/api/v1` in route templates and keep request DTOs in the former capability folders. This duplicates version ownership and splits each HTTP contract across the tree. Native ASP.NET Core route groups support a common prefix without adding a dependency. See [ASP.NET Core route groups](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/routing?view=aspnetcore-10.0).

## Exact scope

- In extracted public REST endpoint modules under `apps/api/src/Sonivo.Api/Endpoints/V1/`, define `/api/v1` once per module and use relative route templates beneath that group.
- Move the versioned request DTO files from Billing, Repertoire, Scheduling, Tasks, and Tenancy beside their owning endpoint modules. Preserve type names, property names, attributes, property order, and visibility.
- Align moved endpoint and DTO namespaces with `Sonivo.Api.Endpoints.V1.<Capability>`. Update only references required by those namespace moves.
- Preserve every effective route, HTTP method, endpoint name, response, serialization shape, authorization/rate-limit metadata, route registration order, and OpenAPI operation/schema.

## Out of scope

- No `Asp.Versioning` or other dependency; ADR-0120 remains binding.
- No route changes to inline `Program.cs` mappings, including Auth and Group endpoints. These remain a separately analyzed extraction ticket.
- No movement of health, SignalR hubs, OAuth/OIDC, Stripe webhook, or signed administration endpoints.
- No behavior, authorization, antiforgery, RLS, middleware, service registration, or OpenAPI policy changes.
- No E2E workspace, Docker, CI, security-sweep, or unrelated monorepo cleanup.

## Files/paths likely touched

- `apps/api/src/Sonivo.Api/Endpoints/V1/**/*.cs` — extracted endpoint modules.
- `apps/api/src/Sonivo.Api/{Billing,BillingAdministration,Repertoire,Scheduling,Tasks,Tenancy}/*RequestDtos.cs` — verified DTO source files to move after checking their consumers.
- `apps/api/src/Sonivo.Api/Program.cs` — namespace imports only if required; no route mapping edits.
- `apps/api/tests/Sonivo.Api.Tests/` — route inventory and OpenAPI baseline tests are gates; only the reviewed root tag ordering may change in the snapshot.
- `docs/04-delivery/BOARD.md`, this ticket, Phase 8, and `.scratch/NOW.md`.

## Implementation plan

1. Confirm source DTO references and run the existing API tests as baseline.
2. Convert one endpoint module at a time to a native `MapGroup("/api/v1")`; strip the prefix only from route templates, not from response `Location` values or other URL construction.
3. Move and namespace-align DTO files; update compile-time references only.
4. Run the endpoint inventory and OpenAPI baseline after each cohesive group; do not update snapshots to hide drift.
5. Build, run API tests, inspect `git diff --check`, and review the diff for route/metadata changes.

## Acceptance criteria

- Extracted module route templates declare `/api/v1` once at the group boundary; resulting endpoint route patterns remain unchanged.
- Versioned request DTOs live beside their owning endpoint modules with unchanged JSON shape and validation metadata.
- Endpoint inventory passes unchanged. OpenAPI operations and schemas remain unchanged; if route-group composition reorders only the root `tags` catalog, review and update that presentation-only snapshot difference explicitly.
- No package references are added and no inline route mappings move.
- Documentation and `.scratch/NOW.md` report exact validation and Git checkpoint state.

## Tests to add or update

Existing `EndpointInventoryTests` must pass without snapshot updates. `OpenApiBaselineTests` must pass after review; a change limited to ordering of the root-level `tags` catalog is acceptable because operation-level tags, operations, and schemas remain unchanged. Run the API suite and solution build. If DTO JSON compatibility lacks direct assertions, add focused serialization assertions for representative DTOs without changing contracts.

## Rollback plan

Restore the original route templates and DTO file paths/namespaces from the PR diff. No runtime state, migrations, or external resources are involved.

## Risks and warning signs

Route groups compose prefixes with child route patterns, so retaining the full `/api/v1` child prefix would duplicate the path. URLs constructed in response bodies or `Location` headers are not route templates and must retain their current values. Route-group composition can reorder the root OpenAPI `tags` catalog; inspect operation-level tags, paths, and schemas before accepting that isolated snapshot change.

## Suggested branch and commits

- Branch: `feature/t-807-api-v1-route-groups`
- Commit: `refactor(api): group v1 routes and colocate request DTOs`

## Validation record

- Baseline on `origin/develop` `9b99320`: API suite passed 356/356 before edits.
- `dotnet build Sonivo.slnx --no-restore`: passed, 10 projects, 0 errors, 3 existing NU1510 warnings.
- API suite: passed 356/356, including endpoint inventory and OpenAPI baseline. The OpenAPI snapshot changes only the ordering of six root-level tags; operation-level tags, paths, methods, and schemas remain unchanged.
- `git diff --check`: passed.

## Definition of Done

Build and API tests pass; route inventory remains unchanged; OpenAPI changes are limited to the reviewed root tag order; docs and BOARD are current; PR uses the repository template; implementation remains unmerged pending owner review.

## Execution prompt

> Work only on T-807 from `develop`. Read `AGENTS.md`, `CONTEXT.md`, accepted ADR-0120, Phase 8, and this ticket. Preserve all route patterns, endpoint order and metadata, response contracts, serialization, auth, antiforgery, rate limits, RLS, middleware, and OpenAPI behavior. Use native ASP.NET Core `MapGroup` only; add no package. Convert only extracted public REST v1 endpoint modules, move only their verified request DTOs, align namespaces, and update necessary references. Do not move inline Auth/Group routes or operational/protocol routes. Never change URL-valued response content while removing route prefixes. Keep docs/tests/comments/commits in English. Run the exact validation in this ticket. Update BOARD and NOW. Commit, push, and open a PR only if current owner authorization explicitly permits it; never merge without separate authorization.

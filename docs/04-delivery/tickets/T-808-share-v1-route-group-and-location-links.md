# T-808 — Share one v1 route group and generate verified `Location` links

**Metadata:** phase 8; status **Merged (#405)**; priority P1; size M; risk medium; depends on T-807 (merged #398); suggested owner Kevin. Owner authorized implementation on 2026-12-02.

## Context and evidence

- **FACT:** `apps/api/src/Sonivo.Api/Endpoints/V1/` contains 19 `MapGroup("/api/v1")` calls at base `379ab08`. `Program.cs` invokes the extracted endpoint modules at several distinct positions.
- **FACT:** Seven hard-coded `Location` paths in extracted modules have matching named GET endpoints: `GetSong`, `GetArrangement`, `GetResource` (two responses), `GetDigitizeJob`, `GetEvent`, and `GetSetlist`.
- **FACT:** `TaskEndpoints.cs` emits a `Location` path, but no individual task GET endpoint exists. Keep that path literal; do not add a route in this ticket.
- **FACT:** A source search across `apps/web`, `apps/android`, and `apps/ios` found no code that reads the HTTP `Location` response header. The API response still preserves the existing relative value.
- **FACT:** `EndpointInventoryTests` sorts inventory lines, so it does not characterize registration order. Existing OpenAPI baseline normalizes object keys; inspect arrays and operation/schema content separately.
- **FACT:** `LinkGenerator.GetPathByName` generates a path; `GetUriByName` generates an absolute URI. See [Microsoft Learn: LinkGenerator](https://learn.microsoft.com/en-us/dotnet/api/microsoft.aspnetcore.routing.linkgenerator?view=aspnetcore-10.0) and [ASP.NET Core routing](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/routing?view=aspnetcore-10.0), consulted 2026-12-02.
- **Owner decision (2026-12-02):** normalize only the root OpenAPI `tags` catalog order in the baseline comparer. Keep per-operation tag arrays in their original order and do not change the snapshot.
- **FACT:** API test baseline on `379ab08`: `dotnet test apps/api/tests/Sonivo.Api.Tests/Sonivo.Api.Tests.csproj --logger 'console;verbosity=normal'` passed 356/356. A prior `--no-restore` attempt did not run tests because assets were absent; it is not counted as baseline.

## Exact scope

1. Declare one `RouteGroupBuilder` for `/api/v1` in `Program.cs`. Pass it to each extracted public REST v1 module at its existing call site and in the existing order. Keep inline Auth/Group routes, operational routes, SignalR, OAuth/OIDC and signed administration mappings outside this change.
2. Replace the seven verified hard-coded `Location` values below with `LinkGenerator.GetPathByName` plus `Results.Created(path, body)` or `Results.Accepted(path, body)`. Preserve each exact relative path, status and response body.

| Endpoint file | Named route | Route-value keys | Response |
|---|---|---|---|
| `Endpoints/V1/Repertoire/SongEndpoints.cs` | `GetSong` | `groupId`, `songId` | Created |
| `Endpoints/V1/Repertoire/SongEndpoints.cs` | `GetArrangement` | `groupId`, `arrangementId` | Created |
| `Endpoints/V1/Repertoire/ResourceEndpoints.cs` | `GetResource` | `groupId`, `arrangementId`, `resourceId` | Created, JSON resource |
| `Endpoints/V1/Repertoire/ResourceEndpoints.cs` | `GetResource` | `groupId`, `arrangementId`, `resourceId` | Created, uploaded resource |
| `Endpoints/V1/Repertoire/ResourceEndpoints.cs` | `GetDigitizeJob` | `groupId`, `arrangementId`, `jobId` | Accepted |
| `Endpoints/V1/Scheduling/EventEndpoints.cs` | `GetEvent` | `groupId`, `eventId` | Created |
| `Endpoints/V1/Scheduling/SetlistEndpoints.cs` | `GetSetlist` | `groupId`, `setlistId` | Created |

## Out of scope

No new dependency or `Asp.Versioning`; ADR-0120 remains binding. No `/api/v2`, route/method/body/auth/CSRF/rate-limit/RLS/middleware/policy change, no inline Auth/Group route extraction, no alias change, no OpenAPI policy or snapshot change without separate approval. Do not add a task GET endpoint. Do not change Tasks' existing literal `Location`.

## Test plan

Add real-host routing characterization tests. A test-only startup filter may expose the selected endpoint name/pattern in a response header; it must not alter product code or routing metadata.

- Assert selected route name or pattern for `/api/v1/groups/lifecycle`, a GUID Group route, song detail/cover/arrangements, `song-tags`, and `calendar.ics`.
- Assert a non-GUID segment does not match a `:guid` endpoint and follows the environment's existing API fallback.
- Add a duplicate effective route-pattern/method guard over `EndpointDataSource`; keep its claim limited to duplicate patterns, not all possible routing ambiguities.
- Characterize exact raw relative `Location` strings for all seven named-route responses and the existing Tasks literal. For named GET destinations, request the returned path and assert the existing successful response. **Ticket inconsistency:** the general request to GET every returned path for 200 conflicts with the verified absence of an individual task GET route. Preserve current API scope: assert Tasks' exact header and assert no route is added; do not require 200 for that path.
- Run endpoint inventory unchanged. Normalize only root-level `tags` order in the OpenAPI comparer, keep operation-level tag arrays ordered, and do not change the snapshot.

## Implementation steps

1. Add and run characterization tests on unchanged product code.
2. Introduce the shared v1 group and update extracted module signatures/calls only. Preserve each module call's original position in `Program.cs`.
3. Run route, inventory, OpenAPI and API tests; inspect any OpenAPI difference.
4. Convert the seven `Location` sites with exact parameter keys. Add exact-value assertions and dereference checks.
5. Build the solution, run the complete API suite, and run `git diff --check`.

## Acceptance criteria

- Extracted `Endpoints/V1` modules no longer create their own `/api/v1` groups; `Program.cs` owns one shared group for them.
- Existing endpoint count, effective route patterns, methods, names, metadata and route-resolution results remain unchanged.
- All seven generated `Location` values equal the previous relative value exactly, with no host or trailing slash; Tasks remains unchanged.
- OpenAPI paths, operations, tags per operation and schemas remain unchanged. The test comparer sorts only the root tag catalog; do not update snapshots to conceal drift.
- Build and API suite pass; report exact commands and counts.
- No production files outside `Program.cs` and extracted endpoint modules change. No dependency changes.

## Rollback

Revert the route-group signature/call change, then revert named-route generation and its tests independently. No migration or external resource is involved.

## Risks

- A shared `RouteGroupBuilder` can affect endpoint data-source organization and OpenAPI tag ordering. Route inventory alone does not prove registration-order preservation.
- Incorrect route-value keys may compile but produce no path; exact `Location` tests detect this.
- Relative paths are preserved by design. First-party clients do not currently consume `Location`, but maintaining the existing response avoids needless observable change.

## Execution prompt

> Work only on T-808 in the authorized Sonivo worktree. Read `AGENTS.md`, `CONTEXT.md`, accepted ADR-0120, Phase 8, T-807 and this ticket. First add characterization tests and pass them against unchanged product code. Then pass one `/api/v1` `RouteGroupBuilder` to extracted v1 endpoint modules at their existing `Program.cs` call sites and order. Convert only the seven listed `Location` values with `LinkGenerator.GetPathByName`, preserving exact relative values and response bodies/statuses. Keep the Tasks literal because no individual GET route exists. Do not add packages, change inline Auth/Group routes, update snapshots or alter middleware/auth/CSRF/rate limits/RLS. Keep docs, tests and code comments in English. Run all validation above and update BOARD/NOW. Do not commit, push, open a PR or merge without explicit Git authorization.

## Delivery record (2027-01-02)

- **FACT:** PR [#405](https://github.com/kevin-esq/sonivo/pull/405) merged into `develop` on 2026-12-02 (`d28901ef`); backend build and tests, frontend build, Playwright E2E, CodeQL, SCA and documentation checks passed.
- **FACT:** On `develop`, `Program.cs` holds the only `MapGroup("/api/v1")`, and the seven listed `Location` values use `LinkGenerator.GetPathByName`. The Tasks literal is unchanged.

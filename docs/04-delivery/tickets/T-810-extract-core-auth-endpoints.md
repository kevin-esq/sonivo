# T-810 — Extract core Identity account endpoints from `Program.cs`

**Metadata:** phase 8; status **In progress**; priority P1; size M; risk high; depends on T-808 (merged PR #405); blocks none; suggested owner Kevin. Owner authorized implementation on 2026-12-02.

## Context and why

- **FACT:** `apps/api/src/Sonivo.Api/Program.cs` maps 14 core account/auth endpoints inline: CSRF token, registration, email/password login, handle login, current-user read/update, session list/revoke, password change, logout, email confirmation/resend, forgot password, and password reset.
- **FACT:** `GET /api/v1/auth/export` is another inline endpoint later in `Program.cs`, between Group export and membership mappings. Preserve its current mapping position.
- **FACT:** `apps/api/src/Sonivo.Api/Auth/AuthRequestDtos.cs` contains request records for core auth, 2FA, and the test-only confirmation hook. Their concerns are currently mixed in one file.
- **FACT:** The inline registration and email flows use `app.Logger`; moving their handlers must preserve the existing logger instance/category by passing it explicitly.
- **FACT:** The endpoint inventory records the paths, methods, names, anonymous/authenticated metadata, and rate-limit policies. Existing focused coverage includes `AuthTestHelper.cs`, `ProfileApiTests.cs`, `IdentitySessionsApiTests.cs`, `ProblemDetailsApiTests.cs`, `EndpointInventoryTests.cs`, and `OpenApiBaselineTests.cs`. E2E auth coverage includes `e2e/tests/auth.spec.ts`, `logout-confirmation.spec.ts`, and `w21-managed-accounts.spec.ts`.
- **FACT:** `GoogleAuthSetup.cs` already owns provider discovery and Google challenge/callback mappings. `MobileAuthorizationEndpoints.cs` owns mobile OAuth authorization. Neither belongs in this extraction.
- **FACT:** The base `apps/api/src/Sonivo.Api/appsettings.json` enables `Features:Lrc`; the Song endpoint comment now correctly says “default on.”
- **PROPOSAL:** Extract core Identity account mappings into `Endpoints/V1/Auth/` while keeping 2FA, Passkeys, external auth protocols, test-only hooks, and Group endpoints separate.

## Exact scope

1. Move the 14 core endpoint mappings listed below from `Program.cs` into `apps/api/src/Sonivo.Api/Endpoints/V1/Auth/AuthEndpoints.cs`, using the existing shared `RouteGroupBuilder v1` and relative `/auth/...` route patterns. Preserve two call sites: CSRF is mapped before `MapClientErrorEndpoints`, while the other 13 routes are mapped after it. Combining them into one call would change current endpoint registration order.
2. Move `GET /api/v1/auth/export` into `apps/api/src/Sonivo.Api/Endpoints/V1/Auth/AccountExportEndpoints.cs`, but call its mapping method at its current `Program.cs` position so its endpoint registration order remains unchanged.
3. Move only `RegisterRequest`, `LoginRequest`, `HandleLoginRequest`, `ConfirmEmailRequest`, `ResendConfirmationRequest`, `ForgotPasswordRequest`, `ResetPasswordRequest`, `ChangePasswordRequest`, and `UpdateProfileRequest` from `Auth/AuthRequestDtos.cs` into a versioned Auth DTO file. Keep names, visibility, property names/order, nullability, defaults, validation, and JSON behavior unchanged. Leave 2FA and test-hook DTOs with their existing owners.
4. Keep extension methods narrow. Pass `app.Logger` explicitly where the current handlers use it, preserving its logger category. Pass any other captured `app` or top-level values explicitly; do not introduce service locators or new abstractions.
5. Keep every call in `Program.cs` at the existing mapping position. Use separate CSRF and core-auth calls around `MapClientErrorEndpoints`, plus a call for account export at its existing position.

Core endpoint inventory:

| Method | Current route | Endpoint name |
|---|---|---|
| GET | `/api/v1/auth/csrf` | `GetCsrfToken` |
| POST | `/api/v1/auth/register` | `Register` |
| POST | `/api/v1/auth/login` | `Login` |
| POST | `/api/v1/auth/login/handle/{slug}` | `HandleLogin` |
| GET | `/api/v1/auth/me` | `GetCurrentUser` |
| GET | `/api/v1/auth/sessions` | `ListIdentitySessions` |
| POST | `/api/v1/auth/sessions/{sessionKey}/revoke` | `RevokeIdentitySession` |
| PATCH | `/api/v1/auth/me` | `UpdateCurrentUser` |
| POST | `/api/v1/auth/change-password` | `ChangePassword` |
| POST | `/api/v1/auth/logout` | `Logout` |
| POST | `/api/v1/auth/confirm-email` | `ConfirmEmail` |
| POST | `/api/v1/auth/resend-confirmation` | `ResendConfirmation` |
| POST | `/api/v1/auth/forgot-password` | `ForgotPassword` |
| POST | `/api/v1/auth/reset-password` | `ResetPassword` |
| GET | `/api/v1/auth/export` | `ExportOwnData` |

## Out of scope

- 2FA endpoints under `/api/v1/auth/2fa/*` and their Identity behavior.
- Passkey/WebAuthn endpoints under `/api/v1/auth/passkeys/*`.
- Google provider/challenge/callback/test-callback routes, OpenID Connect protocol paths, and mobile authorization routes.
- The development/test-only `/api/v1/auth/test/confirm` endpoint.
- Group, membership, roster, invitation, and account-audit endpoints.
- Any route, HTTP status, response body, serialization, auth, antiforgery, rate-limit, cookie, alias-rewrite, logging, RLS, middleware, service-registration, or OpenAPI-policy change.
- New packages, new application layers, CQRS, or unrelated cleanup.

## Files/paths likely touched

- `apps/api/src/Sonivo.Api/Program.cs` — replace only the 14-route block and the account-export mapping with calls at their original positions. CSRF is interleaved with client-error mapping, so it has its own call.
- `apps/api/src/Sonivo.Api/Endpoints/V1/Auth/AuthEndpoints.cs` — core account/auth mappings.
- `apps/api/src/Sonivo.Api/Endpoints/V1/Auth/AccountExportEndpoints.cs` — account export mapping at its current call position.
- `apps/api/src/Sonivo.Api/Endpoints/V1/Auth/AuthRequestDtos.cs` — records used by the extracted endpoints; leave 2FA/test-hook records in `Auth/AuthRequestDtos.cs`.
- `apps/api/tests/Sonivo.Api.Tests/` — existing auth tests, route resolution, inventory, and OpenAPI baselines.
- `e2e/tests/auth.spec.ts`, `e2e/tests/logout-confirmation.spec.ts`, `e2e/tests/w21-managed-accounts.spec.ts` — inspect; change only if an existing assertion needs strengthening.
- `docs/04-delivery/BOARD.md`, this ticket, and `.scratch/NOW.md`.

## Implementation plan

1. Verify current `origin/develop`, this ticket, Phase 8, accepted ADR-0020 and ADR-0120, and the live route inventory.
2. Run relevant API auth tests and the full API baseline before edits. Confirm inventory and OpenAPI snapshots are clean.
3. Add any missing route-selection characterization tests against the unchanged mappings. At minimum verify `/auth/login`, `/auth/login/handle/{slug}`, `/auth/me`, `/auth/sessions/{sessionKey}/revoke`, and `/auth/export` resolve to the expected named route, not the API catch-all.
4. Extract CSRF to `MapCsrfEndpoint(this RouteGroupBuilder v1)` and the other 13 core mappings to `MapAuthEndpoints(this RouteGroupBuilder v1, ILogger logger)`. Preserve their call sites around the existing client-error mapping. Pass the existing `app.Logger`; preserve all endpoint calls, names, metadata, responses, and route patterns.
5. Extract account export separately and replace it at its original position with a narrow `MapAccountExportEndpoint` call.
6. Move only core-auth DTO records. Leave 2FA and test-hook records untouched.
7. Run auth tests, API suite, endpoint inventory, OpenAPI baseline, relevant E2E auth journeys where infrastructure is available, solution build, and `git diff --check`. Inspect the diff for movement rather than logic changes.

## Acceptance criteria

- All 15 listed routes retain exact effective route patterns, methods, names, anonymous/authenticated metadata, rate-limit metadata, status codes, response bodies, serialization, and relative `Location` values.
- CSRF cookie/token behavior and cookie authentication remain unchanged; legacy `/api/...` aliases still rewrite to the same endpoints.
- `app.Logger` remains the logger used by the moved handlers; its category and structured event fields do not change.
- Both `Program.cs` mapping calls remain at the original positions, including account export.
- `EndpointInventoryTests` passes with no snapshot changes. OpenAPI v1 baseline passes with no path, operation, tag, or schema snapshot changes.
- Existing auth API coverage passes; tests cover the route and security metadata invariants above. No new package is added.
- 2FA, Passkeys, Google/OIDC, test-only auth, and Group mappings remain in their current owners and locations.

## Tests to add or update

- Extend `RouteResolutionTests` only for real auth route-selection gaps found during baseline review; use the existing test-host seam and assert endpoint names/patterns.
- Run focused API classes: `ProfileApiTests`, `IdentitySessionsApiTests`, auth-related `ProblemDetailsApiTests`, plus any tests exercising registration, password reset, email confirmation, or CSRF.
- Run the complete API suite and preserve `Snapshots/endpoint-inventory.txt` and `Snapshots/openapi-v1.json`.
- Run `auth.spec.ts`, `logout-confirmation.spec.ts`, and `w21-managed-accounts.spec.ts` only when their required API/database infrastructure is available; report skipped/unavailable runs honestly.

## Rollback plan

Revert the extraction commit. Restore the inline mappings and DTO placement from the parent commit. No migration, provider, external resource, or runtime data change is involved.

## Risks and warning signs

- Moving cookie/antiforgery endpoints can change endpoint metadata even when route strings look equivalent. Compare the inventory and run the auth integration tests.
- Moving route groups can change registration order or OpenAPI tag ordering. Preserve call sites and investigate every baseline difference; do not update snapshots to hide drift.
- Changing the logger instance can change categories or remove structured context. Pass `app.Logger` explicitly.
- The auth block contains account lifecycle and managed-account behavior. Any behavior fix discovered during extraction is a separate ticket.
- Do not fold 2FA, passkeys, Google/OIDC, test-hook, or Group endpoints into this ticket to reduce `Program.cs` faster.

## Suggested branch and commit

- Branch: `feature/t-810-core-auth-endpoints`
- Commit: `refactor(api): extract core auth endpoints`

## Definition of Done

All acceptance criteria and relevant tests pass; route and OpenAPI snapshots remain unchanged; only approved files change; Phase 8, BOARD, and NOW reflect the result; PR uses `.github/pull_request_template.md`. Commit, push, PR, and merge each require explicit authorization under `AGENTS.md`.

## Implementation result (2026-12-02)

- **FACT:** The 14 core routes are extracted. CSRF and the other 13 routes use separate calls because `MapClientErrorEndpoints` is registered between them; account export remains at its former call position.
- **FACT:** Nine core request records moved into `Endpoints/V1/Auth/AuthRequestDtos.cs`. The five 2FA/test-hook records remain in `Auth/AuthRequestDtos.cs`.
- **FACT:** The new route-resolution characterization passes. The full API suite passes 361/361, including endpoint inventory and OpenAPI baseline tests; neither snapshot changed.
- **FACT:** `dotnet build Sonivo.slnx` passed for 10 projects with 0 errors and 6 NU1510 warnings. `git diff --check` passed.
- **FACT:** `graphify update .` extracted the AST for 1,376 files, then failed with `module 'networkx.algorithms.community' has no attribute 'louvain_communities'`. Its generated untracked cache remains because the execution policy blocked the cleanup command.
- **FACT:** No commit, push, PR, or merge was performed. Human review and Git checkpoint authorization remain pending.

## Execution prompt

> Work only on T-810 in an isolated clean worktree from current `origin/develop`. Read `AGENTS.md`, `CONTEXT.md`, accepted ADR-0020 and ADR-0120, Phase 8, this ticket, and the current auth tests. Keep docs, tests, comments, and commit text in English. First pass the existing API baseline and add any missing route-selection tests against unchanged mappings. Then extract only the 14 listed core account/auth mappings and the separate account-export mapping into the specified `Endpoints/V1/Auth/` files. Preserve all original `Program.cs` call positions: map CSRF before `MapClientErrorEndpoints`, map the other 13 core routes after it, and map account export at its existing position. Preserve route patterns, names, metadata, auth/antiforgery, rate limits, cookies, aliases, statuses, bodies, logs, and serialization. Pass `app.Logger` explicitly to preserve its category. Move only the listed core-auth DTOs; leave 2FA, Passkeys, Google/OIDC, test-only auth, and Group endpoints untouched. Do not add dependencies or change behavior. Run the acceptance checks and report exact results. Update BOARD and NOW. Do not commit, push, open a PR, or merge without separate explicit authorization.

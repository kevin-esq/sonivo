# TESTING.md — Sonivo

TDD / test strategy. Phase 3.0.2 establishes the engineering test gates (including Playwright E2E).

Engineering rule (AGENTS): RED → GREEN → REVIEW when implementation is approved.

---

## Pyramid

| Layer | Purpose | Tests | Does NOT test | When |
| ----- | ------- | ----- | ------------- | ---- |
| **Domain** | Invariants, entity behavior | Pure unit tests; no DB | HTTP, EF | First — with domain code |
| **Application** | Use-cases, AuthZ orchestration, transactions (fakes) | Unit/integration with in-memory fakes / Test doubles for ports | UI, full HTTP pipeline optional | With use-cases |
| **API** | Auth cookie, CSRF hooks, status codes, DTO validation | WebApplicationFactory + InMemory or test host | Full UI | After API host exists |
| **EF / Postgres** | Mappings, filters, constraints, soft-delete, migrations | Integration vs real PostgreSQL (`infra/compose.yaml` locally; service container in CI) | Business rules already covered | Before relying on migrations |
| **Frontend** | Forms, routing guards, error display | Component/unit when needed; production build always | Backend | With UI features |
| **E2E Playwright** | Critical user journeys across browser → React → API → auth → PostgreSQL | Few happy / isolation paths | Exhaustive security matrix (keep in API tests) | Every important end-user workflow |

InMemory remains a **fast API test seam**. It does **not** replace PostgreSQL integration coverage.

Production startup RLS checks are covered by
`apps/api/tests/Sonivo.Api.Tests/RlsStartupVerificationTests.cs`. These tests use
`SONIVO_TEST_PG` as the privileged owner connection and
`SONIVO_RLS_TEST_PG` as the constrained `sonivo_app` connection to an isolated
PostgreSQL database. They verify Production rejects InMemory, rejects the
privileged principal, rejects a reviewed table without forced RLS, and serves
readiness with the constrained principal. Keep these connection strings local;
do not use production credentials in tests.

Transaction-pooler reuse is covered by
`RlsPolicyIntegrationTests.Runtime_role_does_not_leak_group_context_across_transactions_on_reused_connection`.
It reuses one open physical Npgsql connection across committed, rolled-back, and
subsequent Group-scoped transactions. The test checks backend PID stability,
fail-closed reads without context, malformed Group context, cross-Group read and
write denial, and the constrained runtime role. This simulates the backend reuse
relevant to transaction pooling; it does not run PgBouncer or verify a deployed
pooler configuration. Run it with the isolated PostgreSQL owner and runtime
connections used by CI, filtered to the test name above.

`RlsPolicyIntegrationTests.Retry_replays_whole_group_transaction_without_duplicate_writes_or_leaking_scope`
configures one retry only in the test DbContext, writes a Group-scoped row, then
throws a simulated PostgreSQL serialization failure before commit. It verifies
the whole operation runs twice, the row exists once, the transaction-local user
and Group settings are cleared after commit, and Group scope is applied inside
each attempt. This does not enable retries in production or simulate a network
failure, a lost commit acknowledgement, or a real PostgreSQL serialization race.
Run it with the isolated owner and constrained runtime connections used by CI.
`RlsHubInvocationIntegrationTests.Group_hub_invocation_uses_runtime_scope_and_rejects_a_nonmember`
also verifies the SignalR transaction filter sets and clears request scope.
It does not test two Group hub invocations on the same backend connection.

---

## Playwright policy (binding)

- Playwright is **required** for critical browser journeys — not optional.
- Primary E2E suite uses the **real** stack (no fake backend, no parallel auth).
- Do **not** mock away the HTTP API for the critical-path suite.
- Security edge cases (403/404/409/CSRF) stay primarily in API/Application tests.
- Rule: **every important end-user workflow must have at least one browser-level E2E path.**

### Current critical journeys (Phase 3.0)

Located under `e2e/`:

1. Register → authenticated session  
2. Login / logout  
3. Create Group → open shell → list membership  
4. Non-member cannot open another Group by URL  

Rename / soft-delete remain covered at Application/API layers until UI exists.

### Local E2E

```powershell
docker compose -f infra/compose.yaml up -d
./tools/scripts/db/apply-migrations.ps1
dotnet run --project apps/api/src/Sonivo.Api --launch-profile http
# other terminal:
cd web; npm run dev --workspace @sonivo/app
# other terminal:
cd e2e; npm ci; npx playwright install chromium; npm test
```

`apply-migrations.ps1` is strictly local and always targets the Compose
database on port 5433, even if an external migration connection is inherited in
the shell. It must not be used as a production migration mechanism.

Notes from the UI/UX redesign wave runs:

- `npm run dev` (Next) is interactive; for a deterministic full-suite run, build and serve the production app instead — from the repository root, run `NEXT_EXPORT=1 npm run build --workspace @sonivo/app`, then serve `apps/web/out` on port 5173 — and keep that server alive for the whole run.
- Do not run a production `next build` for `@sonivo/app` while its Next dev server is active; both use the app's default `.next` output. Stop dev before building, then restart it to regenerate development bundles. If a dev page returns HTML for JavaScript bundles (`Unexpected token '<'`), restart the dev server and verify the bundle content types before browser testing.
- For isolated browser checks beside an active Next server, set `NEXT_DIST_DIR=.next-e2e` on the second server and use a separate port (for example, 5174) with `API_ORIGIN` pointing to the isolated API. Set `Passkeys__AllowedOrigins` on that Development API to the exact browser origin; the default passkey allow-list only includes ports 5173. Run Playwright with `SONIVO_E2E_BASE_URL` set to the isolated browser origin.
- The API needs the test hook for journeys that confirm users out of band: `$env:Auth__EnableTestHook='true'` before `dotnet run`.
- Exercising the R2 blob path locally requires the dev-bucket credentials in the process environment (`R2__AccountId`, `R2__AccessKey`, `R2__Secret`, `R2__BucketName=sonivo-blobs-dev`); otherwise the API falls back to the filesystem store and file-Resource journeys run against disk.

### CI

GitHub Actions (`.github/workflows/ci.yml`) starts ephemeral PostgreSQL 16.6,
provisions the constrained runtime principal, applies migrations and reviewed
table grants, runs `verify-runtime-principal.sql` as `sonivo_app`, then runs API
tests, Next build, and Playwright. This verifies the CI database only; it does
not prove which database Render uses or that production has the same role,
migrations, grants, or policies. Production RLS requires the verifier to pass
through the exact deployed runtime connection after a separately approved
migration operation.

---

## Behavior focus

- Assert **observable outcomes** (state, returned DTOs, status codes, visible UI), not private methods.  
- Prefer fakes at Application ports over mocking EF internals.  
- One failing behavior per test name.  
- Never claim tests passed if they were not actually run.

---

## Priority for later vertical slices

### Phase 3.2 — Song / Arrangement / Link Resource (approved scope COMPLETED)

Authoritative matrix: [`PHASE-3.2-REPERTOIRE-SPEC.md`](../04-delivery/specs/PHASE-3.2-REPERTOIRE-SPEC.md) §11–§14. Nested Resource routes are the MVP contract. T-3.2.08 shipped sparse library E2E on `develop` (CI Playwright green).

| Layer | Focus |
| ----- | ----- |
| Domain | Song/Arr/Resource invariants (OriginKind, BPM, Label, Kind) |
| Application | AuthZ, Song cascade §8a, Resource ownership via Arr |
| API | 401/403/404/409/400 + CSRF; nested Resource get/patch/delete |
| Postgres | Composite FKs, filters, cascade tx, Kind nullability |
| Playwright (T-3.2.08 + T-3.2.06 **COMPLETE**) | **TC-LIB-01** Owner Song→Arr→**link** Resource; **TC-LIB-02** Owner Song soft-delete; **TC-LIB-03** non-member denied library URL; **TC-LIB-04** Owner file upload + download. **Deferred:** Member browser E2E; 409 conflict E2E |

RSVP Playwright is Phase 3.5 (**TC-RSVP-01**), not this closed 3.2 slice.

### Phase 3.3 — Setlist / Event apply (thin S2 COMPLETED)

Authoritative matrix: [`PHASE-3.3-THIN-SPEC.md`](../04-delivery/specs/PHASE-3.3-THIN-SPEC.md). Shipped on `develop` (PR #6).

| Layer | Focus |
| ----- | ----- |
| Application | AuthZ; item replace; Apply label copy; confirmReplace / expectedVersion 409; empty Setlist Apply 400 |
| API | HTTP contracts + CSRF on mutating verbs |
| Playwright (T-3.3.05 **COMPLETE**) | **TC-EVT-01** Owner Setlist compose → Event create → Apply → plan labels visible. **TC-EVT-02** Setlist edit does not change Event plan until re-apply. **Deferred:** Member browser E2E (needs invite seed); 409 E2E matrix |

### Phase 3.4 — Thin invites (COMPLETED)

Authoritative matrix: [`PHASE-3.4-INVITE-SPEC.md`](../04-delivery/specs/PHASE-3.4-INVITE-SPEC.md). Shipped on `develop` (PR #8). **TC-INV-01 COMPLETE:** Owner invite → second user accept → Member sees Event plan, no mutate chrome.

### Phase 3.5 — Thin RSVP (COMPLETED)

Authoritative matrix: [`PHASE-3.5-RSVP-SPEC.md`](../04-delivery/specs/PHASE-3.5-RSVP-SPEC.md). Shipped on `develop` (PR #10). **TC-RSVP-01 COMPLETE:** Owner Event with plan; invite Member; Member sets Yes; Owner sees that Member’s display name and Yes.

### Phase 3.6 — Thin Event PATCH + cancel (COMPLETED)

Authoritative matrix: [`PHASE-3.6-EVENT-SPEC.md`](../04-delivery/specs/PHASE-3.6-EVENT-SPEC.md). **TC-EVT-03 COMPLETE:** Owner PATCH Event title; Cancel event; Event absent from default list.

### Phase 3.7 — Thin People + Group lifecycle (COMPLETED)

Authoritative matrix: [`PHASE-3.7-PEOPLE-SPEC.md`](../04-delivery/specs/PHASE-3.7-PEOPLE-SPEC.md). **TC-PPL-01 COMPLETE:** Owner invites; second user accepts; Owner opens People, sees both names; Owner removes Member; Member visiting the Group URL sees not-found.

### Phase 3.8 — Thin invite hygiene (COMPLETED)

Authoritative matrix: [`PHASE-3.8-INVITE-HYGIENE-SPEC.md`](../04-delivery/specs/PHASE-3.8-INVITE-HYGIENE-SPEC.md). **TC-INV-02 COMPLETE:** Owner creates invite; People shows outstanding; Owner revokes; second user opening the old join URL sees invalid/expired.

### Phase 3.9 — Thin invite email (COMPLETED)

Authoritative matrix: [`PHASE-3.9-SMTP-SPEC.md`](../04-delivery/specs/PHASE-3.9-SMTP-SPEC.md). Existing invite journeys stay green without Gmail OAuth secrets. **TC-INV-03 COMPLETE:** Owner types an optional invitee email; invite is created; warning shows that email was not sent (local/CI has no `Gmail:*` / `PublicOrigin`).

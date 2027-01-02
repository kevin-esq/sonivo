# NOW — current work and Git checkpoint

## Current checkpoint — karaoke development plan (2027-01-02)

**Branch:** `docs/karaoke-development-plan`. **Status:** `docs/04-delivery/DEVELOPMENT-PLAN.md` is PROPOSED, awaiting owner review. Documentation only.

## Current checkpoint — seek inside the running stream (2027-01-02)

**Branch:** `perf/desktop-seek-in-place`. **Authorization:** owner approved commits, pushes, PRs and merges into `develop`; Tauri 2 accepted.
**Validation:** engine tests 8/8, clippy clean, window driven on Windows with 12 and 48 tracks. Listening quality not checked.

## Current checkpoint — performance and native feel (2027-01-02)

**Branch:** `perf/native-feel-review`. **Authorization:** owner approved commits, pushes, PRs and merges into `develop`.
**Validation:** node tests 6/6, web build, app tests 2/2, window driven on Windows. See `docs/03-architecture/DESKTOP-PERFORMANCE-REVIEW.md`.

## Current checkpoint — T-810 auth endpoint extraction (2027-01-02)

**Branch:** `refactor/t-810-core-auth-endpoints` (commit `34eb19e3` applied on `develop`). **Authorization:** owner approved commits, pushes, PRs and merges into `develop`.
**Validation:** solution build and CI; see the PR.

## Current checkpoint — desktop lyrics (2027-01-02)

**Branch:** `feature/desktop-lyrics`. **Authorization:** owner approved commits, pushes, PRs and merges into `develop`.
**Implementation:** COMPLETE. **Git checkpoint:** COMMITTED. **Remote:** PUSHED.
**Validation:** node tests 3/3, clippy clean, both windows driven on Windows. A real second monitor was not checked.

## Current checkpoint — desktop phase 2 (2027-01-02)

**Branch:** `feature/desktop-phase-2` (PR #412 merged into `develop` as `91f090ff`). **Implementation:** COMPLETE. **Human approval:** APPROVED for commit and PR. **Git checkpoint:** COMMITTED. **Remote:** PUSHED; PR into `develop`. **CI:** see the PR.
**Scope:** seek, restart, resampling, output pair per track, es/en/pt window, folder drag and drop.
**Validation:** engine tests 4/4, clippy clean, i18n test 1/1, window driven on Windows. Drag and drop, macOS, more than 2 outputs and audible quality not checked.

## Previous checkpoint — front polish and desktop audio spike (2027-01-01)

**Branch:** `feature/front-polish-karaoke` from `origin/develop` at `25224bd9`. **Implementation:** IN PROGRESS (desktop phase 2 started). **Human approval:** APPROVED for the local commit. **Git checkpoint:** COMMITTED. **Remote:** PUSHED; PR into `develop`. **CI:** see the PR.
**Scope:** web layout and copy fixes; `apps/desktop` engine and Tauri window (ADR-0121).
**Validation:** full Playwright run 116 passed, 8 failed, 5 skipped; the 8 passed on targeted reruns. Web build, app unit tests and engine tests passed. .NET tests were not run (no .NET changes).

## Consolidation and finishing batch

**Updated:** 2026-12-30. **Worktree:** `P:\repos\sonivo` (the only one). **Branch:** `fix/dependency-advisories-2026-12` from `origin/develop` at `d28901ef`.
**Authorization:** Owner approved consolidating worktrees with local commits, then finishing what is possible. Push, PR and merge are not authorized.
**Scope:** Dependency advisories, T-801, T-804, T-702, T-304, T-301, T-403, and first frontend fixes. See `docs/04-delivery/FINISH-PLAN.md`.
**Implementation:** IN PROGRESS. **Human approval:** APPROVED for the local commit (2026-12-31). **Git checkpoint:** COMMITTED. **Remote:** NOT PUSHED. **CI:** NOT RUN.
**Local commits awaiting review:** `feature/t-810-core-auth-endpoints` (`34eb19e3`), `docs/t808-close-and-t810` (`ba06798d`).
**Archive:** pre-consolidation patches and loose files are in `.scratch/worktree-archives/2026-12-30-consolidacion/` (not tracked).

## T-808 — shared v1 route group and relative `Location` links

**Updated:** 2026-12-02. **Worktree:** `P:\repos\sonivo-t808`. **Branch:** `feature/t-808-shared-v1-group`. **Base:** `origin/develop` at `379ab082` (PR #403 merged).
**Authorization:** Owner authorized T-808 implementation only. No commit, push, PR, or merge authorized.
**Scope:** Share one native `/api/v1` route group across extracted modules, preserve each module's `Program.cs` registration position, and generate seven named-route `Location` paths while retaining exact relative values. Keep Tasks' literal because no individual GET route exists.
**Implementation:** COMPLETE; awaiting review. **Human approval:** PENDING REVIEW. **Git checkpoint:** PENDING. **Remote:** NOT PUSHED. **CI:** NOT RUN.
**Baseline:** `dotnet test apps/api/tests/Sonivo.Api.Tests/Sonivo.Api.Tests.csproj --logger 'console;verbosity=normal'` passed 356/356. `--no-restore` was not a valid run because project assets were absent; a normal restore then ran the suite.
**Validation:** Baseline API suite passed 356/356. Characterization tests passed 11/11 against unchanged routes. After implementation, full API suite passed 360/360; solution build passed (10 projects, 0 errors, 3 NU1510 warnings); `git diff --check` passed. OpenAPI snapshot unchanged. The approved baseline comparer sorts only root-level `tags`; operation-level tag order remains significant. `graphify update .` was attempted and failed: `networkx.algorithms.community` has no attribute `louvain_communities`.
**Next action:** Human review. Git checkpoint remains pending; no commit, push, PR, or merge has occurred.

## T-805 follow-up and T-809 — monorepo hygiene batch

**Updated:** 2026-12-01. **Worktree:** `P:\repos\sonivo-api-structure`. **Branch:** `chore/monorepo-hygiene`. **Base:** `origin/develop` at `88541fc` (PR #402 merged).
**Scope:** Add E2E and API test workspaces, configure Turbo test tasks, update CI workspace installation, pin the E2E runner to Playwright 1.55's supported Ubuntu 24.04, reduce Docker build context, remove the obsolete `web/.gitignore`, add blame-ignore revisions, correct W18/W19 configuration comments, and record T-809's current dependency evidence. T-808 is excluded and remains a separate ticket/PR.
**Implementation:** IN PROGRESS pending CI rerun. **Human approval:** APPROVED for this batch and its publication. **Git checkpoint:** COMMITTED (`65c1517` plus this continuity update). **Remote:** PUSHED; [PR #403](https://github.com/kevin-esq/sonivo/pull/403) targets `develop` and includes the runner fix. **CI:** New run expected from this push; check PR #403 for live status.
**Validation:** `docker build -f infra/Dockerfile -t sonivo:workspace-hygiene-check .` passed, including `npm ci`, .NET publish, and Next static export. `npm run test --workspace=@sonivo/app` passed 2/2. Playwright discovery listed 129 tests in 54 files; it did not execute journeys. `npm ls vite launch-editor --all` found Vite `7.3.8` only and no `launch-editor`; Dependabot alert #4 remains open pending owner disposition. Turbo dry-run recognizes API, app, and E2E `test` scripts. `git diff --check` passed. Full .NET and Playwright suites were not run; CI will revalidate the runner fix.
**Next action:** Review the new PR #403 checks. Do not merge without separate owner approval. T-808 remains a separate follow-up.

## Previous checkpoint — T-807, merged PR #398

**Updated:** 2026-11-29. **Worktree:** `P:\repos\sonivo-api-structure`. **Branch:** `feature/t-807-api-v1-route-groups`. **Base:** `origin/develop` at `9b99320` (merged PR #397).
**Authorization:** Owner asked to implement the v1 feature/version organization recommendation and open a PR. Work remains isolated from `P:\repos\sonivo` and `P:\repos\sonivo-report`.
**Scope:** Native `/api/v1` route groups for the 15 extracted modules, namespaces aligned to `Endpoints/V1/<Capability>`, and request DTO files moved beside the owning modules. `Program.cs` inline Auth/Group routes remain out of scope. No dependency added; ADR-0120 remains binding.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED (`c049a2f`). **Remote:** MERGED as `3800283`. **CI:** PASSING (7 checks on PR #398).
**Validation:** Baseline API suite 356/356; solution build 10 projects, 0 errors, 3 existing NU1510 warnings; API suite 356/356; endpoint inventory unchanged. OpenAPI paths, operations, operation tags, and schemas unchanged; root `tags` array reordered only (6 lines), and its reviewed snapshot was updated. `git diff --check` passed.
**PR:** [#398](https://github.com/kevin-esq/sonivo/pull/398), base `develop`, head `feature/t-807-api-v1-route-groups`; merged as `3800283`.
**Next action at merge:** Review route-group ordering and `Location` coverage before scoping T-808. Superseded by the current checkpoint above.

## T-806 — Place API v1 endpoint modules under versioned feature folders

**Updated:** 2026-11-29. **Worktree:** `P:\repos\sonivo-api-structure`. **Branch:** `feature/t-806-api-v1-feature-folders`. **Base:** `origin/develop` at `9ebe6f0`.
**Authorization:** Owner asked to finish the versioned API feature-folder work and open a PR. Work is isolated from the original dirty worktree and T-804 worktree.
**Decision boundary:** ADR-0120 explicitly selected built-in route versioning/OpenAPI without a versioning package. The suggested Asp.Versioning adoption is deferred; changing that decision needs an explicit ADR amendment. This ticket covers mechanical moves only.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED (`0885e04`, `afef2ff`). **Remote:** MERGED. **CI:** PASSING (7 checks on PR #397).
**Validation:** Restore passed (10 projects, 0 errors, 3 NU1510 warnings); solution build passed (10 projects, 0 errors, 4 warnings); API suite passed 356/356, including route inventory and OpenAPI baseline; all 15 moved files are 100% renames; `git diff --check` passed. No package references changed.
**PR:** [#397](https://github.com/kevin-esq/sonivo/pull/397), base `develop`, head `feature/t-806-api-v1-feature-folders`; merged as `9b99320`.
**Next action:** Continue separate `Program.cs` extraction analysis after T-807 review. Asp.Versioning remains deferred under accepted ADR-0120.

## T-805 — Consolidate monorepo deployable and package layout

**Updated:** 2026-11-29. **Worktree:** `P:\repos\sonivo-monorepo`. **Branch:** `chore/monorepo-restructure-complete`. **Base:** `origin/develop` at `ee5cea2` (includes merged PR #395).
**Authorization:** Owner explicitly requests the complete physical folder restructure as one PR. Work stays in this isolated worktree; the dirty `P:\repos\sonivo` worktree remains untouched. The PR will contain implementation and path/config updates, not just a plan.
**Scope:** Move existing .NET, web, native-client, tooling, and deployment files into a coherent `apps/`, `packages/`, `tools/`, and `infra/` layout. Preserve runtime behavior, route/OpenAPI snapshots, RLS, auth, CSRF, SignalR, worker registration, and deployment semantics. Keep `.scratch/NOW.md` tracked and retain the canonical ADR ledger.
**Baseline:** .NET Domain 251/251, Application 254/254, API 356/356. Integration 104/127; 23 pre-existing failures from missing `sonivo_rls_reader`, stale `Groups.ArchivedAt`, and local runtime-role grants. Do not modify the shared local database to hide these failures.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED. **Remote:** MERGED in PR #396. **CI:** PASSING on the merged PR. A prior E2E run exposed a relocated static-export host path; the PR corrected it before merge.
**Validation:** API 356/356, Domain 251/251, Application 254/254; web build and app tests 2/2; lyrics migration build; Docker image and Compose checks pass; 284 Markdown files scanned with 0 broken links; English-doc tests 6/6 and scan passes against PR base; `git diff --check` passes. Local integration baseline remains 104/127 with 23 existing DB setup/schema/grant failures. Android/iOS builds unavailable on this Windows host. Endpoint inventory and OpenAPI snapshots unchanged.
**PR:** [#396](https://github.com/kevin-esq/sonivo/pull/396), base `develop`, head `chore/monorepo-restructure-complete`.
**Next action at merge:** None. T-805 is complete; status was stale in BOARD and has been corrected.

## Monorepo architecture plan reconciliation — documentation PR

**Updated:** 2026-11-29. **Worktree:** `P:\repos\sonivo-monorepo`. **Branch:** `chore/monorepo-restructure`. **Base:** `origin/develop` at `05a0623854f2873db2f666bb0637a795367b395a`.
**Authorization:** Owner requested the verified monorepo plan consolidated in one reviewable PR. Scope follows the supplied Phase 0 task: update planning documents and continuity state only. Product-code moves, history rewriting, dependency installation, and infrastructure changes are outside this checkpoint.
**Implementation:** COMPLETE. **Human approval:** PENDING PR review. **Git checkpoint:** COMMITTED (`da12689`; checkpoint update follows). **Remote:** PUSHED. **CI:** RUNNING; English documentation check passed, four checks pending at last query.
**Current change:** Reconciled T-203 and API versioning/OpenAPI planning status with merged PRs #393 and #394. Kept existing verified phase/ticket plan; no duplicate ticket set.
**PR:** [#395](https://github.com/kevin-esq/sonivo/pull/395), open against `develop`; no merge authorized.
**Next action:** Review PR #395 checks. Stop before merge or later-phase implementation.

## T-203 — Add OpenAPI drift gate and review client generation

**Updated:** 2026-11-29. **Worktree:** `P:\repos\sonivo-openapi-drift`. **Branch:** `chore/t-203-openapi-drift`. **Base:** `origin/develop` at `05a0623` (PR #394 merged).
**Authorization:** Owner directed T-203 implementation and delivery in one PR; owner later merged #394.
**Scope:** Add an explicit CI step for the existing OpenAPI baseline test; record the client compatibility and generator/license review. No generated clients, dependencies, API behavior, or client source changes.
**Decision proposed for review:** Keep `tests/Sonivo.Api.Tests/Snapshots/openapi-v1.json` as the drift artifact. Defer generation until auth, nullability, and Problem Details contracts are described and representative output is reviewed for web, Android, and iOS.
**Validation:** `dotnet restore Sonivo.slnx` passed (10 projects, 3 existing NU1510 warnings); Release solution build passed (10 projects, 0 errors, 3 warnings); focused OpenAPI baseline test passed 1/1; API suite passed 356/356; `git diff --check` passed; English documentation check found no candidates in 63 added Markdown lines. No generated output or dependency was added. A deliberate snapshot-mutation command was blocked by execution policy before execution; no mutation occurred.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED (`65971dd`, `a9a24a6`; checkpoint commit `a388bc4`). **Commit:** YES. **Push:** YES. **Uncommitted changes:** NO. **Remote:** MERGED. **PR:** [#394](https://github.com/kevin-esq/sonivo/pull/394), merged into `develop` as `05a0623`. **CI:** Latest observed `develop` runs passed Security, CodeQL, and CI.

## T-201 — Implement approved API v1 route policy (merged PR #393)

**Updated:** 2026-11-28. **Worktree:** `P:\repos\sonivo-versioning`. **Branch:** `feature/t-201-api-versioning`, based on merged `origin/develop` at `556ab83` (PR #392).
**Authorization:** Owner explicitly approved ADR-0120 and implementation in one PR. No merge authorized.
**Scope:** Canonical `/api/v1` REST routes; legacy aliases until three months after first public v1 release; web/Android/iOS client migration; OpenAPI JSON only in Development and Staging. Health, hubs, signed admin, Stripe webhook, Google callbacks, and OpenID Connect routes remain unchanged.
**Implementation:** COMPLETE locally. Added pre-routing legacy path rewrite, explicit v1 OpenAPI registration, web/Android/iOS route migration, API tests and snapshots, and ADR/API/ticket updates. No new dependencies added.
**Validation:** Baseline API suite passed 350/350. Final API suite passed 356/356; Release solution build passed (10 projects, 0 errors, 3 existing NU1510 warnings); web tests passed 2/2; Android `:app:compileDebugKotlin --offline` passed. Full solution tests: Domain 251/251, Application 254/254, Integration 104/127 (23 failed against local PostgreSQL: missing `sonivo_rls_reader` and stale schema missing `Groups.ArchivedAt`), API 356/356. No DB or unrelated code changes. OpenAPI Development baseline and Staging endpoint-registration test passed; OpenAPI is identical to baseline except canonical `/api/v1` path changes (136 paths); inventory snapshot remains 178 endpoints. `git diff --check` passed; changed-document relative links resolved. Web lint/typecheck/build and Playwright were unavailable because workspace dependencies are absent; iOS build unavailable because Swift/Xcode is absent on Windows. `dotnet restore Sonivo.slnx` restored existing dependencies only; no project dependencies changed. PR CI run `46233859426` passed the English documentation check but failed 3 E2E tests (121 passed, 5 skipped): logout request counting, role-assignment request interception, and calendar-feed URL expectation still used legacy paths. Updated those assertions to canonical `/api/v1`; rerun pending.
**Human approval:** APPROVED by owner on 2026-11-29. **Git checkpoint:** COMMITTED (`0f78424`, `c752dd7`, `ccbf75a`, `ed2ec89`). **Remote:** MERGED into `develop`. **PR:** [#393](https://github.com/kevin-esq/sonivo/pull/393), merged as `5618e84`. **CI:** PASSING (7 checks); E2E route assertions were updated to `/api/v1` before merge.

## T-103/T-104/T-105 — Batch translation

**Updated:** 2026-11-29. **Worktree:** `P:\repos\sonivo-t102-pr`. **Branch:** `docs/t-103-105-translation-batch`. **Base:** `origin/develop` now includes merged PR #390 (`8170c88`).
**Scope:** Translated seven verified documents and updated ticket tracking. Preserved evidence, legal qualifications, citations, paths, examples, and localized UI/user content.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED (`ca80450`, `57fe4ae`). **Commit:** YES. **Push:** YES. **Uncommitted changes:** NO. **Remote:** MERGED. **CI:** PASSING (6/6 on PR #390).
**PR:** [#390](https://github.com/kevin-esq/sonivo/pull/390), merged into `develop` as `8170c88` on 2026-11-29.

## T-106/T-107/T-108 — Phase 1 hygiene closeout

**Updated:** 2026-11-29. **Implementation worktree:** `P:\repos\sonivo-t102-pr`. **Branch:** `chore/phase-1-hygiene-closeout`, based on `origin/develop` at `8170c88dda8d6c31aba5941c0ff60d35b2cbd9cf`.
**Scope:** Add a dependency-free English-prose diff check; define documentation status labels and contribution entry points; remove 102 `.scratch/shots/*.png` files from the Git index while preserving local copies; reconcile merged ticket status for PRs #388–#390. No product code, runtime config, dependencies, provider, or database changes.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED (`7ef9da2`, `67de91b`, `2ace82b`, `f2cc7ff`, plus the checkpoint commit). **Commit:** YES. **Push:** YES. **Uncommitted implementation changes:** NO. **Remote:** MERGED. **CI:** PASSING (7/7 checks on PR #391).
**Validation:** T-106 tests passed 5/5; its changed-Markdown scan reported no candidates. `git diff --check` passed. Changed Markdown relative links resolved. T-108 untracked exactly 102 PNGs; all local copies remained and the existing ignore rule applied. No PNG paths or filenames were found in repository text references.
**PR:** [#391](https://github.com/kevin-esq/sonivo/pull/391), merged into `develop` as `40879eb9bf091c58d4e50666471200ce128b834a` on 2026-11-29.
**Status reconciliation:** This commit updates the Board and ticket metadata to match merged PR #391. **Worktree:** `P:\repos\sonivo-phase1-closeout`. **Branch:** `docs/phase-1-hygiene-merged`. **Git checkpoint:** COMMITTED (`7303d59`). **Commit:** YES. **Push:** YES. **Uncommitted changes:** NO. **Remote:** PR #392 open against `develop`. **CI:** on `7303d59`, English documentation check passed; backend, frontend, SCA, and CodeQL were pending when this checkpoint was prepared. Recheck after this checkpoint commit. **Next action:** query PR #392 checks.

## T-202 — Capture reproducible OpenAPI baseline

**Updated:** 2026-11-27. **Worktree:** `P:\repos\sonivo-readiness`. **Branch:** `docs/architecture-readiness-pr`, based on `origin/develop` at `6f544c5`.
**Scope:** Added an authenticated Development OpenAPI snapshot test, a sorted JSON baseline, and API contract notes. No production source or dependencies changed.
**Evidence:** Snapshot declares OpenAPI 3.1.1 and has 136 paths. It includes health, client-error, and signed admin routes; excludes SignalR hubs, the OpenAPI route, and API/SPA fallbacks. OpenAPI currently has no security scheme/requirement declarations and does not consistently declare Problem Details errors; `EndpointInventoryTests` continues to guard authorization/rate-limit metadata.
**Validation:** Focused OpenAPI + endpoint inventory tests passed 2/2. Full API suite passed 350/350. Release solution build passed: 9 projects, 0 errors, 4 warnings. `git diff --check` passed. Graphify update failed because NetworkX lacks `louvain_communities`; generated output remains untracked and out of scope. No full solution test run.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED in the architecture-readiness batch. **Commit:** YES. **Push:** YES. **Uncommitted changes:** NO. **Remote:** MERGED. **CI:** passed before merge.
**PR:** [#388](https://github.com/kevin-esq/sonivo/pull/388), merged into `develop` as `fde897d` on 2026-11-28.
**Next action:** T-502 remains the pre-cutover host capability gate; it does not block unrelated product work.

## T-501 — Resolve API host and release topology

**Updated:** 2026-11-27. **Worktree:** `P:\repos\sonivo-readiness`. **Branch:** `docs/architecture-readiness-pr`, based on `origin/develop` at `6f544c5`.
**Scope:** Document current deployment and owner-confirmed Hetzner target; no source, service configuration, provider, DNS, secret, or database changed.
**FACT:** Render is the current live `develop` deployment using Neon `staging`; the owner says final production release on `main` follows product readiness. The owner reconfirmed Hetzner as the future API host, retaining accepted ADR-0069.
**FACT:** The repository already has a .NET 10/API + static-export Dockerfile, a PostgreSQL-only development `compose.yaml`, and a Hetzner/Caddy production compose file. Render has separate Node Next.js and Docker API services. SmarterASP was compared as an alternative only; no SmarterASP plan was selected.
**PROPOSAL:** Keep Render until product readiness and the approved `main` production cutover. Keep the accepted Hetzner + Caddy API and Vercel BFF topology. T-502 must verify the selected Hetzner plan, cost, operations, SignalR, worker, health, migration, data, and rollback behavior before cutover.
**OPEN QUESTION:** What Hetzner server size and monthly budget should T-502 validate? This does not reopen ADR-0069 or block unrelated product functionality.
**Implementation:** COMPLETE and merged. **Human approval:** APPROVED by merge. **Git checkpoint:** COMMITTED in PR #388. **Commit:** YES. **Push:** YES. **Uncommitted changes:** NO. **CI:** passed before merge. No provider or deployment mutation.
**PR:** [#388](https://github.com/kevin-esq/sonivo/pull/388), merged into `develop` as `fde897d` on 2026-11-28.
**Next action:** Keep T-502 as a pre-cutover gate; it does not block unrelated product functionality.

## T-303 — Prove safe database retry boundaries under RLS

**Updated:** 2026-11-27. **Worktree:** `P:\repos\sonivo-t401`. **Branch:** `feature/t-303-database-retry-rls`, based on `origin/develop` at `9a58dcc5f83778d12469c2cf8f8585c3ba497c9e`.
**Authorization:** Owner authorized T-303 implementation, one local commit, push of this branch, and one PR. No merge, production retry policy, or database configuration is authorized.
**Scope:** Added a PostgreSQL integration test with one test-only retry, a simulated serialization failure after a Group-scoped write, retry of the whole transaction, and checks for one persisted row and cleared transaction-local user/Group context. Documented the test's simulation limits.
**Implementation:** COMPLETE and merged to `develop` as PR #387, merge commit `6f544c5`. Product source and package references unchanged; retry strategy exists only in the test options.
**Validation:** Release solution build passed (10 projects, 0 errors, 4 warnings). Full Release test run passed: Domain 251/251, Application 254/254, Integration 127/127, API 349/349. Tests used a disposable PostgreSQL 16.6 container provisioned with the CI bootstrap, migrations, grants, and runtime-principal verifier; the container was removed after the run. `git diff --check` passed. `graphify update .` failed because installed NetworkX lacks `community.louvain_communities`; its generated untracked output remains out of ticket scope.
**Human approval:** APPROVED for this test-only implementation and PR.
**Git checkpoint:** COMMITTED (`eadb94b` implementation; `7c5b615` checkpoint; `cbe63fc` PR publication). **Commit:** YES. **Push:** YES. **Uncommitted:** NO in the ticket worktree. **Remote:** MERGED.
**PR:** [#387](https://github.com/kevin-esq/sonivo/pull/387), merged into `develop` as `6f544c5` on 2026-11-28.
**CI:** PASSING (6/6): Backend, Frontend, SCA, Analyze, CodeQL, and Playwright E2E.
**Next action:** Do not enable production retries without separate approval.

## T-401 — Transaction-pooler RLS regression coverage

**Updated:** 2026-11-22. **Worktree:** `P:\repos\sonivo-t401`. **Branch:** `test/t-401-rls-pooler-coverage`, based on `origin/develop` at `3f92c3e0acaef9584335ed5e84184cbd3dc0a672`.
**Authorization:** Owner authorized T-401 test and required documentation changes, local commits, one branch push, and one PR. No production-code, database/provider, or merge changes are authorized.
**Scope:** Added a PostgreSQL RLS test using `EfGroupDatabaseScope` over one open Npgsql connection. It checks constrained runtime role, stable backend PID, sequential Group A/B read/write isolation, context clearing after commit/rollback, fail-closed missing context, and malformed Group context. `TESTING.md` documents the simulation and its limit; T-303 records the proven dependency boundary.
**Implementation:** COMPLETE and merged through PR #383.
**Validation:** `dotnet restore Sonivo.slnx` passed with existing project references; no package references changed. `dotnet build Sonivo.slnx --no-restore` passed (9 projects, 0 errors, 3 warnings). Local focused RLS tests could not validate against the isolated fixture because `SONIVO_TEST_PG` / `SONIVO_RLS_TEST_PG` were unset; no database was changed. PR #383 CI passed all six checks, including backend tests, before merge.
**Human approval:** APPROVED for this ticket's scope and publication.
**Git checkpoint:** COMMITTED (`d65cabf`, test and required docs). **Commit:** YES. **Push:** YES. **Uncommitted changes:** NO. **Remote:** PUSHED.
**PR:** [#383](https://github.com/kevin-esq/sonivo/pull/383), merged into `develop` as `9a58dcc`.
**CI:** PASSING (6/6 checks) before merge.
**Next action:** T-303 test-only retry boundary coverage.

## Proposed multi-client architecture plan

**Updated:** 2026-11-22. **Worktree:** `P:\repos\sonivo-architecture-plan`. **Branch:** `docs/architecture-multiclient-plan`, based on current `origin/develop` at `0357eb1a779a5e051e89a97ec6fe05cbc6e1b36c`.
**Authorization:** Owner requested Phase 0 analysis, documentation, ticket files, local commits, push, and one PR. No product implementation, file moves, provider changes, or PR merge are authorized.
**Scope:** Proposed R1–R7 verification, nine phases, individual backlog tickets, six non-binding decision drafts, and index/checkpoint links. See [`docs/04-delivery/README.md`](../docs/04-delivery/README.md), [`MASTER-PLAN.md`](../docs/04-delivery/MASTER-PLAN.md), and [`BOARD.md`](../docs/04-delivery/BOARD.md).
**Implementation:** COMPLETE for Phase 0 documents only. **Human approval:** APPROVED for documentation PR review. **Git checkpoint:** COMMITTED. **Commit:** YES (planning commits and this checkpoint update). **Push:** YES. **Uncommitted changes:** NO. **Remote:** PUSHED. **CI:** NOT RUN locally; PR check state not queried.
**PR:** [#380](https://github.com/kevin-esq/sonivo/pull/380) is open against `develop`; no merge was performed.
**Next action:** owner reviews PR #380. Do not start Phase 1 until separately authorized.

## T-101 — Document source reconciliation

**Updated:** 2026-11-22. **Worktree:** `P:\repos\sonivo-architecture-plan`. **Branch:** `docs/t-101-doc-source-reconciliation`, based on `docs/architecture-multiclient-plan` at `126931c`.
**Authorization:** Owner authorized T-101 documentation changes, local commits, one branch push, and one PR. No code changes or merge are authorized.
**Overlap:** Merged PR #379 (`0357eb1`) already reconciled Phase 4 status in `CONTEXT.md`, `DEPLOYMENT.md`, and the RLS phase specification. This work did not repeat those edits.
**Implementation:** COMPLETE. Clarified canonical product requirements vs. redesign context and canonical visual direction vs. implementation guide. Updated T-101 and BOARD.md; no file moves, translations, or product-code changes.
**Validation:** Relative Markdown links in changed files pass; `git diff --check` passes; `dotnet build Sonivo.slnx --no-restore` passes (10 projects, 0 errors, 4 warnings). No tests or UI builds run.
**Human approval:** APPROVED for this documentation ticket, local commits, push, and PR creation.
**Git checkpoint:** COMMITTED (`fbc98b1`, `e13810d`, `cd53db6`; follow-up PR checkpoint pending). **Remote:** PUSHED to `origin/docs/t-101-doc-source-reconciliation`.
**PR:** [#382](https://github.com/kevin-esq/sonivo/pull/382) is open against `develop`. It carries only the T-101 delta from merge base `126931c`; #381 remains merged into the plan branch only.
**CI:** PENDING; review PR #382 checks.
**Open question:** `docs/01-product/PRODUCT.md` still says Song/Arrangement/Resource code has not started; assess a separate status correction.

## Phase 4 closeout status reconciliation

**Updated:** 2026-11-22. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `docs/phase-4-status-reconciliation`, based on merged PR #378 (`b31f607`).
**Authorization:** Owner requested reconciliation of the remaining phase and operational records as one PR. No Render or Neon changes are authorized or performed.
**Scope:** Record merged completion evidence for Phases 4.0–4.2; clarify the manual production migration control and recovery rehearsal boundaries. Keep the future `main` cutover and SmarterASP.NET work deferred.
**FACT:** PR #282 delivered the accepted Phase 4 product/security scope; PR #283 restored critical E2E coverage and passed 6/6 checks. Phases 4.0 and 4.1 are complete on `develop`.
**FACT:** T-4.2.07 PR #378 merged as `b31f607`. Render deployment `dep-dc1flam417fc73bgh2kg` is live; readiness returned 200 and logs recorded the verifier success event. Local Release suite passed 979/979; build passed (10 projects, 0 errors, 3 NU1510 warnings). PR #378 backend, frontend, SCA, CodeQL, and Analyze checks passed; Playwright was pending at last query and no frontend behavior changed.
**FACT:** T-4.2.04–07 rollout gates are complete; T-4.2.02 is verified against Render's actual configured principal. Migration ordering remains manual and is not enforced by CI or Render. Isolated migration `Up`/`Down` and API startup-failure/recovery rehearsals passed; production fault injection, Render image rollback, and Neon PITR were not performed.
**Separate backlog:** 19 open Dependabot PRs target `main`; no GitHub issues are open. These dependency updates are outside this phase-closeout PR. The owner deferred the `main` cutover until the product is ready.
**Implementation:** COMPLETE locally; documentation only. **Human approval:** APPROVED for one PR. **Git checkpoint:** PENDING. **Remote:** NOT PUSHED. **CI:** NOT RUN for this documentation PR.

## T-4.2.06 — Public, bootstrap, realtime, and background RLS flows

**Updated:** 2026-11-20. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `feat/t-4-2-06-isolation-exceptions`, based on `origin/develop` at merged T-4.2.05 commit `92dac37`.
**Authorization:** Owner approved the implementation, including the Render Blueprint setting, and authorized commit, push, PR creation, and merge of PR #374.
**Spec:** [`PHASE-4.2-POSTGRESQL-RLS-SPEC.md`](../docs/04-delivery/specs/PHASE-4.2-POSTGRESQL-RLS-SPEC.md) §T-4.2.06. Initial scope: live PostgreSQL tests for bounded public, invitation, bootstrap, hub, export/report, and background paths; no product behavior or policy changes unless a failing test proves a defect.
**Implementation:** COMPLETE on `develop` through PR #374 (`d6853c0`). Added seven live PostgreSQL scenarios for public branding (current/historical/unknown slugs and public DTO fields), rejected bootstrap scope, invitation acceptance/non-enumeration, real Group and PracticeRoom hub invocations, own-data and Group repertoire reports, and digitization background execution. Primary audit fixed test setup issues and found one product defect: current-slug Group reads were allowed, but GroupBranding reads required a history row; new reversible migration adds only the matching current-slug selector.
**Validation:** Release integration build passed (5 projects, 0 errors, 3 NU1510 warnings); Release solution build passed (10 projects, 0 errors, 3 NU1510 warnings). Focused RLS suites passed 35/35 on isolated PostgreSQL 16.6 at localhost:5434; constrained runtime-principal verifier passed; `git diff --check` passed. No shared database or Playwright used.
**Boundaries:** Tests call actual handlers/hub methods and the hub filter, not full HTTP middleware. NotificationHub exposes no client-invokable methods; no separate invocation-scope test applies. Digitization uses fake blob/transcriber; no external storage or transcription. PR #378 later verified Render's deployed runtime principal, readiness, and success log. The migration process remains manual; Render image rollback and Neon PITR were not simulated. SmarterASP.NET remains future. ADR-0069 remains the accepted target topology. Neon branch `production` is not Render's active database.
**Human approval:** APPROVED. **Git checkpoint:** COMMITTED (`9925f7c`, `3e2f03d`; this checkpoint update). **Remote:** PUSHED to `origin/feat/t-4-2-06-isolation-exceptions`; [PR #374](https://github.com/kevin-esq/sonivo/pull/374) merged as `d6853c0` to `develop`. **CI:** 6/6 checks passed. No frontend changed in #374.

## T-4.2.05 — PostgreSQL isolation matrix

**Updated:** 2026-11-20. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `feat/t-4-2-05-isolation-matrix`, based on `origin/develop` at `0559da9`.
**Authorization:** Owner authorized implementation, commit, push, PR, and merge; PR #373 merged as `92dac37` on 2026-11-20.
**Spec:** [`PHASE-4.2-POSTGRESQL-RLS-SPEC.md`](../docs/04-delivery/specs/PHASE-4.2-POSTGRESQL-RLS-SPEC.md) §T-4.2.05; scope is PostgreSQL isolation tests only.
**Implementation:** COMPLETE locally. Added live tests for malformed Group scope, Resource-to-Arrangement-to-Group RLS ancestry, member Resource visibility, runtime cross-Group read/write denial, the bounded slug selector, item deny-grant and custom-role behavior through application handlers while RLS permits row access, and indistinguishable RLS rejection for foreign versus missing RSVP Event IDs. Product code, migrations, and policies unchanged.
**Validation:** Release `RlsPolicyIntegrationTests` + `RlsTransactionScopeTests` passed 28/28 on isolated PostgreSQL 16.6 at localhost:5434; baseline passed 23/23 in Debug and Release before changes; runtime-principal verifier passed; `git diff --check` passed. No Playwright run; no frontend changes. CI reported green by owner and was not re-queried.
**Boundaries:** The slug selector reveals the exact requested slug by design and hides unrelated Groups. No direct UNIQUE collision probe was added: it would exercise arbitrary SQL, outside ADR-0086's guarantee. Migration-role visibility is tested, while the existing runtime verifier and role-privilege test cover constrained runtime attributes and grants; no claim that the test alone validates migration operations.
**Open gates:** T-4.2.06 and T-4.2.07 were subsequently merged in PRs #374 and #378. Direct UNIQUE-conflict SQL remains intentionally untested because the bounded lookup is the intended application path and ADR-0086 excludes arbitrary SQL from RLS guarantees. No shared database used for final validation.
**Human approval:** APPROVED. **Git checkpoint:** COMMITTED (`6e19dab`, `8fa3b5e`). **Remote:** PUSHED; [PR #373](https://github.com/kevin-esq/sonivo/pull/373) merged to `develop` as `92dac37`. **CI:** 6/6 checks passed.

## T-API-ERRORS-03 — fixed Billing detail and redact client report text

**Updated:** 2026-11-20. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `feat/t-api-errors-03-billing-detail-and-redaction`, based on `origin/develop` after PR #371.
**Authorization:** Owner authorized implementation, local commits, push, and one PR; merge is not authorized.
**Scope:** Replace legacy Billing `detail` with fixed safe English text while preserving status/title/type/code. Redact common URL, email, token, and ID patterns from client report Source/Message before logging. Preserve normalization, 60/500 limits, discarded legacy Url/Stack/UserId, authentication, CSRF, rate limit, and 202 response.
**Implementation:** COMPLETE. Billing clients/tests assert `billing_active_plan_required` and fixed `detail`. Client report logs redact absolute and query/fragment URLs, emails, Bearer/JWT values, GUIDs, long hex, and base64-shaped values. No dependencies added.
**Validation:** Baseline API tests passed 5/5. Final solution build passed (10 projects, 0 errors, 2 NU1510 warnings); API suite passed 345/345, including EndpointInventoryTests; focused redaction/report tests passed 13/13; web API-error tests passed 2/2; `git diff --check` passed; endpoint inventory snapshot unchanged. Development OpenAPI matched byte-for-byte at 158,605 bytes (SHA-256 `70A25BF74CD3CFCE50AE15B51BD62E87B4B489E15FF87FEA1721D69BC2184310`). Billing Playwright E2E was not run locally.
**Risk:** Pattern redaction does not identify names or arbitrary free text; some unusual alpha-only encoded values may not match. `Message` can still contain personal information outside recognized patterns.
**Human approval:** APPROVED for implementation, commits, push, and one PR; merge is not authorized. **Git checkpoint:** COMMITTED (`18fac31`, `2c80e0d`, `b73b063`, `f84eb07`, plus this PR record). **Remote:** PUSHED to `origin/feat/t-api-errors-03-billing-detail-and-redaction`. **PR:** [#372](https://github.com/kevin-esq/sonivo/pull/372), open against `develop`; do not merge. **CI:** PENDING (four checks pending at last query).

## T-WEB-ERRORS-01 — rely on stable Billing code and trim client reports

**Updated:** 2026-11-19. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `feat/t-web-errors-01-code-only`, based on `origin/develop` at merged PR #370.
**Authorization:** Owner authorized this ticket, local commits, push, and one PR; merge is not authorized. Do not push until the latest `develop` CI run passes.
**Scope:** Map Billing failures only by `billing_active_plan_required`. Stop sending URL and stack to `POST /api/client-errors`; retain Source and Message, capped at 500 characters. No API or localized copy changes.
**Privacy review:** `ErrorEvent.message`, `Error.message`, and rejection text are sent without redaction and may include URLs, tokens, or user input. Truncation limits length, not content.
**Implementation:** COMPLETE locally. `ApiError` still preserves `code` and `supportId`; the current localized error copy does not show `supportId`. Showing it as a support reference is a future UX idea only.
**Validation:** Baseline web tests passed 2/2; final API-error and telemetry tests passed 3/3. `git diff --check` passed. Lint/typecheck not run because `turbo` and `tsc` are absent; no dependencies installed. Latest `develop` CI run: Frontend and Backend passed; Playwright E2E remains in progress.
**Human approval:** APPROVED. **Git checkpoint:** COMMITTED (`a1fcae3`, `4d46793`, plus this record). **Remote:** NOT PUSHED. **CI:** PENDING.

## T-API-ERRORS-02 — fixed safe detail by error code (stage 2)

**Updated:** 2026-11-19. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `feat/t-api-errors-02-safe-detail`.
**Authorization:** Owner authorized implementation, local commits, push, and one PR; merge is not authorized.
**Scope:** Return fixed, safe English `detail` by stable error `code`; preserve HTTP status, title, type, code, supportId, and traceId. Keep the Billing compatibility detail `billing-active-plan-required` until the web fallback is removed. Direct API Problem Details catches log exception details with supportId and traceId.
**Implementation:** COMPLETE. Added 405 `method_not_allowed`; centralized safe details including mobile errors; replaced the four direct `Results.Problem(detail: ex.Message)` responses with fixed details and protected correlated logging. Updated API expectations that asserted old exception text. Roster row results, hub exception messages, and Application/Domain messages remain out of scope.
**Validation:** Solution build passed (10 projects, 0 errors, 2 NU1510 warnings). API suite passed 333/333; `EndpointInventoryTests` passed in the suite. OpenAPI Development comparison was identical at 158,605 bytes (SHA-256 `70A25BF74CD3CFCE50AE15B51BD62E87B4B489E15FF87FEA1721D69BC2184310`). `git diff --check` passed. No dependencies installed.
**Human approval:** APPROVED (owner authorized implementation, commits, push, and one PR; no merge). **Git checkpoint:** COMMITTED (`8f6c6c6`, `bb01f65`, `26dd478`). **Remote:** PUSHED to `origin/feat/t-api-errors-02-safe-detail`; [PR #370](https://github.com/kevin-esq/sonivo/pull/370) is open against `develop`; do not merge. **CI:** PENDING (Security passed; CI and CodeQL pending at last check).

## T-API-ERRORS-01 — stable API error codes and support ID (stage 1)

**Updated:** 2026-11-19. **Worktree:** `P:\repos\sonivo-arch`. **Branch:** `feat/t-api-errors-01-stable-codes`.
**Authorization:** Owner authorized implementation, local commits, push, and one PR; merge is not authorized.
**Spec:** Owner-authorized stage 1. Add stable `code` and correlated `supportId`; preserve status, title, type, and detail. Update the web client and billing marker handling. No dependency additions.
**Scope:** API Problem Details, direct JSON error responses, correlation logs, API/web tests, and web `ApiError` fields. Mobile response codes remain unchanged. `AppException.Message` cleanup is deferred.
**Implementation:** COMPLETE.
**Stage 1 progress:** Backend codes and support ID are implemented. `billing_active_plan_required` is recognized with the legacy detail fallback. Unexpected HTTP exceptions return generic 500 Problem Details; support ID and trace ID are captured in the same log event. Web client exposes code/supportId.
**Validation:** Baseline API tests passed 21/21. Final solution build passed (10 projects, 0 errors, 2 NU1510 warnings); API suite passed 330/330, including EndpointInventoryTests; endpoint inventory test passed 1/1; web tests passed 2/2; `git diff --check` passed. Development OpenAPI matched baseline commit `1b4bce3` byte-for-byte at 158,605 bytes (SHA-256 `70A25BF74CD3CFCE50AE15B51BD62E87B4B489E15FF87FEA1721D69BC2184310`). Lint and TypeScript check were unavailable because `turbo` and the TypeScript compiler are absent in this worktree; no tools or packages were installed.
**OPEN QUESTION:** HTTP 405 method-mismatch responses have no stable code in this stage.
**Human approval:** APPROVED (owner authorized implementation, commits, push, and one PR; no merge). **Git checkpoint:** COMMITTED (`87e8ccb`, `efa2dfb`, `22afb74`). **Remote:** PUSHED to `origin/feat/t-api-errors-01-stable-codes`. **PR:** [#369](https://github.com/kevin-esq/sonivo/pull/369), open against `develop`; do not merge. **CI:** NOT RUN locally; latest remote checks on `22afb74`: 5 passed, Playwright pending.

## T-ARCH-PROGRAM-01 — endpoint inventory safety net (Stage 0)

**Updated:** 2026-11-18. **Worktree:** P:\repos\sonivo-arch. **Branch:** feat/t-arch-program-01-dtos-helpers.
**Stage 1 progress:** Complete. DTO move and shared-helper extraction committed in two local commits.
**Stage 1 validation:** API suite passed 323/323, including EndpointInventoryTests. Solution build passed (10 projects, 0 errors, 2 NU1510 warnings). Inventory snapshot unchanged; git diff --check passed.
**Stage 2 progress:** OpenAPI JSON at 865650c and 32460d0 is identical; health/client-error and realtime mappings extracted in commits 4af6972 and 375e522. After each: solution build 10 projects, 0 errors, 3 warnings; API suite 323/323; inventory snapshot unchanged.
**Stage 3 progress:** Task endpoints and `ToTaskResponse` extracted in commit 6f70e5e. Solution build passed (10 projects, 0 errors, 2 NU1510 warnings); API suite passed 323/323; OpenAPI documents identical at 158,605 bytes; inventory snapshot unchanged.
**Stage 4 progress:** Extracted activity, setlist, and event/RSVP/calendar endpoint mappings in commits c01b402, 5541425, and 84de625. Solution build passed (10 projects, 0 errors, 2 NU1510 warnings); API suite passed 323/323; OpenAPI documents identical at 158,605 bytes; inventory snapshot unchanged.
**Stage 5 progress:** Repertoire song/arrangement and resource/grant mappings extracted in commits a670373 and cc1ff64. After each: solution build passed (0 errors; existing warnings), API suite passed 323/323, OpenAPI identical at 158,605 bytes, and inventory snapshot unchanged.
**Stage 6 progress:** Extracted feature, report, presence, and plan-catalog/usage endpoint mappings in commits 8b211a6, a36864a, d310390, and 92efa9c. API suite passed 323/323 after each code commit; solution builds passed; sorted Development OpenAPI remained identical at 158,605 bytes; endpoint inventory snapshot unchanged.
**Authorization:** Owner authorized Stage 0, a new worktree, and one local commit; no push or PR.
**Spec:** Owner authorization for this task; scope limited to an API endpoint inventory characterization test and its expected snapshot.
**Scope:** Add one API integration test and a readable endpoint inventory snapshot. Assert authenticated fallback policy and API/SPA fallbacks. No product code changes or dependencies.
**Implementation:** COMPLETE.
**Validation:** Baseline FoundationEndpointTests and ClientErrorReportApiTests passed 4/4. Endpoint inventory passed 1/1 and detected a deliberate health-route mutation with an added/removed-line diff; Program.cs was restored. API suite passed 323/323. Solution build passed (10 projects, 0 errors, 4 existing NU1510 warnings). git diff --check passed.
**Human approval:** APPROVED (owner authorized implementation and one local commit in this task). **Git checkpoint:** COMMITTED. **Remote:** NOT PUSHED. **CI:** NOT RUN.

## T-REPORT-01 — Harden authenticated client error reporting

**Updated:** 2026-11-18. **Worktree:** `P:\repos\sonivo-report`. **Branch:** `feat/t-report-01-client-errors`.
**Authorization:** Owner authorized this isolated ticket and one local commit; no push or PR.
**Scope:** Harden `POST /api/client-errors`. Keep authenticated access, antiforgery, the existing `client-errors` rate limit, and 202 response. Do not log URL, Stack, or UserId. Keep accepting legacy client fields and discard them. Remove control characters from Source and Message; preserve the existing 60/500 character limits. No database, external provider, or UI.
**Implementation:** COMPLETE. This ticket runs in its own worktree and does not alter the other worktree's ticket state.
**Validation:** Baseline `FoundationEndpointTests` passed 3/3. The new integration test first failed on the URL leak, then passed. API tests passed 322/322; API build passed with 0 errors and 2 existing NU1510 warnings. `dotnet format` passed for the new test file; project-wide API formatting reports existing whitespace issues outside the changed lines. `git diff --check` passed.
**Human approval:** APPROVED (owner authorized implementation and one local commit in the active task). **Git checkpoint:** COMMITTED. **Remote:** NOT PUSHED. **CI:** NOT RUN.

## T-SEC-DEPS — CBOR and Vite security fixes

**Updated:** 2026-11-17. **Worktree:** `P:\repos\sonivo`.
**Implementation:** CBOR pinned to 10.0.15 for GHSA-vmv3-wvjp-wqpj; Vite updated to 7.3.8 for GHSA-p4f5-76q4-ffq7 and prior Vite advisories. Separate branches and PRs preserve one fix per PR.
**Validation:** API build passed with 2 NU1510 warnings (Xml and CBOR references). Local API tests had 4 `StripeBillingApiTests` failures with `InternalServerError`; CI backend tests passed on both PRs. Vite dependency resolution and app build passed. Local npm install reported 11 dependency advisories. CI SCA, Frontend, Backend, C#, and CodeQL passed for both PRs; Playwright remained pending at last check.
**Human approval:** APPROVED for implementation, commit, push, and two PRs to `develop`. **Git checkpoint:** COMMITTED. CBOR commit `f004525`; Vite commit `cb7d1f7`. **Remote:** PUSHED. **PRs:** [#342](https://github.com/kevin-esq/sonivo/pull/342), [#343](https://github.com/kevin-esq/sonivo/pull/343), open. **Uncommitted local changes:** preserved and excluded. **CI:** Playwright pending.


## T-4.2 — PostgreSQL RLS policy implementation

**Updated:** 2026-11-16. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/postgresql-rls-phase-4-2`; PR #340 merged as `a34ca3f`.
**Authorization:** Owner authorized implementation, tests, Neon role/Render staging setup, and both staging migrations.
**Implementation:** MERGED and applied to staging. `BillingAdministrationAndSuspension` and `EnableGroupRowLevelSecurity` are recorded. RLS is enabled and forced on all 22 reviewed tables. The migration is forward-only; rollback is intentionally rejected.
**Local validation:** Fresh isolated PostgreSQL 16.6 database; all EF migrations applied; runtime grants applied; verifier passes as `sonivo_app`; full Release solution tests pass **939/939** (Domain 251, Application 254, Integration 113, API 321). CI Playwright triage found RLS scope was established after Arrangement reads and Group lifecycle owner queries, and the invitation lookup selector uppercased lowercase SHA-256 hashes. Fixed scope ordering and hash preservation. The newer CI run exposed one remaining hub lookup gap: member Event lookup set `sonivo.member_event_id`, but RLS did not allowlist or enforce that selector. Added exact-Event SELECT gated by verified user membership. Against the fresh isolated database, all 7 RLS policy tests pass, including member access and outsider denial; the Q9 conductor Playwright journey passes end-to-end. Lifecycle, invitation, library, and member journeys passed **18/18**; six earlier CI-failing Playwright groups passed **17**, with 1 feature-flag skip. No shared Compose DB used.
**Neon staging:** Created `sonivo_app` and `sonivo_rls_reader`. The app role is `NOSUPERUSER`, `NOBYPASSRLS`, `NOCREATEROLE`, `NOCREATEDB`, and has no database/schema create or temporary privileges. Applied reviewed table grants and removed broad default table/sequence grants. `sonivo_rls_reader` is NOLOGIN; it can read only Memberships `UserId`/`GroupId` columns. Neon required a schema CREATE grant and temporary SET ROLE membership for function ownership transfer. Render `sonivo` now uses the `sonivo_app` connection with `SSL Mode=VerifyFull`; `SONIVO_MIGRATE_ON_START=false`. Deploy `dep-dbth2dtckfvc73ermcog` is live; staging `/api/health` and `/api/health/ready` return `ok`/`ready`. Both migrations are applied; four admin tables exist; staging retains 4 Groups and 4 Billing Organizations. An isolated PostgreSQL scope matrix passed: member read=1, cross-Group read=0, missing-scope read=0, cross-Group update returned no rows. The reviewed runtime verifier passed with a Neon-specific exception for provider-managed `postgres`/template databases and the owner-to-helper membership. Browser checks loaded the authenticated staging home, GroupTest workspace, and its song library. A temporary validation branch `codex-rls-access-validation-20261116` expires at `2026-11-17T15:00:00Z`. No Stripe changes.
**Follow-up:** Made the RLS migration grant helper `CREATE` and temporary Neon `SET ROLE` only around function ownership transfer, then revoke both. The runtime verifier now rejects helper schema `CREATE`, permits only Neon’s provider-managed reserved-database CONNECT and owner/helper membership exceptions, and keeps app-role membership checks strict. Staging's previously persistent helper schema `CREATE` grant was revoked and confirmed absent; 22 tables remain FORCE RLS. Keep `AdminApi:Enabled=false` and `AdminApi:DatabaseIsolationReady=false`.
**Git state:** PR [#340](https://github.com/kevin-esq/sonivo/pull/340) merged as `a34ca3f`; its CI passed, including Playwright. This follow-up remains uncommitted and unpushed. Existing untracked Storybook and build artifacts remain preserved. No Stripe configuration changed.

## T-BILL-ADMIN — signed account administration integration

**Updated:** 2026-11-14. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/billing-admin-integration`, based on `develop` commit `6689887` (merged billing/account baseline; prior records identify PRs #335, #337, and #338 as integrated).
**Authorization:** Owner approved the full billing administration plan, additive migration, tests, documentation, authorized local skills, and one PR to `develop`. No merge, deploy, staging migration, Live change, charge, refund, or purge.
**Implementation:** COMPLETE locally. Adds a disabled-by-default signed HMAC API for paginated account lookup, account detail, financial/referral/grant reads, audited grant/revoke, and separate access suspension/reactivation. Adds nonce/replay protection, request fingerprint idempotency, scoped permissions, rate limits, request audit, and no-store responses. Suspension preserves data, read/export access, and provider billing; reconciler reapplies suspension. Referral pending rewards use FIFO and do not expire; refunds/disputes stay manual review. Accounting outbox remains local and unsent. Four pinned billing review skills are authorized under ADR-0119; Stripe MCP remains disabled.
**Isolation:** `AdminApi:Enabled=false` and `AdminApi:DatabaseIsolationReady=false`. Phase 4.2 RLS policy and PostgreSQL negative-path gates are not complete; no partial RLS policy or bypass was added. The API must remain disabled until those gates pass.
**Migration:** `BillingAdministrationAndSuspension` applied only to newly created local database `sonivo_billing_admin_test_20261115`; four admin tables exist, all 52 migrations are recorded, and EF reports no pending model changes. Runtime table grants applied. The standalone verifier cannot pass on the shared local PostgreSQL cluster because `sonivo_app` inherits CONNECT to other local databases through `PUBLIC`; no global ACL changed. No `sonivo_dev`, Neon/staging, or Live migration occurred. The migration's `Down` deliberately refuses to drop administrative security/audit history. Earlier staging health and four-Group state reported in prior records were not rechecked.
**Validation:** Release .NET passed 932/932 (Domain 251, Application 254, Integration 106, API 321). TypeScript and Next production build passed. Billing Playwright passed 3/3 against local Next.js, API, and the isolated PostgreSQL database using synthetic accounts; Axe reported no selector violations. Tests covered Banda trial, creating a Group, invitation/join without a plan, API catalog and plan selection, keyboard navigation, theme, and disabled Checkout without sandbox credentials. No Checkout, webhook, renewal, or payment was run. Focused API tests cover HMAC, timestamp, tampering, nonce replay, scopes, key rotation, grants, idempotency, suspension/reactivation, and audit. `git diff --check` passed. Stripe Test Mode, remote staging, and Live remain untested.
**Security:** `AdminApi:Enabled=false` and `AdminApi:DatabaseIsolationReady=false`. Phase 4.2 RLS policies and negative-path gates remain incomplete. No staging secrets, deployment, provider mutation, charge, refund, or purge occurred. Codex Security diff scan completed with 0 findings and partial coverage. Report: `C:\Users\Maria\.codex\state\plugins\codex-security\scans\sonivo-stripe-billing\6689887aaa23768aa6ff0008fe14c8dbd65b5e46_20261115T012658Z_ba_wx_fr\report.md`. Deferred: Phase 4.2 RLS gates, Stripe Test Mode credentials/flows, and staging migration/deployment.
**Human approval:** APPROVED for plan implementation, commit, push, and one PR to `develop`. **Git checkpoint:** COMMITTED (`f05e498`, `a8f2f58`). **Remote:** PUSHED to `origin/feature/billing-admin-integration`. **PR:** #339, open against `develop`; do not merge. **CI:** PASSING (6/6: backend, frontend, Playwright, CodeQL, SCA, and security). **Uncommitted local artifacts:** preserved and excluded: Storybook prototype, `.scratch/ci-report.zip`, root/per-project `artifacts/`, and `graphify-out/`.

## T-BILL-08 — Group lifecycle and retention

**Updated:** 2026-11-14. **Worktree:** `P:\repos\sonivo-plans-lifecycle`. **Branch:** `feature/plans-org-lifecycle`, based on `origin/develop` at `addee86`.
**Authorization:** Owner directed completion of the billing lifecycle, local migrations, full tests, security review, commit, push, and PR creation. Do not merge or deploy.
**Implementation:** COMPLETE. Added archive, 30-day Trash, restore, confirmed permanent deletion, Owner-only lifecycle APIs, audit entries, version checks, quota enforcement on restore, localized UI in ES/EN/PT, 90-day Billing Organization retention, durable blob tombstones/replay, and five-day legacy Group notices. Serialization locks now cover ownership transfer, archive/restore, Trash, and purge. Purge rejects non-canonical and cross-Group blob keys. Active access grants extend the retention date; current subscriptions are excluded from purge candidates.
**Migrations:** `20261114024242_AddGroupArchiveAndTrashLifecycle` and `20261114164400_AddBillingLegacyGroupNotices` applied only to isolated local databases `sonivo_plans_lifecycle_test` and `sonivo_plans_integration_test`. Existing trashed Groups receive a new 30-day recovery window; no rows were deleted. EF reports no pending model changes. No `sonivo_dev`, staging, or live database changed.
**Validation:** Release .NET suites passed 929/929 (Domain 250, Application 254, Integration 106, API 319). App TypeScript and isolated Next production build passed. Lifecycle Playwright passed 3/3 against real Next.js/API/PostgreSQL with runtime role `sonivo_app`, manual billing provider, and filesystem blobs. Local full Playwright: 123 passed, 5 skipped by feature flags; first Passkey registration attempt failed intermittently, then isolated rerun passed 1/1. PR CI full Playwright: 124 passed, 5 skipped; Stripe-mode billing journeys: 3/3 passed. Production dependency audit: 0 vulnerabilities; full audit: 5 moderate development/Storybook advisories, no fixes available. `git diff --check` and `dotnet ef migrations has-pending-model-changes` passed. Runtime-principal verifier passed on a disposable PostgreSQL 16 cluster after migrations and grant script.
**Security limits:** Codex Security diff scan completed with 0 findings and partial coverage; tests/docs were manually reviewed because inventory excluded them. Production purge, backup restore, remote object deletion, Stripe, and R2 remain untested; purge stays gated off. No staging or production system was touched. No Stripe checkout/payment ran. API verification used explicit manual billing and filesystem blobs.
**Security scan:** Manual review found and fixed cross-Group blob-key deletion risk, ownership/lifecycle lock races, and purge tombstone replay safety. Final scan report: `C:\Users\Maria\.codex\state\plugins\codex-security\scans\sonivo-plans-lifecycle\addee86c7176460e6962d0e699d1f94d54e60e3d_20261114T185708Z_09g21as4\report.md`.
**Human approval:** APPROVED for implementation, commit, push, and PR creation. **Git checkpoint:** COMMITTED (`7c8449d`, `b5b6792`). **Remote:** PUSHED to `origin/feature/plans-org-lifecycle`. **PR:** #338, open against `develop`; do not merge. **CI:** PASSING (backend, frontend, Playwright, Stripe billing journeys, SCA, CodeQL). **Uncommitted changes:** only pre-existing unrelated `web/apps/app/tsconfig.json` and `web/package-lock.json`; preserved and excluded.

## T-BILL-GROUP-CREATION — plan required before creating Groups

**Updated:** 2026-11-12. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/stripe-billing`.
**Authorization:** Owner requested that accounts without a plan or Banda trial can join existing Groups but cannot create Groups.
**Decision:** ADR-0117. Start the one-time, no-card Banda trial from Account Membership before the first Group; creating the next Group requires active entitlement and plan capacity. Payment grace remains eligible under ADR-0111.
**Implementation:** COMPLETE. In Stripe mode, the server validates Group creation through `IBillingPolicy`; the client hides create entry points but leaves joining available. The account trial endpoint creates an unbound Billing Organization; first Group creation assigns its primary Group. Migration `20261112170000_BillingOrganizationPrimaryGroupOptional` is additive and applied to local `sonivo_dev`. Other payment providers keep existing behavior.
**Limits:** No account-level Checkout was added. If the trial is used/expired and the user has no existing owned Group, they can join Groups but cannot self-serve purchase until a future account-level Checkout is approved.
**Validation:** Release tests passed 908/908; frontend TypeScript and isolated Next production build passed; EF reports no pending model changes against the isolated local PostgreSQL clone. Manual browser check used a synthetic account: no-plan account could join but not create; Banda trial started without card or automatic charge; first Group creation succeeded. Empty-state copy now describes joining Groups. PR CI run `43324718058` failed because legacy E2E fixtures expected old account navigation and created Groups without activating the required Banda trial. Updated account, navigation, and membership journey assertions; the shared Group fixture now starts a synthetic Banda trial through the local API in Stripe E2E mode. Focused local Playwright passed authentication and calendar 3/3; earlier billing journeys passed 3/3. PR CI run `43351293788` passed 118 tests and failed two branding assertions because base plan controls are locked and default button colour uses the semantic strong token. Updated assertions for locked cover controls and plan-available branding; focused Playwright passed 2/2. CI rerun remains pending. Axe reported no violations in the earlier focused run. Fixed the development CSP so Next hot reload works; production build confirms `unsafe-eval` stays excluded. No paid Checkout, charge, or persistent payment-provider mutation ran. `git diff --check` passed.
**Human approval:** APPROVED for implementation, commits, push, and PR creation. **Git checkpoint:** COMMITTED. **Commit:** YES. **Push:** YES. **Remote:** PR [#335](https://github.com/kevin-esq/sonivo/pull/335) open against `develop`. **Uncommitted changes:** YES (unrelated local files remain outside this billing change). **CI:** PENDING.

## Mexican payments legal readiness

**Updated:** 2026-11-06. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/stripe-billing`.
**Authorization:** Owner asked to complete the Stripe billing work while respecting Mexican law, then clarified Mexico is the current market; US/Brazil are future expansion markets. User confirmed they operate as a natural person, wants to serve individuals and organizations, and wants complaints handled in-platform.
**Review:** Added [`PAYMENTS-BILLING-MEXICO-LEGAL-READINESS-2026-11.md`](../docs/03-architecture/PAYMENTS-BILLING-MEXICO-LEGAL-READINESS-2026-11.md). Verified Mexico LFPC recurring-payment disclosure, informed consent, five-day renewal notice, cancellation mechanism, and e-commerce contact disclosure; LFPDPPP privacy/security duties; CFF CFDI and accounting retention. The repo shows amount/frequency and explicit consent, but does not prove exact charge date or a five-day renewal notice. Owner declared natural-person operation and deferred RFC/domicile to later; these remain Live-launch gates, not blockers for local technical work. User-selected in-platform complaint channel is not implemented: existing Help has guides/FAQ only, and LFPC also requires seller physical address and phone numbers before purchase. Fiscal workflow, RLS, retention/purge/blob cleanup, and backup tombstone replay remain launch blockers. US and Brazil were not reviewed.
**OSS decision:** Refreshed [`FINANCIAL-TOOLING-RESEARCH-2026-11.md`](../docs/03-architecture/FINANCIAL-TOOLING-RESEARCH-2026-11.md) against upstream sources and code. Sonivo already uses Stripe.net 53.1.0 (Apache-2.0) and the four authorized pinned local review skills. No separate OSS billing server fits the accepted Stripe-authority model and fixed monthly tiers; do not add Kill Bill/Lago. No new tools installed.
**Code follow-up from the same billing task:** The API forwards recurring consent during plan changes; checkout retry fingerprint uses the same shape as stored operation fingerprints. Focused `StripeBillingApiTests` passed 1/1 and app TypeScript check passed after these changes.
**Security scan:** The reviewed billing, ownership, authorization, and database-control paths had no reportable issue. Coverage was partial; no live payment/database checks or automated secret scan ran. A full-repository security scan remains open.
**Operations:** No Stripe Live change, database migration, or purge in this legal review. No checkout payment was submitted. Browser checkout, full Stripe lifecycle, fiscal counsel review, and international legal review remain unverified.
**Human approval:** PENDING. **Git checkpoint:** PENDING. **Commit:** NO. **Push:** NO. **Uncommitted changes:** YES. **CI:** NOT RUN.

## In-page Stripe card management

**Updated:** 2026-11-06. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/stripe-billing`.
**Authorization:** Owner asked why Membership sent customers to Stripe to manage a payment method and requested an in-page flow.
**Decision:** ADR-0116. Checkout stays hosted for new subscriptions. Membership uses Stripe Payment Element + SetupIntent for card updates; the user-facing portal redirect was removed.
**Implementation:** The API lets only the Billing Organization Owner create a setup for an existing active, past-due, or unpaid subscription. Trials are excluded to preserve the no-automatic-charge promise. The client sends card data directly to Stripe; Sonivo validates SetupIntent status, customer, organization metadata, off-session use, and card type, then sets Stripe Customer and Subscription defaults. Signed `setup_intent.succeeded` events reconcile through the durable inbox. Setup does not create an invoice or immediate charge. Card details shown in Sonivo are brand, last four digits, and expiry only. The in-page control explains future renewals and outstanding payment recovery.
**Persistence:** Additive migration `20261106105427_BillingSetupIntentInboxFields` adds nullable SetupIntent/payment-method IDs to `BillingInbox`. A current local backup was restored to a temporary database before applying. Both copies had 7,126 active Groups and 7,126 Billing Organizations. Migration applied to local `sonivo_dev`; 7,126 active Groups remain. No staging or production database changed.
**Validation:** API build passed (4 projects, 0 errors, 2 existing NU1510 warnings). Next.js production build passed on 15.5.29. Production dependency audit found 0 vulnerabilities; fixed two critical Next.js advisories by updating the lockfile within the existing 15.x range. API readiness and Membership route return HTTP 200. Manual browser review of Membership > Facturación confirms the trial warning and no external portal control. Current browser account is in trial, so Payment Element was not opened and no card was submitted. No automated tests run. `git diff --check` passed.
**Environment gate:** `Payments:Stripe:PublishableKey` is missing from local user secrets/environment. The Stripe dashboard browser page did not render during this session. Add the sandbox `pk_test_…` value to that setting before testing the active-subscription form. The API key remains outside source control.
**Human approval:** PENDING. **Git checkpoint:** PENDING. **Commit:** NO. **Push:** NO. **Uncommitted changes:** YES. **CI:** NOT RUN.

## Account navigation and settings

**Updated:** 2026-11-13. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `fix/account-isolated-shell`.
**Authorization:** User explicitly directed Account to remain isolated at `staging.sonivo.lat/app/account` for staging; the separate production host is deferred. User authorized commit, push, and PR creation for this fix.
**Prior Account work:** Account stays out of the product sidebar and opens from the top profile menu. All account routes use the responsive Sonivo settings shell. Overview shows group/member counts and shortcuts; Profile shows editable name and verified email; Security shows 2FA, passkeys, sessions, and audit activity. Preferences combines language/theme with per-Group in-app switches backed by the existing Group notification preference API (role changes and task assignments only); security notices remain mandatory. Notifications keeps the separate account security inbox. Membership now has Summary, Limits, and Billing sections; group usage comes from the existing authoritative usage API. Billing history is rendered in Sonivo and served from an owner-authorized, environment-scoped endpoint over verified financial events (maximum 100 rows). Plan cards open only after “Change plan”; cancellation explains period-end access and data retention. Trial copy states no automatic charge. Payment methods use the embedded Stripe Element; trial users see why card setup waits until a paid plan. Read-only membership copy no longer promises edits or deletion after access ends. No email preferences or new notification categories were introduced.
**Implementation:** Fixed the staging static-fallback path: legacy `AppLayout` now selects the isolated Account shell on Account routes. Account navigation and brand links retain React Router in the fallback; Next routes retain Next navigation. Global product sidebar, search, and player are absent from Account.
**Validation:** Account tab navigation Playwright: 1 passed; app TypeScript passed; Next production build passed; `NEXT_EXPORT=1` static export build passed; static-host routing smoke: 1 passed; `git diff --check` passed. Manual staging reproduction showed the global shell before this fix.
**Human approval:** APPROVED for implementation, commit, push, and PR. **Git checkpoint:** COMMITTED. **Remote:** PUSHED; [PR #337](https://github.com/kevin-esq/sonivo/pull/337) is open against `develop`. **CI:** PENDING. Unrelated pre-existing worktree files remain uncommitted and excluded from the PR.

## Referral rewards, temporary grants, and accounting administration

**Updated:** 2026-11-05. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/stripe-billing`.
**Authorization:** User confirmed 30-day referral reward after first successful positive payment, with the next renewal moved; maximum 360 accumulated reward days; time-limited plan grant by internal Sonivo administrator at Billing Organization scope; Sonivo controls entitlements; the system of administration receives accounting records only.
**Decision/spec:** ADR-0115 and [`../docs/04-delivery/specs/PHASE-REFERRALS-ADMIN-SPEC.md`](../docs/04-delivery/specs/PHASE-REFERRALS-ADMIN-SPEC.md). Implementation IN PROGRESS.
**Implementation:** Referral codes and attribution are Owner-scoped; first-payment eligibility checks the local ledger and invoice history; rewards require the earliest positive paid subscription invoice, dedupe invoice/event IDs, and verify renewal readback. New codes use 15 random human-readable characters; legacy hex codes remain accepted and display grouped. Signup links use `/auth/register?referral={code}`, preserve the code through registration/login, and prefill Membership for explicit API submission. Reward cap is 360 unconsumed days; trialing/cancelled/scheduled subscriptions remain pending. Temporary grants are audited and project into entitlements; referral/admin feature flags remain disabled by default. Accounting events persist to a local outbox; no delivery integration is active.
**Open launch gates:** pending reward expiry/order and reversal policy; platform-admin bootstrap and maximum grant duration; financial RLS verification; system-of-administration contract and delivery reconciliation. The three billing migrations were applied to local `sonivo_dev` after a verified custom-format backup was restored to a review database. Migration IDs: `20261105055903_BillingOrgTrialAndDefaultPlan`, `20261105062006_EnforceSingleGroupOwnerAndOwnershipTransfer`, and `20261105093012_AddBillingReferralAndGrantInfrastructure`. Review recorded 7,126 active Groups, zero Groups without an Owner, one Manager mapped to Admin; applying migrations preserved all 7,126 active Groups. Runtime grants were added and verified with `scripts/db/verify-runtime-principal.sql`. No accounting delivery or live payment action is enabled.
**Validation:** Domain tests passed 240/240; focused billing API tests passed 1/1, including new-code stability and legacy-code attribution; signature tests passed 5/5; app TypeScript and isolated production build passed; `git diff --check` passed. Browser checks for referral signup capture and rewards remain pending. No payment was submitted. `BillingAccessGrants`, `BillingReferralCodes`, `BillingOrganizations`, and `GroupOwnershipTransfers` tables exist; all three 20261105 migrations are recorded. Five-day legacy cleanup notice/purge and broader retention/blob purge remain unimplemented, so do not treat destructive cleanup as launch-ready. No accounting transmission, commit, or push.

## Stripe billing, plan lifecycle, and Group ownership

**Updated:** 2026-11-05. **Worktree:** `P:\repos\sonivo-stripe-billing`. **Branch:** `feature/stripe-billing`, HEAD `e221b713`.
**Implementation:** IN PROGRESS. ADR-0113/0114 record plan and ownership policy. Stripe test-mode Products now show Sonivo Dúo/Banda/Estudio, with their monthly Prices set as defaults; annual and extra-Group Prices are inactive. The existing sandbox Banda trial subscription remains scheduled to cancel at period end. The connected Stripe account is sandbox only. Local live-charge, fiscal, and financial-RLS flags remain false. Ownership acceptance now requires the recipient's active paid subscription and capacity; the Group billing link moves atomically. The former payer retains account-scoped subscription listing and Portal access. Read-only projection and write guards are in place. Plan names and trial copy now match localized product names; no UI redesign was done. No migration was applied.
**Known release blockers:** Launch cleanup still lacks the approved five-day Owner notice, active Banda-trial exemption, and permanent Group/file purge. `AddStripeBilling` still backfills a non-expiring `LegacyPlanId`; do not apply it. Normal 90-day expiration/purge, 30-day Group Trash, archive/restore, blob cleanup, and backup tombstone replay remain incomplete. Financial RLS policies/gates remain incomplete. Full authenticated Stripe Checkout/webhook/renewal/cancellation was not manually verified. Codex Security scan could not start because the plugin lacks the managed filesystem permission profile; no scan report exists. Trial eligibility for ownership transfer remains open; code currently requires paid active subscription.
**Validation:** Full Release suite passed 902/902; app TypeScript check passed; API Release build passed (0 errors, 2 NU1510 warnings); `git diff --check` produced no findings. EF model check could not run because `SONIVO_MIGRATION_CONNECTION` is unavailable. Stripe sandbox readback confirms active monthly Prices: Dúo MXN 99, Banda MXN 199, Estudio MXN 499; no annual or extra-Group Price remains active. No payment was submitted and no migration was applied.
**Human approval:** PENDING. **Git checkpoint:** PENDING. **Commit:** NO. **Push:** NO. **Uncommitted changes:** YES. **CI:** NOT RUN.

## PR #315 — Playwright failures on develop

**Updated:** 2026-11-04
**Authorization:** Owner requested that remaining CI failures be inspected and fixed, with commit, push, and PR update authorized.
**Implementation:** IN PROGRESS. Commit `821bda3` corrected earlier Playwright failures. Run `41901865610` passed 118 tests, skipped 2, and failed 2: rich lyrics expected orange where the prior line is intentionally blurred; W3 appended a duplicate `tab` parameter. Commit `0c1a4c0` corrected those checks. Run `41908405645` passed Backend and Frontend, with 118 Playwright passes, 2 skips, 1 failure, and 1 flaky test. Commit `9b4b71e` fixed the duplicate mobile lyric panel and removed unsafe retries around song creation. Run `41913736944` then exposed missing route synchronization in Phase 4 and reduced-motion CSS being overridden by the unlayered lyrics rule. Current patch waits for the library route and disables lyric blur under reduced motion. No API or data contract changed.
**Validation:** `npm test -- --list` lists all 122 tests; `git diff --check` passes. Local Playwright remains unavailable because the API on port 5171 belongs to another worktree and returns `test-confirm failed: 401` without the E2E test hook. New remote CI must validate this patch.
**Human approval:** APPROVED for commit, push, and PR update.
**Git checkpoint:** COMMITTED.
**Remote:** PUSHED; PR [#315](https://github.com/kevin-esq/sonivo/pull/315) is open against `develop`.
**CI:** FOLLOW-UP REQUIRED after run `41913736944` failed on commit `9b4b71e2cf75a33260cbd0f5ca7904499f21b0e5`; current patch needs a new CI run.

## T-SONG-METADATA-TAGS — Song details and managed tag catalog

**Updated:** 2026-11-02
**Authorization:** Owner requested optional album, release year, cover art, and Group-admin-defined Song tags. ADR-0110 accepted for this scope.
**Spec:** [`../docs/04-delivery/specs/PHASE-SONG-METADATA-SPEC.md`](../docs/04-delivery/specs/PHASE-SONG-METADATA-SPEC.md)
**Batch scope:** Lyrics import/edit/playback; chord and progression editing; arrangement defaults, practice materials and route flow; audio player and tuner; Song album, year, cover and managed tags.
**Implementation:** COMPLETE locally. Songs support optional album, release year, and JPEG/PNG/WebP cover. Group Owners manage predefined tags; Song editors select catalog options only. Migration backfills existing live Song tags, including catalogs above 50 entries, without changing Song assignments.
**Validation:** Full Release solution build passed (10 projects, 0 errors, 3 warnings); focused .NET tests passed (66 tests across Domain, Application and API); app TypeScript and production build passed; `git diff --check` passed. Applied `AddSongCatalogMetadata` to local `sonivo_dev`; API readiness and frontend routes returned HTTP 200. Graphify source extraction completed, but graph rebuild failed because installed NetworkX lacks `louvain_communities`. Authenticated browser checks and Playwright were not run.
**Human approval:** APPROVED for one batched commit and PR on 2026-11-02.
**Git checkpoint:** COMMITTED.
**Remote:** PUSHED; PR [#314](https://github.com/kevin-esq/sonivo/pull/314) is open against `develop`.
**CI:** Initial backend build failed on one stale Arrangement test call; fixed locally, rerun pending push.


## Practice tools, PDF preview, and Song deletion placement

**Updated:** 2026-11-02
**Authorization:** Owner requested a working PDF preview, more useful voice/arrangement practice tools, a full warm-up breadcrumb, and Song deletion inside Song edit details. OSS research was constrained to React and .NET.
**Implementation:** COMPLETE locally. PDF blobs now carry PDF MIME when metadata omits it, and the PDF iframe no longer applies sandbox flags that can block the browser viewer. Warm-up keeps the full breadcrumb. The Practice header uses consistent padding and spacing across tabs; its event subtitle retains space while hidden, the stage-mode control stays mounted but visually hidden, and Edit stays visible. Practice tool copy describes concrete actions, and an empty non-event live-rehearsal placeholder is removed. The local tuner plays a selectable E2–C6 reference tone, compares microphone pitch against it with a 5-cent in-tune threshold, and smooths small pitch fluctuations. Song deletion confirmation is a view inside the existing edit dialog; the edit draft remains mounted while confirmation is shown.
**OSS research:** No relevant project found that combines a React interface with a .NET backend. `pyymenta/tuner` is React-only; ChordFlow is a .NET desktop app. No third-party source code was copied. Tuner audio and microphone analysis remain local; existing Sonivo .NET arrangement and digitizer APIs remain unchanged.
**Validation:** App TypeScript check passed (`npx tsc --noEmit -p tsconfig.json`); `git diff --check` passed. Automated and browser tests not run. API was not changed.
**Human approval:** PENDING.
**Git checkpoint:** PENDING; no commit.
**Remote:** NOT PUSHED.
**CI:** NOT RUN.

## ChordPro parser integrated into Sonivo.Application

**Updated:** 2026-11-02
**Authorization:** Owner requested the parser source live in the consuming Sonivo project, with no separately named Menees project/reference.
**Implementation:** COMPLETE locally. Moved parser source into `Sonivo.Application/Repertoire/ChordPro`, renamed namespaces to Sonivo-owned names, removed its project from the solution and project reference, and preserved MIT license/attribution in that folder. Old generated build outputs were moved under `.scratch/former-chordpro-project`.
**Validation:** Sonivo.Application build passed (0 errors, 1 existing CS8602 warning). API build passed (4 projects, 0 errors, 2 existing NU1510 warnings). No code references to `Menees.Chords` or the old project path remain outside attribution.
**Human approval:** PENDING.
**Git checkpoint:** PENDING; no commit.
**Remote:** NOT PUSHED.
**CI:** NOT RUN.

## Group-wide default arrangement

**Updated:** 2026-11-02
**Authorization:** Owner chose one shared default version for the whole Group.
**Decision:** ADR-0109 supersedes ADR-0025's no-preferred-Arrangement clause. The nullable Song pointer backfills to each song's oldest live Arrangement; first Arrangement is selected automatically. Owners can change it with Song `expectedVersion`; deleting the default promotes the oldest remaining live Arrangement.
**Implementation:** COMPLETE locally. `Song.DefaultArrangementId` is Group-shared; migration backfills oldest live version. First created version becomes default. Owners change it from Song details; Song `expectedVersion` protects the update. Deleting the default promotes the oldest live version. Arrangement lists mark the default; Song details and Practice entry select it when visible, else use the first accessible version. Version selector never exposes IDs for hidden arrangements.
**Validation:** .NET API build passed (4 projects, 0 errors, 2 NU1510 warnings); app TypeScript passed; `git diff --check` passed. Applied pending `AddArrangementHarmonyJson` and `SetDefaultArrangement` migrations to local `sonivo_dev`; EF reports no pending model changes. Restarted Next at `http://localhost:5176` and API at `http://localhost:5171`; frontend returns 200 and unauthenticated API request returns 401. Authenticated UI interaction and automated tests not run.
**Human approval:** PENDING.
**Git checkpoint:** PENDING; no commit.
**Remote:** NOT PUSHED.
**CI:** NOT RUN.

## Arrangement practice route and edit modal

**Updated:** 2026-11-02
**Authorization:** Owner requested `/app/groups/:groupId/arrangements/:arrangementId` as the practice screen, with Details and Materials kept inside its edit modal; Lyrics and Chords remain dedicated editor pages.
**Implementation:** COMPLETE locally. Canonical arrangement route now renders Practice in Next.js `GroupRouteContent`; legacy `/practice` redirects to it while preserving query/hash. Old `/edit` overview/details/materials URLs no longer render the Arrangement detail page. The Practice edit dialog switches locally to embedded Details or Materials. Link/file creation forms render inside that dialog; Lyrics/Chords keep their full-page routes. Song details now open a Materials-only dialog for the selected Arrangement. Removed Practice self-links and its obsolete arrangement breadcrumb.
Song metadata editing from Song details now uses the same guarded modal pattern as Song editing from the library.
Song versions now appear as selectable cards, four per page. Arrangement resource purposes are separate sections with four resources per page and localized pagination labels.
Practice breadcrumb now ends at the version name. Practice lists arrangement materials by audio, documents/PDFs, images, videos, links, and other files, five per page per category; audio selection remains in PracticePlayer.
**Validation:** App TypeScript and `git diff --check` passed. Opened the canonical URL in the authenticated browser and confirmed Practice tabs, audio, lyrics, and stage mode render without the old Arrangement detail page. Did not test edit/save/upload interactions, Song Materials dialog, Song edit modal, pagination interactions, or legacy redirect.
**Human approval:** PENDING.
**Git checkpoint:** PENDING; no commit.
**Remote:** NOT PUSHED.
**CI:** NOT RUN.

## Lyrics timing editor reference patterns

**Updated:** 2026-11-01
**Scope:** Apply useful patterns from the supplied lyric editor references: visible audio-first line marking, clear selected-line context, and focused word timing adjustment.
**Implementation:** COMPLETE locally. Lyrics editor uses a responsive audio/score layout; mark line start and end from the shared player; show both line bounds; edit a selected word in a full-screen mobile/large desktop dialog with editable word text, shared playback controls, seek bar, timing range, precise start/end inputs, ±50 ms nudges, playback from the word, and timing removal. Existing timing validation prevents overlap with adjacent words. No backend or dependency changes.
**Follow-up:** Word timing popup exposes playback speed from 0.10× to 1×. It restores the shared player’s prior speed when closed.
**Validation:** App TypeScript check and `git diff --check` passed. Browser behavior not verified in this task. The ruler shows the selected time interval and playhead; it does not draw audio waveform peaks because the current editor has no waveform data source.
**Human approval:** PENDING.
**Git checkpoint:** PENDING; no commit.
**Remote:** NOT PUSHED.
**CI:** NOT RUN.

**Follow-up:** The edit chooser, Details, and Materials use dialogs. Lyrics and Chords open their dedicated full-page sections from both Arrangement and Practice.

## Lyrics import and lookup UX refinement

**Updated:** 2026-11-01
**Branch:** `codex/songs-ui-updates` in the isolated `songs-ui-updates` worktree.
**Scope:** One mobile-friendly “Añadir letra” dialog offers Buscar, Archivo, and Pegar texto. Lookup accepts title-only searches, returns selectable LRCLIB synced recordings, and keeps artist/album optional. Switching to review preserves search text and results; missing lyrics show a not-found status, while provider outages remain errors. Apply and save remain explicit.
**Implementation:** COMPLETE locally. One GroupDialog holds search, file import, and paste/review; selecting a candidate fills the draft without losing the lookup state. 404/422 lookup results use an informational not-found state; outage statuses retain provider-error copy. Fixed nested-form hydration error. Exports remain on the arrangement view. ADR-0107 records accepted lookup behavior. No persistence or dependency changes.
**Validation:** Targeted API lookup test passed, including null duration; app TypeScript and `git diff --check` passed. Earlier Playwright runs passed W18 import/review/save/export and title search/mobile modal/state preservation. The latest 404 regression test did not reach lyrics search: `createGroup` received API 201 but its expected heading did not appear. A live LRCLIB run returned HTTP 200 and loaded selected synced lyrics. Worktree API uses localhost:5171; E2E left demo Group/Song records in local development DB.
**Human approval:** PENDING.
**Git checkpoint:** PENDING; no commit.
**Remote:** NOT PUSHED.
**CI:** NOT RUN.

## Song library UX redesign — PR #305

**Updated:** 2026-10-28
**Branch:** `feature/song-library-ux-redesign`, synced with `develop` at `252234d`; the three Song UX ADRs were renumbered 0104–0106 to preserve the existing ADR-0103.
**Implementation:** COMPLETE for the approved Song library, detail, multiversion creation, Arrangement editing, lyrics/chords, Resources, and Practice scope. Storybook stories and the local song redesign prototype are included.
**Human approval:** APPROVED; the user explicitly authorized commit, push, and PR creation when the planned scope was complete.
**Git checkpoint:** COMMITTED; `develop` sync is `1e8585b` (`chore(repertoire): sync song redesign with develop`). Prior follow-ups `b95e244`, `990e757`, `529a2ea`, and original redesign `1e8939c` remain committed.
**Remote:** PUSHED to `origin/feature/song-library-ux-redesign`; [PR #305](https://github.com/kevin-esq/sonivo/pull/305) is open against `develop`.
**CI:** Latest completed run on `1e8585b` passed the other 5 checks; Playwright had 117 passed, 2 skipped, and 1 failure. W11 measured the password reveal target at `43.999969px` against its 44px CSS minimum.
**CI follow-ups:** Updated stale journey expectations to match progressive disclosure, draft-then-save lyrics editing, the version chooser, and current localized copy. Fixed Stage mode status persistence. Latest trace confirmed the digitizer PATCH returns 200; the Arrangement refresh was clearing the page and unmounting the digitizer before its success feedback could persist. The follow-up keeps the current detail mounted during refresh. The empty-library test now verifies the persistent search visible in the product. W11 now allows a 0.001px browser subpixel tolerance; its local focused test passed. No API or domain contracts changed.
**Validation:** Next production build passed locally, including TypeScript checks. Targeted Playwright passed: TC-LIB-07/05, TC-LIB-08, TC-PLAY-SYNC-01, both Whisper digitizer journeys, W2 empty/readiness/resources, W7 hierarchy, W18 LRC import/export, and W19 stage mode. The rich-lyrics and W-F detail runs could not complete locally because the local API did not create their test Group; CI reached those journeys. `git diff --check` passed.
**Open gate:** Push the W11 precision correction and review the full CI result on that head. Do not merge until all CI checks pass. No PR merge was performed.
**Penpot:** remote OAuth registration did not complete (HTTP 405); the connection is not functional and no token was added to repository files.


## T-UX-SIDEBAR — Gmail-style desktop navigation

**Updated:** 2026-10-28
**Authorization:** The user requested a new worktree from `develop` and a sidebar with a persistent compact icon rail, animated hover preview over the content, and a top button to pin it open.
**Branch:** `feature/sidebar-gmail-redesign`, based on `develop` at `937ab43`.
**Scope:** Account and Group desktop shell navigation. User clarification: one full-width header contains the menu button, persistent brand, search, and account controls; only the navigation beneath it collapses or previews. Preserve destinations, Group branding, and the global player while applying the subsequent mobile navigation requests below. Preview by pointer or keyboard; Escape dismisses preview. Persist the existing `sonivo:sidebar` preference. Remove the redundant Group switcher; keep My groups in the user menu. Use theme-aware hover/focus surfaces in profile and mobile navigation menus. Compact section headings show two-letter abbreviations derived from their localized labels; expanded headings keep the full label and navigation positions. Group administration (Reports, Group settings, Help) is normal scrollable navigation, visible only to the Owner, with the same visibility in the mobile More menu and no duplicated links. Account navigation is Main, Account (Profile, Security, Preferences, Notifications, Membership), and Support. Motion opens the panel in 320 ms using the user-requested Gmail/Material cubic-bezier(0.4, 0, 0.2, 1) curve and progressively reveals labels by category using opacity, overflow clipping, forced single-line labels and a 6 px horizontal offset; closing is faster and reduced motion removes spatial animation. Mobile uses a visible brand/title row with compact search, notifications and profile actions, plus horizontally scrollable section pills. Group mobile quick links are Home, Songs, Setlists, Events, Tasks, Members and Resources, in that order. More holds secondary and role-gated administration destinations without duplicating quick links or the header calendar. The latest user clarification removes the mobile bottom navigation: quick links appear once at the top, with a More menu for remaining destinations and the same top More menu for account/support settings, with no mobile side drawer. Search replaces the quick row in place and dims/blurs the surrounding page; dismissal restores the row. Account and Group notifications share one explicitly scoped bell/popover module. Mobile focus layers blur/dim only the area below the complete header, keeping the logo, actions, navigation and search clear; Escape/outside dismissal restores the page. Notification panels stay below the mobile header and inside the viewport. The existing global audio player floats above the bottom safe area. After completing the blur correction, the header includes a calendar shortcut: the general calendar outside a Group and the current Group calendar inside one. The mobile More menu does not duplicate that shortcut. Role-gated administration remains available. The Group profile menu uses consistent 16 px icons for My groups, account notifications, account, Help and sign-out. The user also authorized one shared logout confirmation for all account and Group entry points, with Cancel initially focused and no logout request until explicit confirmation. The user then requested a reference-inspired floating player capsule on mobile and desktop: visible track metadata, Sonivo artwork fallback and accent, compact transport controls, a progress-highlighted sound mark on desktop, and an options panel for volume, seeking and compact/close controls. Transport skips move 10 seconds within the current track. Player Escape handling is scoped to player focus so it does not interfere with dialogs or search. No API, authorization, domain, or dependency changes. The existing shell specifications remain the baseline: [dashboard](../docs/04-delivery/specs/PHASE-HOME-DASHBOARD-SPEC.md) and [workspace](../docs/04-delivery/specs/PHASE-WORKSPACE-REDESIGN-SPEC.md).
- **Implementation:** COMPLETE locally - navigation and blur, contextual calendars, menu icons, shared logout confirmation, responsive player capsule, and Gmail/Material desktop sidebar motion.
- **Human approval:** APPROVED - the user explicitly authorized versioning all completed shell/player changes, publishing the feature branch, and merging to develop on 2026-10-27.
- **Git checkpoint:** COMMITTED - implementation commit `d2a3544`.
- **Remote:** PUSHED - `origin/feature/sidebar-gmail-redesign`; [PR #304](https://github.com/kevin-esq/sonivo/pull/304) targets develop.
- **CI:** FAILING on implementation commit `d2a3544`: the full browser suite reports 112 passed, 2 skipped and one ambiguous brand selector in W6. The visible-header selector correction passes both local W6 tests; PR #304 will rerun before merge.
- **Previous validation:** The new browser regression reproduced the original content shift (72 → 256 px). Six targeted Playwright checks passed (account/Group overlays, pinning, keyboard/Escape, persisted preference, reduced motion, mobile drawer/tabs, and 44 px touch targets). App TypeScript check passed. The final Next.js production build and `git diff --check` passed. Remote CI passed backend (858 tests), frontend, SCA and CodeQL. The first full Playwright run failed only the W6 selector because hidden desktop/mobile brand variants both matched. The follow-up scopes the visible header brand, asserts one match, and preserves desktop contrast checks while adding mobile light/dark checks. Both W6 tests pass locally; full remote validation remains required.
- **Current validation:** Across the latest targeted runs, two logout-confirmation checks, one existing authentication login/logout journey, and three account/Group sidebar plus persistent-player checks passed. Logout coverage verifies initially focused Cancel, Enter/Escape cancellation without logout requests, explicit confirmation, and protected-route guest redirection. Player coverage verifies visible metadata and viewport bounds at 320/390 px, desktop waveform seeking, exact volume input, bounded 10-second skips, compact/expanded controls, playback persistence across routes, real theme changes through Preferences, and cancellation of logout without closing the player. Both desktop sidebar checks verify overlay geometry, pinning, keyboard dismissal and persisted preference with the requested easing. Dark/light player captures were inspected. TypeScript passed. Component/player CSS scans passed; the three documented desktop width-animation advisories remain intentional. Final Next.js production build and type validation passed. Git diff whitespace validation passed. No CI run was triggered.
- **Local preview:** Worktree Next server on `http://localhost:5175`, isolated Development API on `http://localhost:5176`, existing local PostgreSQL on port 5433. Dependencies are copied from the existing installation; no packages were installed.
- **Design scan:** Three advisory width-animation findings. The animated rail surface is absolutely positioned, so hover expansion does not relayout page content; the reserved slot changes only when the user pins/unpins it. Browser assertions verify unchanged content position and width during preview.
- **Git actions:** Commit, push, PR creation and merge to develop explicitly authorized by the user on 2026-10-27. Merge follows passing CI.

## Local release batch

**Updated:** 2026-10-26
**Scope:** Complete the user-authorized local batch on `feature/local-release-completion`, based on `develop` at `b8246af`: rich lyric interoperability (ADR-0100/0101), searchable/favoritable Song library, media streaming improvements, native-client completion, and fixes to previously failing Playwright journeys. Next.js App Router/auth/routing changes from merged `develop` are preserved; no route catalog or security boundary was replaced.
- **Implementation:** COMPLETE locally. Four previously failing Playwright journeys were fixed and pass. No schema migration was applied to a database.
- **Human approval:** APPROVED for this batch and explicit authorization to commit, push, and open a PR after validation.
- **Git checkpoint:** COMMITTED (`feat(repertoire): complete rich lyrics and library workflows`).
- **Remote:** PUSHED to `origin/feature/local-release-completion`; PR #302 is open against `develop`.
- **CI:** RUNNING on PR #302; latest observed checks are pending.
- **Validation:** `.NET Release`: 858 passed, 0 failed; Next.js production build and app TypeScript check passed; Playwright: 112 passed, 2 feature-flag skips, 0 failed; Android `assembleDebug` passed with JDK 21; `git diff --check` passed. iOS build/device QA was unavailable on this Windows host.
- **Open gates:** Review PR CI; do not apply the included migration to staging/production from this checkpoint. Existing production, mobile provisioning/device QA and web host cutover gates remain governed by their phase specs.
- **Git policy:** no files under `.codex-remote-attachments/` or scratch research/review notes are included.

## Previous checkpoint

PR #300 merged the public/product route foundation and PR #301 merged the static-export E2E isolation fix. `develop` was at `b8246af` when this batch branched. Preserve WBR deployment, staging, OAuth, production database/RLS and native mobile release gates documented below.

**EasyLRC integration:** Cloned the full upstream repository into .scratch/reference-easylrc with MIT license. Adapted line/word mode, sequential word cursor, line navigation, bounded timing undo, and 200 ms seek inside Sonivo's full-screen editor. Existing authenticated audio resources, LRC preview/import, validated timeline, global retiming, and floating versioned save remain the integration seams. App TypeScript, git diff --check, and edit route HTTP 200 pass; authenticated visual/interactive check not done.

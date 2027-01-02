# T-805 — Consolidate monorepo deployable and package layout

**Metadata:** phase 8; status **Merged (#396)**; priority P0; size L; risk high; depends on T-101; blocks —; suggested owner Kevin.

## Context and why

The owner authorized a complete physical folder restructuring in one PR. This ticket consolidates verified folder moves, workspace manifests, build/deployment references, and documentation without changing runtime behavior. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md), [master plan](../MASTER-PLAN.md), and [phase 8](../phases/PHASE-8-STRUCTURE.md).

## Exact scope

- Move .NET source and test projects under `apps/api/` and update solution, project references, CI, container build, scripts, documentation, and tooling paths.
- Move web applications under `apps/`, shared web packages under root `packages/`, and make the repository root the npm/Turborepo workspace. Keep E2E discoverable in that workspace.
- Move native Android/iOS project roots under `apps/android/` and `apps/ios/`; place shared mobile build documentation/configuration in one explicit common location.
- Move repository scripts under `tools/scripts/`, lyrics migration tool under `tools/lyrics-migration/`, and deployment assets under `infra/` where external platform discovery rules allow it.
- Move phase specifications to `docs/04-delivery/specs/` and update every link; keep `docs/03-architecture/DECISIONS.md` as the canonical decision ledger.
- Preserve the API route inventory, OpenAPI snapshot, authorization, serialization, RLS, auth/CSRF, SignalR, and deploy behavior.

## Out of scope

- No runtime behavior, public API, authorization, persistence, or user-visible UI changes.
- No Git history rewrite, force-push, removal of tracked `.scratch/NOW.md`, provider/DNS/database mutation, or changes to the dirty original worktree.
- No generated API clients, new packages, SDK/package centralization, framework upgrades, desktop application, player-core extraction, or new backend project unless this ticket's verified dependency inventory proves a required path move and no existing project can serve it.
- Do not remove `apps/mobile` until all workspace and container consumers are verified; it is currently a compatibility pointer, not a duplicate app.
- Do not move Render's root-discovered `render.yaml` without verified platform configuration support.

## Files/paths likely touched

`Sonivo.slnx`; `.github/workflows/*`; `.github/dependabot.yml`; `infra/Dockerfile`; root `.dockerignore`; `infra/compose.yaml`; `render.yaml`; `infra/deploy/`; `apps/api/`; `apps/web/`; `apps/marketing/`; `apps/docs-site/`; `apps/android/`; `apps/ios/`; `apps/mobile/`; root `packages/`; `tools/`; `docs/`; `README.md`; `AGENTS.md`; `.scratch/NOW.md`.

## Implementation plan

1. Capture baseline build/test counts and path references; keep unrelated worktree untouched.
2. Move one coherent directory family at a time using rename-aware Git moves.
3. Update only references/configuration required by each move; keep each commit reviewable.
4. Build/test after each family; compare endpoint inventory and OpenAPI snapshot unchanged.
5. Run web, container, Android, and iOS checks where the host supports them; list unavailable checks honestly.
6. Verify all documentation links, Docker build context, CI paths, workspace manifests, and deployment file paths.
7. Update this ticket, BOARD, and NOW with results; open one PR only after the implementation is present and validated.

## Acceptance criteria

- [x] Target structure contains API source/tests, web deployables, native clients, shared packages, tooling, and infrastructure at verified destinations.
- [x] Solution, CI, workspace, scripts, Docker, Compose, and deployment references use the new paths.
- [x] `EndpointInventoryTests` and OpenAPI baseline pass unchanged in the API suite.
- [ ] Full integration suite introduces no new failures beyond documented baseline; CI passes required checks. Local baseline remains 104/127 with 23 known database role/schema/grant failures; hosted CI is pending.
- [x] No runtime behavior, authorization, route, serialization, RLS, SignalR, or deploy semantics changed.
- [x] Changed Markdown links resolve; `git diff --check` passes; one PR uses the repository template.

## Tests to add or update

Validated: `dotnet build Sonivo.slnx --no-restore` (10 projects, 0 errors); API 356/356, Domain 251/251, Application 254/254; frontend build and app tests 2/2; English-doc checker 6/6 and repository scan; lyrics-migration build; Docker image build; both Compose files parse; endpoint inventory and OpenAPI snapshot unchanged. Full integration local baseline is 104/127 with 23 known database role/schema/grant failures. Android build is unavailable because Java 26 is unsupported by the project toolchain and Android SDK variables are unset; iOS build requires macOS/Xcode. Local static-export Playwright was not run because `e2e/node_modules` is absent; no dependencies were installed. CI exposed a stale static-host path after the move; the path is corrected and CI must verify it.

## Rollback plan

Revert the layout-move commits in reverse order. Keep path-fix commits adjacent to their paired pure-move commits. Do not use history rewriting or force-push.

## Risks and warning signs

- Relative project/workspace paths, generated artifacts, tooling scripts, CI filters, container build contexts, and provider file discovery may break after moves.
- Root npm workspace consolidation can change dependency resolution; preserve versions and review lockfile changes for unintended upgrades.
- The current local integration baseline has 23 failures caused by stale schema/roles and grants. Do not “fix” those as part of this structural ticket.
- Stop if a move changes runtime route, auth, serialization, tenancy, RLS, SignalR, or user-visible behavior.

## Suggested branch and commits

- Branch: `chore/monorepo-restructure-complete`
- Commit groups: `build(api): move backend projects under apps/api`; `build(web): consolidate workspace at repository root`; `build(mobile): move native clients under apps`; `build(tooling): group scripts and deployment assets`; `docs(repo): update paths and structure guidance`.

## Definition of Done

All locally runnable acceptance criteria pass; exact baseline and final results are reported; docs and links match the final tree; `.scratch/NOW.md` and BOARD reflect actual status; one PR to `develop` contains the implementation; no merge occurs without owner approval. Hosted integration/E2E checks remain a merge gate. <!-- english-doc-check: ignore-line -->

## Execution prompt

> Work only on T-805 in the isolated `chore/monorepo-restructure-complete` worktree. Read root `AGENTS.md`, `CONTEXT.md`, accepted `DECISIONS.md`, and Phase 8. Preserve all runtime behavior and external contracts. Move files with Git rename-aware operations; update only references required by each move. Keep `.scratch/NOW.md` tracked, keep `DECISIONS.md` canonical, add no dependencies, and do not touch the original dirty worktree. Run builds/tests for each supported area and report pre-existing local PostgreSQL failures without changing that database. Keep OpenAPI and endpoint inventory unchanged. Do not force-push, deploy, mutate providers/databases, or merge. Use English for docs, commits, tests, comments, and logs. One owner-approved PR must contain the implementation, not only a plan.

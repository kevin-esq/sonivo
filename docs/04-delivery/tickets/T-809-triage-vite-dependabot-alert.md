# T-809 — Triage the Vite Dependabot High alert

**Metadata:** phase cross-cutting; status **Resolved on develop; alerts stay open for main**; priority P1; size S; risk medium; depends on none; blocks none; suggested owner Kevin.

## Context and why

**FACT:** GitHub Dependabot alert #4 identifies `vite` in the historical manifest `web/sonivo-web/package-lock.json`, with development scope and advisory GHSA-587h-7wmj-h5pm. The current `develop` tree no longer tracks that manifest. The current `apps/web/package.json` declares Vite `^7.3.8` as a development dependency for Storybook, and the root lockfile resolves Vite `7.3.8`.

**FACT:** The alert's reported vulnerable range is `>=8.3.0, <=8.3.2`, with `8.3.3` listed as the first patched version. The current lockfile's Vite `7.3.8` does not match that reported range. This does not establish whether the alert is stale, whether another dependency path is affected, or whether GitHub has refreshed the alert after the monorepo move.

**FACT (verified 2026-11-30):** On the current workspace branch, `npm ls vite launch-editor --all` resolves one Vite version, `7.3.8`, through `@sonivo/app` and `@sonivo/docs`; `launch-editor` is absent. `npm ls @axe-core/playwright @playwright/test --workspace=sonivo-e2e --depth=0` resolves `4.13.0` and `1.55.0`. The tracked `web/sonivo-web/package-lock.json` manifest is absent from `origin/develop`. Alert #4 remains **open**. These facts support treating the alert as stale, but dismissal remains an owner-controlled GitHub action and has not been performed.

## Exact scope

Reconcile Dependabot alert #4 with the current manifests, lockfiles, and dependency tree. Determine whether an affected Vite or `launch-editor` package remains reachable in the current development or production dependency graph. If affected, update only the smallest compatible dependency set, regenerate the relevant lockfile using the repository's existing workflow, and document the resolved version. If no affected package remains, record evidence and close or dismiss the stale alert through the repository's normal owner-controlled process.

## Out of scope

No blanket Vite major upgrade, unrelated dependency updates, dependency installation beyond what is required by the existing lockfile workflow, production-code changes, or GitHub settings changes.

## Files/paths likely touched

- `apps/web/package.json`
- Root `package-lock.json`
- Any current manifest or lockfile identified by the dependency-tree inspection
- This ticket and `docs/04-delivery/BOARD.md` for disposition

## Implementation plan

1. Confirm alert #4's current state, affected manifest, advisory range, and patched versions.
2. Inspect current manifests and lockfiles; run `npm ls vite launch-editor --all` from the repository root and capture package paths and versions. **Done:** only Vite `7.3.8` is present; `launch-editor` is absent.
3. If an affected package is present, apply the smallest compatible update and verify the resulting dependency tree and lockfile diff.
4. If the alert points only to a removed manifest or unaffected versions, record the evidence and request owner-controlled alert closure.

## Acceptance criteria

- [x] Alert state and advisory details are checked at implementation time.
- [x] Current dependency paths and installed/resolved versions are recorded. Vite is declared as a development dependency; this inspection does not claim that it reaches a production bundle.
- [x] No vulnerable version in the advisory's affected range remains reachable, or the alert is documented as stale with owner disposition. Satisfied for `develop`. The alert is not stale for `main`; see the delivery record.
- [x] No unrelated dependency or application behavior changes.
- [ ] Relevant web checks and `git diff --check` pass; exact commands and results are reported.

## Tests to add or update

No runtime test is expected for a dependency-only fix. Run the repository's lockfile validation and web CI checks. Use `npm ls vite launch-editor --all` to verify the dependency tree; do not rely on the manifest range alone.

## Rollback plan

Revert the isolated manifest and lockfile update. If the alert was closed as stale, reopen it if later dependency evidence shows an affected path.

## Risks and warning signs

- A range reported for a historical manifest may not describe the current package graph.
- A development-only package can still affect developer tooling or CI even when absent from the production bundle.
- Stop if remediation requires a breaking Vite/Storybook upgrade; split that work and obtain owner review.

## Suggested branch and commits

- Branch: `chore/t-809-vite-alert-triage`
- Commit: `chore(web): triage Vite security alert`

## Definition of Done

Acceptance passes; evidence and alert disposition are documented; the BOARD reflects the result; applicable checks pass; PR uses `.github/pull_request_template.md`; human review and Git authorization are explicit.

## Execution prompt

> Work only on T-809 in Sonivo. Read AGENTS.md, current context, applicable accepted decisions, this ticket, and the current dependency manifests and lockfiles. Verify the Dependabot alert at implementation time. Keep all engineering docs, tests, and commit text in English. Reconcile the alert against the resolved dependency graph before changing versions; do not perform a blanket major upgrade. Do not change production behavior or GitHub settings. Report exact commands, package paths, versions, checks, and any unresolved owner decision. Update BOARD.md and .scratch/NOW.md when ticket status changes. Do not commit, push, open a PR, or merge unless current authorization explicitly permits it.

## Delivery record (2027-01-02)

Checked against `origin/develop` at `91f090ff`. This supersedes the 2026-11-30 "stale alert" reading.

- **FACT:** The root `package-lock.json` installs one Vite, `7.3.8` (PR [#343](https://github.com/kevin-esq/sonivo/pull/343)). `npm ls vite launch-editor --all --package-lock-only` shows no `launch-editor`.
- **FACT:** `npm audit` reports no Vite finding. It reports 5 moderate findings in the `glob`/`minimatch` chain.
- **FACT:** `gh api repos/kevin-esq/sonivo/dependabot/alerts` shows Vite alerts #2-#7 and #11 open, all on `web/sonivo-web/package-lock.json`. Their ranges start at `8.3.0`, so `7.3.8` is outside them. #4 is High; #11 (GHSA-p4f5-76q4-ffq7, range `>=8.3.0, <8.3.7`) is Critical.
- **FACT:** The default branch is `main`, which still tracks that manifest and locks Vite `8.3.2`. The alerts are therefore accurate for `main`.
- **Disposition:** No change on `develop`. Do not dismiss the alerts. Releasing `develop` to `main` removes the affected manifest; confirm afterwards that they closed. The release needs owner authorization.

# T-203 — Add OpenAPI drift gate and client-generation decision

**Metadata:** phase 2; status **Merged (#394)**; priority P1; size M; risk medium; depends on T-201, T-202; blocks —; suggested owner Kevin.

## Context and why

Web/Kotlin/Swift contracts are hand-maintained; generator compatibility needs review. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md) and [phase 2](../phases/PHASE-2-CONTRACTS.md).

## Exact scope

Add a focused CI check for the reviewed OpenAPI baseline. Compare the current document and client auth/nullability/error idioms; verify official licenses. Keep generated clients separate because current OpenAPI omits security and consistent Problem Details declarations.

**T-203 proposal:** `apps/api/tests/Sonivo.Api.Tests/Snapshots/openapi-v1.json` remains the reviewed drift artifact. CI runs `OpenApiBaselineTests` as a named step and the full suite. No generator, package, or generated client is adopted. See [API contract and generator review](../../03-architecture/API.md#openapi-baseline).

The existing `OpenApiBaselineTests.Development_openapi_document_matches_reviewed_baseline` already sorts JSON object keys, compares the reviewed snapshot, and prints a line diff on drift. No generated output was produced; client codegen remains deferred because the schema omits auth/error contracts and generated runtime licenses need separate review.

## Out of scope

No unrelated behavior, broad rename, new project, secret/provider mutation, or package addition without owner approval. Do not exceed listed paths.

## Files/paths

Changed: `.github/workflows/ci.yml`, `docs/03-architecture/API.md`, this ticket, `docs/04-delivery/BOARD.md`, `docs/04-delivery/MASTER-PLAN.md`, `.scratch/NOW.md`, and T-201 status reconciliation.

Reviewed only: `apps/api/tests/Sonivo.Api.Tests/OpenApiBaselineTests.cs`, its snapshot, `packages/api-client/src/client.ts`, Android `ApiEndpoints.kt`/`NativeApiClient.kt`, and iOS `MobileAPI.swift`.

## Implementation plan

1. Confirm source and dependencies on approved branch.
2. Make smallest change satisfying acceptance criteria.
3. Update canonical docs, BOARD.md, and .scratch/NOW.md only when status changes.
4. Report contract, security, or scope questions before proceeding.

## Acceptance criteria

- [x] The reviewed OpenAPI snapshot is the drift artifact; owner authorized T-203 and this drift-only scope. Client generation remains deferred.
- [x] CI runs the focused baseline test; the full backend suite remains enabled.
- [x] No secret, personal data, localized UI copy, unrelated file changes, or dependency additions.
- [x] One small PR using the repository template ([#394](https://github.com/kevin-esq/sonivo/pull/394)); merged into `develop` as `05a0623` on 2026-11-29.

## Tests to add or update
**Results:** focused `OpenApiBaselineTests` passed 1/1; API suite passed 356/356; Release solution build passed (10 projects, 0 errors, 3 existing NU1510 warnings); `git diff --check` passed; English documentation check found no candidates in 63 added Markdown lines. A deliberate local snapshot mutation was blocked by execution policy before the test ran; no mutation was applied. The separate snapshot test remains enabled in the full CI suite and now has a named focused CI step.


Normalized export/drift tests; client compile only in implementation PR.

## Rollback plan

Disable gate and restore previous artifacts.

## Risks and warning signs

Current auth/error omissions prevent faithful client generation. No runtime contract, auth, or client code changes are included. Any generator, runtime dependency, or generated client requires a separate reviewed ticket and owner approval.

## Suggested branch and commits

- Branch: chore/openapi-drift
- Commit: ci(api): detect OpenAPI contract drift

## Definition of Done

Acceptance passes; applicable checks green; docs English; BOARD.md and .scratch/NOW.md reflect actual state; PR uses .github/pull_request_template.md; owner review and Git authorization are explicit.

## Execution prompt

> Work only on T-203 in Sonivo. Read AGENTS.md, docs/00-context/CONTEXT.md, accepted decisions in docs/03-architecture/DECISIONS.md, and this ticket. Verify paths/status before editing. Implement only this scope. Preserve routes, Group authorization, host-only cookies, antiforgery, RLS, and SignalR unless an accepted decision changes them. Write engineering docs, comments, logs, tests, branch names, and commits in English; never translate locale files, fixtures, or user content. Add/update behavior tests. Run listed checks and report exact results. Update docs/04-delivery/BOARD.md and .scratch/NOW.md when ticket state changes. Do not install packages or change providers without explicit owner approval. Do not commit, push, open PR, or merge unless current authorization explicitly permits it.


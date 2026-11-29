# T-103 — Translate domain/architecture documentation

**Metadata:** phase 1; status **Merged (#390)**; priority P2; size L; risk high; depends on T-101; blocks T-106; suggested owner Kevin.

## Context and why

Spanish legal readiness, old implementation plan, and song-editor research need careful treatment. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md) and [phase 1](../phases/PHASE-1-HYGIENE.md).

## Exact scope

Split by file; preserve citations and quotes; mark historical plans; owner/legal review for legal impact.

## Out of scope

No unrelated behavior, broad rename, new project, secret/provider mutation, or package addition without owner approval. Do not exceed listed paths.

## Files/paths likely touched

`docs/03-architecture/PLAN_IMPLEMENTACION_MASTER.md`; `docs/03-architecture/PAYMENTS-BILLING-MEXICO-LEGAL-READINESS-2026-11.md`; `docs/03-architecture/SONG-EDITOR-OPEN-SOURCE-RESEARCH.md`. `docs/02-domain/` was reviewed and had no Spanish engineering prose in scope.

## Implementation plan

1. Confirm source and dependencies on approved branch.
2. Make smallest change satisfying acceptance criteria.
3. Update canonical docs, BOARD.md, and .scratch/NOW.md only when status changes.
4. Report contract, security, or scope questions before proceeding.

## Acceptance criteria

- [x] English prose preserves meaning, citations, status, and links; no ADR changes.
- [x] No secret, personal data, localized UI copy, or unrelated file changes.
- [x] Combined owner-requested documentation PR uses the repository template.

## Tests to add or update
**Commands and expected results:** use the relevant commands in [README.md](../README.md#validation-command-reference). Commands exit 0, focused regression tests pass, and required external infrastructure is available. Report unmet prerequisites; never claim an unrun check.


Paragraph and heading review; link and citation comparison; `git diff --check`. Legal/tax review remains required before relying on the historical readiness analysis.

## Rollback plan

Revert affected document commit.

## Risks and warning signs

Stop on ADR/phase conflict, public contract/security change, missing evidence, or dependency/provider cost. Record conflict; do not infer approval.

## Suggested branch and commits

- Branch: docs/translate-domain-architecture
- Commit: docs(architecture): translate reviewed architecture documents

## Definition of Done

Acceptance passes; applicable checks green; docs English; BOARD.md and .scratch/NOW.md reflect actual state; PR uses .github/pull_request_template.md; owner review and Git authorization are explicit.

## Execution prompt

> Work only on T-103 in Sonivo. Read AGENTS.md, docs/00-context/CONTEXT.md, accepted decisions in docs/03-architecture/DECISIONS.md, and this ticket. Verify paths/status before editing. Implement only this scope. Preserve routes, Group authorization, host-only cookies, antiforgery, RLS, and SignalR unless an accepted decision changes them. Write engineering docs, comments, logs, tests, branch names, and commits in English; never translate locale files, fixtures, or user content. Add/update behavior tests. Run listed checks and report exact results. Update docs/04-delivery/BOARD.md and .scratch/NOW.md when ticket state changes. Do not install packages or change providers without explicit owner approval. Do not commit, push, open PR, or merge unless current authorization explicitly permits it.


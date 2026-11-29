# T-107 — Define documentation taxonomy and contributor entry points

**Metadata:** phase 1; status **Merged (#391)**; priority P2; size M; risk medium; depends on T-101; blocks T-201; suggested owner Kevin.

## Context and why

Architecture docs mix specs/research/audits/runbooks. Root CONTRIBUTING/CODEOWNERS/issues absent; AGENTS, docs SECURITY and index exist. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md) and [phase 1](../phases/PHASE-1-HYGIENE.md).

## Exact scope

Define canonical, proposed, historical, research, and operations labels in the knowledge index. Add a concise root contribution guide and link it from `README.md`. Add no new ADR structure and move no existing document.

## Out of scope

No unrelated behavior, broad rename, new project, secret/provider mutation, or package addition without owner approval. Do not exceed listed paths.

## Files/paths likely touched

`docs/00-context/INDEX.md`; `CONTRIBUTING.md`; `README.md`; `docs/04-delivery/README.md`.

## Implementation plan

1. Confirm source and dependencies on approved branch.
2. Make smallest change satisfying acceptance criteria.
3. Update canonical docs, BOARD.md, and .scratch/NOW.md only when status changes.
4. Report contract, security, or scope questions before proceeding.

## Acceptance criteria

- [x] Taxonomy defines canonical/proposed/historical/research/operations; no files moved.
- [x] Contributor guide links existing source-of-truth, security, test, language, and Git rules.
- [x] No secret, personal data, localized UI copy, or unrelated file changes.
- [x] Included in the owner-requested Phase 1 hygiene PR using the repository template.

## Tests to add or update
**Commands and expected results:** use the relevant commands in [README.md](../README.md#validation-command-reference). Commands exit 0, focused regression tests pass, and required external infrastructure is available. Report unmet prerequisites; never claim an unrun check.


Link check; template check; git diff --check.

## Rollback plan

Revert taxonomy PR.

## Risks and warning signs

Stop on ADR/phase conflict, public contract/security change, missing evidence, or dependency/provider cost. Record conflict; do not infer approval.

## Suggested branch and commits

- Branch: docs/documentation-taxonomy
- Commit: docs(architecture): define documentation taxonomy

## Definition of Done

Acceptance passes; applicable checks green; docs English; BOARD.md and .scratch/NOW.md reflect actual state; PR uses .github/pull_request_template.md; owner review and Git authorization are explicit.

## Execution prompt

> Work only on T-107 in Sonivo. Read AGENTS.md, docs/00-context/CONTEXT.md, accepted decisions in docs/03-architecture/DECISIONS.md, and this ticket. Verify paths/status before editing. Implement only this scope. Preserve routes, Group authorization, host-only cookies, antiforgery, RLS, and SignalR unless an accepted decision changes them. Write engineering docs, comments, logs, tests, branch names, and commits in English; never translate locale files, fixtures, or user content. Add/update behavior tests. Run listed checks and report exact results. Update docs/04-delivery/BOARD.md and .scratch/NOW.md when ticket state changes. Do not install packages or change providers without explicit owner approval. Do not commit, push, open PR, or merge unless current authorization explicitly permits it.


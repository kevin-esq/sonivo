# T-106 — Add English-prose regression check

**Metadata:** phase 1; status **Merged (#391)**; priority P2; size S; risk medium; depends on T-102, T-103, T-104; blocks none; suggested owner Kevin.

## Context and why

Docs policy requires English; locale dictionaries and fixtures are excluded. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md) and [phase 1](../phases/PHASE-1-HYGIENE.md).

## Exact scope

Add a dependency-free Node.js heuristic that checks newly added Markdown lines in the Git diff. Do not fail on unchanged legacy prose. Exclude test fixtures and localized content; ignore code fences, inline code, and quoted examples. Provide a documented false-positive override.

## Out of scope

No unrelated behavior, broad rename, new project, secret/provider mutation, or package addition without owner approval. Do not exceed listed paths.

## Files/paths likely touched

`tools/scripts/check-english-docs.mjs`; `tools/scripts/tests/english-doc-check.test.mjs`; `tools/scripts/tests/fixtures/english-doc-check/`; `.github/workflows/ci.yml`; `docs/04-delivery/README.md`.

## Implementation plan

1. Confirm source and dependencies on approved branch.
2. Make smallest change satisfying acceptance criteria.
3. Update canonical docs, BOARD.md, and .scratch/NOW.md only when status changes.
4. Report contract, security, or scope questions before proceeding.

## Acceptance criteria

- [x] Spanish fixture is detected; English, quoted examples, code, fixture paths, and locale paths are excluded as specified.
- [x] Existing untouched Markdown is not scanned; the check evaluates added diff lines only.
- [x] No dependency, product behavior, or locale data changed.
- [x] Included in the owner-requested Phase 1 hygiene PR using the repository template.

## Tests to add or update
**Commands and expected results:** use the relevant commands in [README.md](../README.md#validation-command-reference). Commands exit 0, focused regression tests pass, and required external infrastructure is available. Report unmet prerequisites; never claim an unrun check.


`node --test tools/scripts/tests/english-doc-check.test.mjs`; run `node tools/scripts/check-english-docs.mjs` against the branch diff; CI invokes both commands.

## Rollback plan

Remove check and CI hook.

## Risks and warning signs

Stop on ADR/phase conflict, public contract/security change, missing evidence, or dependency/provider cost. Record conflict; do not infer approval.

## Suggested branch and commits

- Branch: chore/phase-1-hygiene-closeout
- Commit: ci(docs): flag non-English documentation prose

## Definition of Done

Acceptance passes; applicable checks green; docs English; BOARD.md and .scratch/NOW.md reflect actual state; PR uses .github/pull_request_template.md; owner review and Git authorization are explicit.

## Execution prompt

> Work only on T-106 in Sonivo. Read AGENTS.md, docs/00-context/CONTEXT.md, accepted decisions in docs/03-architecture/DECISIONS.md, and this ticket. Verify paths/status before editing. Implement only this scope. Preserve routes, Group authorization, host-only cookies, antiforgery, RLS, and SignalR unless an accepted decision changes them. Write engineering docs, comments, logs, tests, branch names, and commits in English; never translate locale files, fixtures, or user content. Add/update behavior tests. Run listed checks and report exact results. Update docs/04-delivery/BOARD.md and .scratch/NOW.md when ticket state changes. Do not install packages or change providers without explicit owner approval. Do not commit, push, open PR, or merge unless current authorization explicitly permits it.


# T-301 — Define liveness/readiness semantics

**Metadata:** phase 3; status **Merged (#411)**; priority P1; size S; risk medium; depends on T-501; blocks T-502; suggested owner Kevin.

## Context and why

/api/health and DB /api/health/ready exist; no /health/live found. See [recommendation verification](../RECOMMENDATIONS-VERIFICATION.md) and [phase 3](../phases/PHASE-3-RESILIENCE.md).

## Exact scope

Specify process-only and DB probes; map host probes; test before route changes.

## Out of scope

No unrelated behavior, broad rename, new project, secret/provider mutation, or package addition without owner approval. Do not exceed listed paths.

## Files/paths likely touched

ObservabilityEndpoints.cs; render.yaml; API tests; DEPLOYMENT.md

## Implementation plan

1. Confirm source and dependencies on approved branch.
2. Make smallest change satisfying acceptance criteria.
3. Update canonical docs, BOARD.md, and .scratch/NOW.md only when status changes.
4. Report contract, security, or scope questions before proceeding.

## Acceptance criteria

- [ ] Liveness independent of DB; readiness fails on DB outage; compatibility retained or approved.
- [ ] No secret, personal data, localized UI copy, or unrelated file changes.
- [ ] One small PR using the repository template.

## Tests to add or update
**Commands and expected results:** use the relevant commands in [README.md](../README.md#validation-command-reference). Commands exit 0, focused regression tests pass, and required external infrastructure is available. Report unmet prerequisites; never claim an unrun check.


Integration tests DB up/down and config review.

## Rollback plan

Restore prior mapping with compatibility tests.

## Risks and warning signs

Stop on ADR/phase conflict, public contract/security change, missing evidence, or dependency/provider cost. Record conflict; do not infer approval.

## Suggested branch and commits

- Branch: feature/health-probes
- Commit: feat(api): define liveness and readiness probes

## Definition of Done

Acceptance passes; applicable checks green; docs English; BOARD.md and .scratch/NOW.md reflect actual state; PR uses .github/pull_request_template.md; owner review and Git authorization are explicit.

## Execution prompt

> Work only on T-301 in Sonivo. Read AGENTS.md, docs/00-context/CONTEXT.md, accepted decisions in docs/03-architecture/DECISIONS.md, and this ticket. Verify paths/status before editing. Implement only this scope. Preserve routes, Group authorization, host-only cookies, antiforgery, RLS, and SignalR unless an accepted decision changes them. Write engineering docs, comments, logs, tests, branch names, and commits in English; never translate locale files, fixtures, or user content. Add/update behavior tests. Run listed checks and report exact results. Update docs/04-delivery/BOARD.md and .scratch/NOW.md when ticket state changes. Do not install packages or change providers without explicit owner approval. Do not commit, push, open PR, or merge unless current authorization explicitly permits it.

## Delivery record (2027-01-02)

- **FACT:** Merged into `develop` through PR [#411](https://github.com/kevin-esq/sonivo/pull/411) (`25224bd9`); its CI checks passed.
- **FACT:** `DEPLOYMENT.md` records the probes; `/api/health` and `/api/health/ready` (503 without a database) are mapped in `ObservabilityEndpoints.cs`.

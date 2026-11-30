# Security sweep disposition — 2026-10

**Status:** Historical static review with current-source spot checks on `origin/develop` at `3800283` (2026-11-29). This is not a current security certification.

## Scope and limits

The source review is [SECURITY-SWEEP-DEVELOP-26df6f5.md](https://github.com/kevin-esq/sonivo/blob/3800283/.scratch/security-sweep-26df6f5/SECURITY-SWEEP-DEVELOP-26df6f5.md), based on commit `26df6f5` (2026-10-05). Its remediation notes are in [REMEDIATION-PLAN-DEVELOP-26df6f5.md](https://github.com/kevin-esq/sonivo/blob/3800283/.scratch/security-sweep-26df6f5/REMEDIATION-PLAN-DEVELOP-26df6f5.md). The review reported no Critical, High, or Medium findings; two Low findings; and nine Informational findings.

The original review did not run dynamic testing or inspect all Git history for secrets. Gitleaks is not installed in the current environment, and no tooling was installed. A bounded text review of the two reports found no obvious credential-like assignments; this does not prove that the repository or its history is free of secrets.

## Finding disposition

| ID | Current disposition | Evidence or remaining work |
| --- | --- | --- |
| SWEEP-01 — client `x-tenant-slug` header | **Resolved by removal of code.** | Commit `b6b93da` removed the old layout's header read. Current `develop` has no tracked `middleware.ts` or `proxy.ts`, and no `x-tenant-slug` or `x-forwarded-host` match under `apps/` or `packages/`. Reassess if server-side host/header tenant resolution returns. |
| SWEEP-02 — redundant `.DisableAntiforgery()` | **Resolved.** | No active `.DisableAntiforgery()` call remains in the API source. `Program.cs` documents that the prior calls were no-ops under the global antiforgery middleware. |
| SWEEP-03 — in-memory passkey challenge state | **Documented single-instance limitation.** | `SECURITY.md` records process-local challenge state. Shared storage or another scale-out design remains separate work. |
| SWEEP-04 — in-memory rate-limit and session-handoff state | **Documented single-instance limitation.** | The 2026-10 audit records per-process state. Multi-instance behavior has not been validated by this disposition. |
| SWEEP-05 — real member email visibility | **Open product decision.** | `MembershipHandlers.cs` omits synthetic `@managed.invalid` addresses but returns real addresses to Group members. Decide the intended visibility before changing behavior. This note makes no legal conclusion. |
| SWEEP-06 — `calendar.ics` cookie-only access | **Open product decision.** | The 2026-10 audit records a revocable subscription URL as a product decision. No token feature is authorized by this note. |
| SWEEP-07 — blob object-key naming | **Not reverified.** | Recompare current storage behavior with its canonical design note before classifying or changing it. |
| SWEEP-08 — migration `ProductVersion` metadata | **Not reverified.** | The historical report described an informational metadata mismatch; no current defect is asserted here. |
| SWEEP-09 — `LeaveRoom` membership recheck | **Not reverified.** | Review current hub membership and revocation behavior before deciding whether follow-up is needed. |
| SWEEP-10 — WebAuthn attestation statement verification | **Documented design posture; not independently re-reviewed here.** | `SECURITY.md` states that attestation statements are not verified when conveyance is `none`; retain this as an explicit limitation, not a claim of attestation verification. |
| SWEEP-11 — tenant routes on the apex host | **Not reverified.** | Reassess against the current host and routing topology before classifying or changing it. |

## Historical session-cookie incident

**FACT:** The [historical white-label spike notes](https://github.com/kevin-esq/sonivo/blob/3800283/.scratch/spikes/README.md) and [white-label specification](../04-delivery/specs/PHASE-WHITELABEL-SPEC.md) record an in-memory read of a real `sonivo.onrender.com` session cookie during SPIKE-2. No navigation, request, login, or write was performed with it. The cookie value is intentionally not reproduced here.

**Rotation status: UNVERIFIED in tracked records.** Treat rotation as pending until the owner confirms whether it occurred and records the date. If that session can still be valid, revoke it through the normal session-management procedure.

## Retention decision

The two detailed working reports are removed from the tracked tree. This concise disposition and the canonical security contract remain. Public Git history is not rewritten. If a verified credential is later found, rotate it first and handle history remediation as a separate, explicitly approved incident response.

## References

- [Security contract](SECURITY.md)
- [Security audit — 2026-10](SECURITY-AUDIT-2026-10.md)
- [Security audit — 2026-09](SECURITY-AUDIT-2026-09.md)

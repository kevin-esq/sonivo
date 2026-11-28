# Remediation plan — develop @ 26df6f5

**Source:** [`SECURITY-SWEEP-DEVELOP-26df6f5.md`](SECURITY-SWEEP-DEVELOP-26df6f5.md) · Repo `kevin-esq/sonivo` · `develop` @ `26df6f5`.
**Priority** = f(severity × exploitability × exposure × tenancy impact).

---

## P0 — breaks tenancy or exposes credentials

**None.** The tenancy invariant (`client groupId` ≠ authorization) holds: no finding compromises isolation between Groups or exposes credentials/sessions.

> No P0 tickets are created. If a multi-instance deployment is enabled in the future, escalate **SWEEP-03/04** (see P1), because in-memory state would then become an auth-correctness gap.

---

## P1 — relevant hardening/correctness (Low)

### SWEEP-01 · `sec(next): strip client-supplied tenant header on apex`
- **Files:** `web/sonivo-next/middleware.ts`.
- **Strategy:** In the no-tenant branch, call `requestHeaders.delete('x-tenant-slug')` before `NextResponse.next`; optionally delete any incoming `x-tenant-slug` **before** setting the resolved value (prevents contamination on tenant hosts).
- **Acceptance criteria:**
  - A request to `sonvo.lat/` with `x-tenant-slug: X` renders the neutral shell (without X branding).
  - On `X.sonvo.lat`, the incoming header is ignored and the host slug takes precedence.
- **Verification test:** Unit test for `middleware` (apex host + malicious header ⇒ header removed) or Playwright E2E with a modified header.
- **Dependencies:** none. **Regression:** low (internal headers only). **Ready for PR:** yes.
- **type(scope):** `fix(next): ignore client-supplied tenant header on apex`

### SWEEP-02 · `chore(api): remove no-op DisableAntiforgery on google test hook`
- **Files:** `src/Sonivo.Api/Auth/GoogleAuthSetup.cs`.
- **Strategy:** Remove `.DisableAntiforgery()` (consistent with B3) **or** leave an explicit comment that it is a no-op against the global middleware. Add a test confirming the dev hook still requires `X-CSRF-TOKEN`.
- **Acceptance criteria:** The dev endpoint still returns 400 without a CSRF token; no misleading API call remains.
- **Verification test:** API test (POST without `X-CSRF-TOKEN` ⇒ 400) with the hook enabled in Development.
- **Dependencies:** none. **Regression:** low. **Ready for PR:** yes.
- **type(scope):** `chore(auth): drop no-op DisableAntiforgery from dev google callback`

### SWEEP-09 · `fix(realtime): re-authorize LeaveRoom membership`
- **Files:** `src/Sonivo.Api/Realtime/PracticeRoomHub.cs`.
- **Strategy:** Revalidate the participant before removing them from the room (or document that leaving is presence-only).
- **Acceptance criteria:** A removed user cannot retain presence after a heartbeat/Leave.
- **Verification test:** Hub test. **Dependencies:** none. **Regression:** low. **Ready for PR:** yes.
- **type(scope):** `fix(realtime): re-check membership on conductor room leave`

---

## P2 — informational/product decisions/technical debt

### SWEEP-03 · `chore(auth): document or externalize passkey challenge store`
Decision and action depend on multi-instance tolerance. Test: deployment with two replicas or an `IDistributedCache` test.
`type(scope): chore(auth): shared WebAuthn challenge store for multi-instance`

### SWEEP-04 · `chore(infra): shared rate-limit + session-handoff state`
Same family as SWEEP-03. `type(scope): chore(infra): distributed rate-limit and handoff state`

### SWEEP-05 · `docs(product): decide member email visibility`
Requires a product ADR (B15). `docs(product): member directory email visibility`

### SWEEP-06 · `feat(calendar): revocable per-group subscription token`
Product decision (B12). `feat(calendar): revocable per-group ics subscription token`

### SWEEP-07 · `docs(security): align blob key scheme with design note`
Documentation/code alignment. `docs(security): correct blob object-key scheme in SECURITY.md`

### SWEEP-08 · `chore(ef): refresh migration ProductVersion metadata`
Resolve when generating the next migration. `chore(ef): regenerate migration metadata header`

### SWEEP-10 · `docs(security): record WebAuthn attestation posture`
Documented; hardening decision remains open. `docs(security): record attestation non-verification decision`

### SWEEP-11 · `fix(next): restrict tenant routes on apex`
Canonicalization. `fix(next): 404 tenant routes when served from apex`

---

## Recommended execution order

1. **SWEEP-01** (middleware) — isolated and highest hardening value.
2. **SWEEP-02** (no-op CSRF) — consistency cleanup.
3. **SWEEP-09** (LeaveRoom) — small.
4. P2 according to product/deployment decisions (03/04/05/06).

## Post-fix verification checklist

- [ ] `dotnet build Sonivo.slnx` passes (0 warnings).
- [ ] `dotnet test Sonivo.slnx` passes (including PostgreSQL integration).
- [ ] `npm run build` (web) passes.
- [ ] Semgrep finds no new findings in changed files.
- [ ] `dotnet list package --vulnerable --include-transitive` + `npm audit` = 0.
- [ ] Playwright E2E tenancy/CSRF journeys pass.
- [ ] CI (`ci.yml`, `codeql.yml`, `security.yml`) passes.

---

## Plan scope and limits

- Empty P0 **does not** mean “no risk”: the audit was **static**; dynamic PoCs (`docker-sandbox`) and Playwright **were not run** (see §2.4 of report A). Recommendation: repeat with dynamic testing when budget/environment are available.
- If any new dynamic finding appears, prioritize it over this list.

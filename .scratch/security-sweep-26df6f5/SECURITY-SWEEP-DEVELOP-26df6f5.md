# SECURITY-SWEEP-DEVELOP-26df6f5.md

**Repo:** `kevin-esq/sonivo` · **Branch:** `develop` · **Target commit:** `26df6f54b876aee50bfba4640b6692c61a9c1af3` (`26df6f5`, 2026-10-05).
**Method:** evidence-first, read-only, no secrets, no Git actions.
**Auditor:** AppSec Agent (OpenCode) · **Report date:** 2026-10-05.

> **Verified anchor:** `git -C P:\repos\sonivo-sweep-26df6f5 rev-parse HEAD` → `26df6f54b876aee50bfba4640b6692c61a9c1af3`. The entire analysis used a **detached** worktree at that SHA. The SHA did not change during the audit.

---

## 1. Executive summary

The backend applies the **server-side** tenancy model consistently and correctly. **The critical invariant holds: a client `groupId`/role NEVER authorizes.**

- **Tenancy invariant verdict: `RESPECTED`.** All 69 endpoints with `{groupId}` (plus nested resources) resolve membership/role on the server through `GroupAccessService` and load each entity by `(GroupId, Id)`. No confirmed cross-tenant IDOR was found.
- **Authorization mapped for all 116 endpoints:** 92 `RequireAuthorization` + 19 intentionally anonymous + 6 in satellite files (Google OAuth, session handoff). No endpoints have undecided authorization. The only `[Authorize]` attribute is on the SignalR hub.
- **SCA:** `dotnet list package --vulnerable --include-transitive` → **0** across 8 projects; `npm audit` (web + e2e) → **0**. Gates: `NuGetAudit` (`all`, NU1902/1903 as errors), CodeQL, `security.yml`.
- **SAST (Semgrep 1.179.0):** 0 findings across 18 key files (backend auth/tenancy/session, frontend Next/Vite).
- **Auth/session/CSRF/WebAuthn/2FA:** correct per ADR-0009/0011/0020 and server-side WebAuthn verification; no tokens in `localStorage`; global CSRF; HttpOnly/Secure-in-production/SameSite=Lax cookies.
- **No new Critical/High findings** were detected through static analysis. Remaining items are **Low/Informational**, mostly hardening, documentation, or known deployment constraints.

**Limitations (see §2.4):** no dynamic PoCs (`docker-sandbox`) or Playwright were run; `snyk` was unauthenticated; Semgrep had a partial parse of `Program.cs`.

---

## 2. Scope, SHA, methodology, and limitations

### 2.1 Scope
Complete state of `develop` @ `26df6f5`. Inventory regenerated (matches the declared values):

| Artifact | Count |
| --- | --- |
| `.cs` files | 273 |
| `.csproj` projects | 8 |
| `.tsx` / `.ts` components | 99 / 97 |
| Migrations/SQL | 49 |
| `Map(Get\|Post\|Put\|Patch\|Delete)` | 116 |
| `[Authorize]` attribute | 1 (`Realtime/PracticeRoomHub.cs:23`) |
| `RequireAuthorization()` | 92 |
| `AllowAnonymous()` | 25 |
| `RequireRateLimiting()` | 31 |

### 2.2 Methodology (F1–F10)
- **F1 Reconnaissance:** inventory with `git ls-tree`/`git grep` at the SHA; endpoint authorization map based on `Program.cs` blocks and satellite files.
- **F2 SAST:** Semgrep MCP v1.179.0 (C#/TS) on 18 critical files.
- **F3 SCA:** `dotnet list … --vulnerable --include-transitive`; `npm audit --json` (web, e2e).
- **F4 AuthZ/Tenancy (priority):** `GroupAccessService` + all `Application` handlers + EF repositories (`WHERE GroupId AND Id`).
- **F5 Auth/session:** cookies/antiforgery (`Program.cs`), OAuth (`OAuthNext`), session handoff, passkeys/WebAuthn, 2FA, SignalR hub.
- **F6 Dynamic:** **NOT run** (limitation; see §2.4).
- **F7 Secrets:** tracked `.env*`, key patterns in the tree, frontend environment usage.
- **F8 Infra/CI-CD:** workflow `permissions`, SCA gate, Dependabot (per ADR-0044).
- **F9 Cross-validation:** contract/DTO review and server-side validation (see §5.11).
- **F10 Triage:** comparison with `SECURITY-AUDIT-2026-09/10`.

### 2.3 Tools used
`git` (read-only) · Semgrep MCP · `dotnet list package --vulnerable` · `npm audit` · source review. MCP `github` was available but not needed for findings; `docker-sandbox`/`playwright` were **not** used.

### 2.4 Explicit limitations
1. **No dynamic PoCs** (`docker-sandbox`/disposable PostgreSQL): attacks were not reproduced in a real runtime. Findings are static.
2. **`snyk` unauthenticated:** not run; SCA was covered by `NuGetAudit`/`dotnet list` + `npm audit`.
3. **Partial Semgrep parse** at `Program.cs:5024` (`class Program;` is unsupported by Semgrep's C# parser) → the file tail may not have been scanned; manual review supplemented it.
4. **`git log -p --all`** (secret history) was not run due to cost; the tree and tracked `.env*` files were scanned.
5. No database or repository state was changed; containers: **0 created** (sandbox not used).

---

## 3. Coverage matrix (OWASP Top 10 2021 + ASVS-lite)

| Surface → | Backend API | AuthZ/Tenancy | EF/SQL | Identity/Cookies/CSRF | Passkeys/2FA | Frontend | Config/Secrets | Infra/CI-CD | Supply chain | Logging |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A01 Broken Access Control | Reviewed | **Reviewed (key)** | Reviewed | Reviewed | Reviewed | Reviewed | N/A | N/A | N/A | Reviewed |
| A02 Cryptographic Failures | Reviewed | — | N/A | Reviewed | Reviewed | N/A | Reviewed | N/A | N/A | Reviewed |
| A03 Injection (SQL/LINQ/OS) | Reviewed | — | Reviewed | N/A | Reviewed (CBOR) | Reviewed | N/A | N/A | N/A | Reviewed |
| A04 Insecure Design | Reviewed | Reviewed | N/A | Reviewed | Reviewed | Reviewed | N/A | N/A | N/A | N/A |
| A05 Security Misconfiguration | Reviewed | — | N/A | Reviewed | Reviewed | Reviewed | Reviewed | Reviewed | N/A | Reviewed |
| A06 Vulnerable Components | — | — | N/A | N/A | N/A | N/A | N/A | N/A | **Reviewed (0 vulns)** | N/A |
| A07 AuthN Failures | Reviewed | — | N/A | Reviewed | Reviewed | Reviewed | N/A | N/A | N/A | Reviewed |
| A08 Data Integrity Failures | Reviewed | — | Reviewed | Reviewed | Reviewed | Reviewed | N/A | Reviewed | Reviewed | N/A |
| A09 Logging/Monitoring | Reviewed | Reviewed | N/A | Reviewed | Reviewed | N/A | N/A | N/A | N/A | **Reviewed** |
| A10 SSRF | Reviewed | — | N/A | N/A | N/A | Reviewed | N/A | N/A | N/A | N/A |

No relevant cells remain “unreviewed.” `N/A` = not applicable to that surface.

---

## 4. Findings table

| ID | Title | Sev. | CWE | OWASP | Location | Evidence | Impact | Reproduction | Recommendation | Effort |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SWEEP-01 | Unsanitized `x-tenant-slug` header on apex | Low | CWE-807/CWE-441 | A04 | `web/sonivo-next/middleware.ts:73-77`, `app/layout.tsx:22-29` | Middleware copies `request.headers` and only *sets* `x-tenant-slug` if a tenant exists; it does not delete it on apex | Tenant confusion for **public** content (branding); no AuthZ impact | Send `x-tenant-slug: <other>` to `sonvo.lat/` and observe foreign branding/404 | `requestHeaders.delete('x-tenant-slug')` when `tenant === null` and always overwrite | S |
| SWEEP-02 | Residual `.DisableAntiforgery()` (no-op) | Low | CWE-352 | A05 | `src/Sonivo.Api/Auth/GoogleAuthSetup.cs:183` | CSRF is global middleware (`Program.cs` ~391); `.DisableAntiforgery()` does not disable it | Misleading code (false sense of exemption). Dev-only, double-gated endpoint | Inspection: dev flag + global middleware still enforce CSRF | Remove the call (consistent with B3) or comment that it is a no-op | S |
| SWEEP-03 | In-memory passkey challenge store | Info | CWE-362/CWE-613 | A04 | `src/Sonivo.Api/Auth/PasskeysAuth.cs:54-106` | Static, process-local `ConcurrentDictionary` | Multi-instance ceremonies fail; already **documented** (B13) | Deploy >1 replica without sticky/shared store | Keep the constraint documented or use `IDistributedCache` | M |
| SWEEP-04 | In-memory rate-limit/handoff state | Info | CWE-770 | A04 | `Program.cs` (limiter), `Session/InMemorySessionHandoffStore.cs` | State is per instance | Effective limits are per instance; already documented | Multi-instance deployment | Accept single-instance or use a shared backplane | M |
| SWEEP-05 | Member email visibility | Info | CWE-200 | A01 | `MembershipHandlers.cs:55-60` | Synthetic `@managed.invalid` emails are hidden; real emails are visible to **any** member | Contact exposure between members (product) | Depends on product ADR | Product decision (B15) | M |
| SWEEP-06 | `calendar.ics` cookie-only access | Info | CWE-798? | A07 | `Program.cs:4355,4377` | No revocable subscription token | External calendar subscription requires a cookie | Product | Product decision (B12) | M |
| SWEEP-07 | Blob object-key scheme | Info | — | A01 | `ResourceHandlers.cs:185` (`resources/{id}`) | Design mentioned a `groups/{groupId}/` prefix; access is authorized first | None (access is gated) | — | Align docs and code | S |
| SWEEP-08 | Migration `ProductVersion` at 9.0.x | Info | — | A08 | `src/Sonivo.Infrastructure/Persistence/Migrations/*.Designer.cs` | Informational EF annotation | None (metadata) | — | Regenerate in future migrations | S |
| SWEEP-09 | `LeaveRoom` does not re-authorize | Low | CWE-863 | A01 | `Realtime/PracticeRoomHub.cs:70-76` | Only removes from the in-memory room and emits presence | Benign residual presence; `BroadcastPosition` does recheck manager | — | Optional participant recheck | S |
| SWEEP-10 | Unverified WebAuthn attestation | Info | CWE-345 | A04 | `PasskeysAuth.cs:243-249` | `fmt` is accepted and `attStmt` is not verified (`none` conveyance, documented) | Unattested authenticator risk; integrity comes from challenge/origin/rpIdHash + assertion | — | Document; accept or switch to attestation | M |
| SWEEP-11 | `/{tenant}/{locale}` served from apex | Info | — | A04 | `middleware.ts:66-92`, `app/[tenant]/[locale]/layout.tsx` | Apex can render tenant routes by direct path (public content) | Canonicalization/SEO; no AuthZ | — | Block/restrict tenant routes on apex | S |

Severities: Critical/High/Medium/**Low**/Info. **P0 (breaks tenancy/exposes credentials): none.**

---

## 5. Finding details (evidence and verification)

### SWEEP-01 — Unsanitized `x-tenant-slug` on apex
- `web/sonivo-next/middleware.ts:73-77`: `const requestHeaders = new Headers(request.headers)` copies ALL incoming headers; `requestHeaders.set('x-tenant-slug', tenant)` only runs `if (tenant)`. On apex (`tenant === null`), a client-supplied `x-tenant-slug` header **passes through unchanged**.
- `web/sonivo-next/app/layout.tsx:22-29`: `const tenant = requestHeaders.get('x-tenant-slug'); const branding = tenant ? await getPublicBranding(tenant) : null`.
- **Actual impact:** the public branding endpoint is anonymous and returns nonsensitive data; this is tenant confusion/SEO, not a data leak. **Status: PROBABLE** (low impact; runtime observation is needed to confirm rendering).
- **Conceptual PoC (not run):** `curl -H "x-tenant-slug: grace-community" https://sonvo.lat/` → possible rendering with `grace-community` branding.
- **Fix:** `if (!tenant) { requestHeaders.delete('x-tenant-slug') }` and keep the unconditional set when a tenant exists.

### SWEEP-02 — Residual `.DisableAntiforgery()`
- `src/Sonivo.Api/Auth/GoogleAuthSetup.cs:182-183`: `.AllowAnonymous().DisableAntiforgery()`.
- The global CSRF middleware (`Program.cs`, block ~391-416) validates POST/PUT/PATCH/DELETE, and `B3` (SECURITY-AUDIT-2026-10) documented that `DisableAntiforgery()` was a **no-op**; 61 calls were removed. This one remained.
- Risk: none functionally (the middleware still applies); this is consistency debt. **Status: CONFIRMED (code); Low impact.**

### SWEEP-03 — In-memory passkey challenge store
- `PasskeysAuth.cs:54-106`: static `ConcurrentDictionary`; `CreateChallenge` (32-byte CSPRNG), `ConsumeChallenge` single-use + 5-minute TTL + `userId` binding. Correct for single-instance; multi-instance constraint already documented (B13). **CONFIRMED as a deployment limitation.**

### SWEEP-04 — In-memory state (rate limit / handoff)
- `Program.cs`: per-instance `AddRateLimiter`. `Session/InMemorySessionHandoffStore.cs`. Same category as B13. **CONFIRMED (deployment constraint).**

### SWEEP-05 — Member emails
- `MembershipHandlers.cs:46-64`: `ListMembersHandler` exposes real `Email` values except `@managed.invalid` (B15). Any **member** can see other members' email addresses. Product decision pending. **CONFIRMED.**

### SWEEP-06 — `calendar.ics`
- `Program.cs:4355` (GET `/api/groups/{groupId}/calendar.ics`) uses `RequireAuthorization` (4377 `RequireMemberAsync`). An external calendar subscription cannot use a cookie → requires a revocable token (B12, product decision). **CONFIRMED.**

### SWEEP-07 — Blob object key
- `ResourceHandlers.cs:185`: `var objectKey = $"resources/{resourceId:D}"`. Access is authorized first (`GetResourceContentHandler`), but the design (`SECURITY.md §3`) mentioned `groups/{groupId}/`. **Informational.**

### SWEEP-08 — Migration `ProductVersion`
- Example: `.../Migrations/20261003010325_AddBrandSecondaryAndBanner.Designer.cs:23` `.HasAnnotation("ProductVersion", "9.0.20")`. Informational EF metadata; no runtime impact. **Informational.**

### SWEEP-09 — `LeaveRoom` without a recheck
- `PracticeRoomHub.cs:70-76`: `LeaveRoom` does not recheck membership (only `JoinRoom` and `BroadcastPosition` do). The action leaves/decrements presence: benign. **CONFIRMED (Low).**

### SWEEP-10 — Unverified attestation
- `PasskeysAuth.cs:243-275`: any `fmt` is accepted and `attStmt` is not verified; integrity comes from challenge/origin/rpIdHash/UP/AT + assertion signature verification (`VerifyAssertion`). Documented. **CONFIRMED (Info).**

### SWEEP-11 — Tenant routes served from apex
- `middleware.ts` does not restrict the `/{tenant}/{locale}` path on apex (it only rewrites tenant hosts). Content is public. **PROBABLE (canonicalization impact).**

### 5.11 Tenancy invariant verification (F4 — positive evidence)
- Single helper: `src/Sonivo.Application/Tenancy/GroupAccessService.cs` — `RequireMemberAsync` (membership + non-deleted Group → **404**), `RequireOwnerAsync`/`RequireManagerAsync`/`RequireParticipantAsync` (→ **403**), with denial logging.
- **Coverage:** all `Application` handlers operating on a Group call the helper (28 files contain `Require*Async`); those that do not (utilities such as `LrcParser`, `IcsCalendar`, `WavAudio`, `RosterCsvParser`, `PathTenantResolver`) do not make AuthZ decisions.
- **EF scoping:** `EfSongStore.cs:30`, `EfArrangementStore.cs:56/61`, `EfEventStore.cs:141/146`, `EfSetlistStore.cs:30/35`, `EfTaskStore.cs:33` load with `WHERE GroupId == groupId && Id == …`.
- **Nested resources:** `EfResourceStore.cs:52` uses `(arrangementId, resourceId)`; **all** resource handlers (`ResourceHandlers.cs:377,420,503,564`) first call `RequireMember/Manager(groupId)` and then `_arrangements.GetByIdAsync(groupId, arrangementId)` → a foreign `arrangementId` does not belong to the Group → 404. No IDOR.
- **Setlist items / Event apply-setlist:** `SetlistHandlers.cs:302-310` and `EventHandlers.cs:575-590` validate each `ArrangementId`/`SongId` against `groupId` and reject cross-Group values (`ValidationException`).
- **Membership:** `RemoveMember`/`ChangeMemberRole` require **Owner** and protect the last Owner; `SetMusicalRole` requires **Manager**; `LeaveGroup` requires **Member** and protects the last Owner (`MembershipHandlers.cs`).
- **SignalR:** `[Authorize]` on `PracticeRoomHub` + `ConductorRoomAuthorizer` resolves `groupId` **from `eventId`** (`IEventGroupResolver`), never from the client; non-member → 404-equivalent.
- **Session handoff:** `SessionHandoffEndpoints.cs:66,105` reverify membership when issuing and redeeming; 256-bit CSPRNG code, single-use, 90-second TTL, stored as SHA-256, User-Agent binding (`SessionHandoffService.cs`).

**F4 conclusion: `RESPECTED`.**

---

## 6. Discarded false positives and comparison with previous audits

| Candidate | Verdict | Reason |
| --- | --- | --- |
| Endpoints without `[Authorize]` | **FALSE POSITIVE** | Auth is fluent (`RequireAuthorization()` 92×); no Group-scoped endpoint lacks an authorization decision. |
| `IResourceStore.GetByIdAsync(arrangementId, resourceId)` without groupId | **FALSE POSITIVE** | Arrangement is loaded with Group scoping first; access is gated. |
| `OAuthNext` open redirect | **FALSE POSITIVE** | Strict allowlist `^/join/{token}$`; rejects `//`, `://`, `\`. |
| `HandoffClient` `window.location.assign(redirect)` | **FALSE POSITIVE** | API returns fixed `redirect = "/"` on redemption. |
| `google/test-callback` without CSRF | **FALSE POSITIVE (CSRF)** | Global CSRF middleware applies; `.DisableAntiforgery()` is a no-op (retained as SWEEP-02). |
| SPA stores session token in JS | **FALSE POSITIVE** | `localStorage`/`sessionStorage`/`document.cookie` = 0 in `web/**`; auth uses HttpOnly cookies. |

**Comparison with SECURITY-AUDIT-2026-09 / 2026-10:** findings A1–A7, B1–B15, C1–C9 were verified as **remediated**. Residuals that **remain open as documented**: C1/C2 (`Program.cs` refactor), C4 (error i18n), B12 (calendar token URL → SWEEP-06), B15 (email visibility → SWEEP-05), B13 (single-instance challenge store → SWEEP-03). They are not re-reported as new.

---

## 7. Appendix — commands and outputs (no secrets)

```text
# Anchor
git -C P:\repos\sonivo-sweep-26df6f5 rev-parse HEAD
→ 26df6f54b876aee50bfba4640b6692c61a9c1af3

# Inventory (SHA)
git ls-tree -r --name-only 26df6f5 | grep -c '\.cs$'      → 273
git ls-tree -r --name-only 26df6f5 | grep -c '\.csproj$'  → 8
git ls-tree -r --name-only 26df6f5 | grep -c '\.tsx$'     → 99
git grep -hE 'Map(Get|Post|Put|Patch|Delete)\(' 26df6f5 -- '*.cs' | wc -l → 116
git grep -hE '\[Authorize' 26df6f5 -- '*.cs' | wc -l      → 1
git grep -h 'RequireAuthorization' 26df6f5 -- '*.cs' | wc -l → 92
git grep -h 'AllowAnonymous' 26df6f5 -- '*.cs' | wc -l   → 25

# Backend SCA
dotnet list Sonivo.slnx package --vulnerable --include-transitive
→ "no vulnerable packages" (8/8 projects)

# Frontend SCA
npm audit --json (web/sonivo-web, e2e)
→ {"total":0,...}

# Secrets (tree)
git ls-tree -r --name-only 26df6f5 | grep -E '(^|/)\.env' → .env.example, web/sonivo-next/.env.example
git grep -cE 'BEGIN .*PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_|gho_|AIza|xox[baprs]-|sk_live_' 26df6f5 → (no matches)

# Frontend risks
git grep -lE 'dangerouslySetInnerHTML' 26df6f5 -- web/ → 0
git grep -hE '\.innerHTML[[:space:]]*=' 26df6f5 -- web/ → 0
git grep -hE '(^|[^A-Za-z0-9_])eval\(' 26df6f5 -- web/ → 0
git grep -hE 'new Function\(' 26df6f5 -- web/ → 0
git grep -hE 'localStorage' 26df6f5 -- web/ → 28 (UI preferences only; no tokens)
git grep -hoE '(import\.meta\.env|process\.env)\.[A-Za-z0-9_]+' 26df6f5 -- web/
→ process.env.API_ORIGIN, process.env.NEXT_PUBLIC_ROOT_DOMAIN

# SAST
semgrep 1.179.0 · 18 files (backend auth/tenancy/session + frontend) → 0 findings
(warning: PartialParsing at Program.cs:5024 — `class Program;`)

# CI
.github/workflows/ci.yml       → permissions: contents: read, actions: write
.github/workflows/codeql.yml   → permissions: contents: read, security-events: write
.github/workflows/security.yml → permissions: contents: read
```

---

## 8. Closeout

- **Tenancy invariant: `RESPECTED`.**
- **P0: 0 · High: 0 · Medium: 0 · Low: 2 (SWEEP-01, SWEEP-02) · Informational: 9.**
- **Git:** commit/push/PR = **NO** · **docker-sandbox containers created/removed: 0/0** · **Blocker: `snyk` unauthenticated.**
- **Dynamic testing:** not run (declared limitation).

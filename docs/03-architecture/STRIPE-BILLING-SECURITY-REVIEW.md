# Stripe billing differential security review

## Follow-up — signed administration API (2026-11-14)

**Scope:** New HMAC administration routes, grant and suspension writes, projection into Group access, referral ordering, configuration gates, additive migration and runtime-principal grants. Source review, full local .NET suite, isolated PostgreSQL migration rehearsal, and local browser validation. No staging database, provider account, or live payment was accessed.

**Controls:** API defaults disabled and requires a second explicit database-isolation flag, Stripe provider, and sandbox environment; Live is rejected. Requests bind method/path/canonical query/body hash/timestamp/nonce/key/operation/asserted actor; signatures use constant-time comparison, a five-minute window, unique persisted nonces, 64 KiB body bound, per-IP rate limiting, scoped permissions, no-store responses, audit, and operation idempotency. Grant writes validate the catalog, reason, 90-day ceiling, and Group capacity. Suspension is separate from provider status, overrides subscription/trial/grant access, preserves data, keeps authorized read/export, and is re-applied during provider reconciliation. Administrative routes have no payment-provider mutations.

**Validation:** Release .NET suite passed 932/932 (Domain 251, Application 254, Integration 106, API 321). Focused tests cover HMAC signature and tampering, timestamp, nonce replay, scope denial, key rotation, grants, idempotent retries, suspension/reactivation, and audit. The additive migration applied to a new local PostgreSQL rehearsal database; 52 migrations are recorded, four admin tables exist, and EF reports no pending model changes. Runtime-role integration passed with reviewed table grants. The billing Playwright journeys passed 3/3 across Next.js, API, and isolated PostgreSQL; Axe reported no selector violations. TypeScript and Next production build passed. The standalone runtime verifier could not pass on the shared local PostgreSQL cluster because `sonivo_app` inherits `CONNECT` to other local databases through `PUBLIC`; no global ACL was changed. Stripe sandbox credentials were absent, so provider Checkout/webhook/renewal tests remain unrun. No charge, staging migration, or Live action occurred. Codex Security review remains pending finalization.

**Gates:** Do not configure secrets or enable the API until Phase 4.2 database isolation is complete. No RLS policy is added here. `AdminApi:Enabled=false` and `AdminApi:DatabaseIsolationReady=false` remain the defaults. Staging and Live remain unchanged. A reported earlier staging state (prior billing migrations, four Groups intact, readiness 200) was not rechecked in this work.

> **Current status (2026-11-14):** T-BILL-08 lifecycle implementation is locally complete. Historical 2026-11-05 findings remain below as evidence for that earlier revision; use the follow-up in this file for current lifecycle status. No staging/production migration, live charge, or Stripe Checkout was performed. Purge remains disabled pending operational safety gates.

## Follow-up — T-BILL-08 security review (2026-11-14)

**Scope:** Current Group archive/Trash/restore/purge, Billing Organization retention, legacy cleanup, blob key handling, ownership transfer locking, API authorization, runtime grants, migrations, and localized UI in `feature/plans-org-lifecycle`. Review was local only. No Stripe request, R2 operation, staging/production access, or persistent external change was used.

**Controls and fixes:** Group lifecycle actions check the sole Owner after acquiring the transaction advisory lock. Ownership transfer uses the same lock, including a fresh Owner check after lock acquisition. Restore uses the existing billing write boundary and rejects over-capacity restoration. Permanent purge requires explicit confirmation and verifies the Group version. Its durable tombstone stays pending until the database delete commits; replay never deletes a Group for a pending tombstone while that Group still exists. A rollback/replay regression test confirms the Group and blobs survive. Committed tombstones support restoring deleted rows after a database restore. Blob deletion follows commit. Resource, song-cover, and branding object keys are checked against the owning Group's canonical key form. A regression test confirms a cross-Group branding key stops purge without deleting the protected blob. Retention considers the latest non-revoked access grant and excludes active subscriptions; an integration test checks the PostgreSQL candidate query with an old trial and grant.

**Validation:** Release .NET suites passed 929/929 (Domain 250, Application 254, Integration 106, API 319). Lifecycle Playwright passed 3/3 through Next.js, API, and isolated PostgreSQL using the `sonivo_app` runtime role, manual billing provider, and filesystem blobs. Full Playwright passed 116/129, skipped 11, and failed two journeys once: conductor presence and lyric digitizer navigation. Each passed when rerun individually; this does not establish a green full suite. TypeScript and isolated Next production build passed. Production dependency audit found 0 vulnerabilities. Full dependency audit reports 5 moderate advisories in development/Storybook dependencies with no available fixes.

**Open security gates:** `verify-runtime-principal.sql` failed on the shared local PostgreSQL cluster because `sonivo_app` can connect to other local databases through `PUBLIC`. No cluster-wide privilege was revoked. This failure does not prove the production runtime role is safe. Verify the runtime role on a dedicated database before activation. Production purge remains disabled until a backup restore, tombstone replay, object deletion, and database privilege review pass. Financial RLS, real Stripe sandbox lifecycle, and live charging were not tested here. The Codex Security workbench scan has no finalized report; no complete automated security scan is claimed.

**Assessment:** Lifecycle implementation is locally verified with a targeted runtime-role browser path and .NET suites. Production payment and destructive retention readiness remain **conditional** on the open gates above. This follow-up does not supersede historical Stripe payment findings unless it names the exact control tested.

## Findings from 2026-11-05 snapshot (historical)

- **Critical — accepted 90-day retention remains incomplete.** Current changes project expired subscriptions to read-only and block Group-scoped mutations through central access checks and the EF write interceptor. No persisted 90-day deadline, expiry notice, Organization/Group purge worker, or backup tombstone replay exists.
- **Critical — Group lifecycle is incomplete.** `Group` only has `DeletedAt` soft deletion. Archive, Trash, restore, Owner-only permanent deletion, 30-day purge and blob cleanup are not implemented. Backup replay tombstones are absent, so a purge could be undone by restoring a backup.
- **Critical — legacy access and launch cleanup conflict.** `AddStripeBilling` still backfills an unbounded `LegacyPlanId`. The accepted five-day Owner notice, Banda-trial exception, and automatic Group/file purge are not implemented. Do not apply the migration until that workflow and its recovery gates exist.
- **High — ownership transfer now requires an active paid subscription with capacity.** The Group billing link moves atomically to the recipient's organization; the former payer's subscription remains separate and has account-scoped list/Portal routes. Focused tests pass, but live ownership/billing recovery and a full Stripe subscription journey remain unverified. Trial eligibility for transfer remains an open product decision.
- **High — PostgreSQL financial RLS is absent.** Billing tables still rely on application filtering. Keep live activation blocked until Phase 4.2 runtime-principal and negative cross-Organization tests pass.
- **High — migration not applied or rehearsed against a backup.** It demotes duplicate Owners and maps Manager to Admin. It keeps the earliest Owner by `CreatedAt`, then `Id`, writes audit rows, and does not support rollback. Rehearse on a verified restored copy before any persistent environment.
- **Medium — client contracts still use Manager.** Backend emits Admin after migration; web and native role selectors/localizers remain on the old contract. Do not roll out the database/API change before clients can read and display Admin.
- **Medium — Stripe checkout lifecycle lacks current manual browser proof.** No authenticated Checkout, successful payment, webhook reconciliation, renewal, cancellation, or expired-trial journey was submitted in this validation. The connected Stripe account is sandbox only; live flags remain false.
- **Scan status:** Codex Security deep scan did not start because its desktop worker could not obtain the required managed filesystem permission profile. No Codex Security scan report is claimed.

The Stripe sandbox catalog now uses `Sonivo Dúo`, `Sonivo Banda`, and `Sonivo Estudio`; annual and extra-Group Prices are inactive. The previous review and follow-up below are retained as dated evidence. Read them with these current blockers.

**Scope:** `bdc766e` to the uncommitted `feature/stripe-billing` worktree, 2026-11-03. High risk paths reviewed: financial HTTP entry points, Group authorization, Stripe request construction and signatures, persistent inbox, reconciliation, quota interception, migrations, runtime grants and browser redirects. No commit exists for this diff. Existing manual plan and webhook code originated in `b790afb0` and remains reachable only outside Stripe mode; the Stripe branch now rejects manual assignment.

**Assessment:** CONDITIONAL. Local compilation, unit/API/integration tests, a populated PostgreSQL backfill and one real React/API/PostgreSQL browser journey pass. Payment lifecycle is unverified against an authenticated Stripe sandbox. No live charge or production migration is authorized.

## Findings

### High: paid billing is not proven end to end yet

The connected Stripe account is `New business sandbox` in test mode. Eight MXN Prices and a restricted Portal configuration were created and verified on 2026-11-04; their non-secret IDs are configured locally. A restricted sandbox API key is now stored in local .NET User Secrets. The webhook signing secret and authenticated Stripe CLI listener remain missing. Thus Checkout, payment confirmation, upgrade, renewal, cancellation and webhook reconciliation have not been proven against Stripe. Do not enable live charges or claim BILL-07 complete. The connected plugin does not itself provide the API/webhook secrets to the running app.

### Medium: configured Price validation does not prove licensed flat-rate billing

`StripeBillingGateway.ValidatePriceAsync` previously omitted `recurring.usage_type`, `billing_scheme` and `transform_quantity`. It now requires licensed, per-unit, untransformed Prices before paid commands. A malformed-Price integration test covers the rejected cases; external Checkout proof remains pending.

### Medium: subscription state can lag a provider-side cancellation

`StripeBillingReconciliation.ReconcileAsync` fetches the known subscription, but `BillingWorker` refreshes all organizations every 15 minutes and processes webhooks asynchronously. A lost or delayed cancellation webhook can leave a locally active entitlement until the next refresh. The creation guard reads local state only. Bound the exposure with reliable webhook delivery, provider health alerts and an explicit maximum staleness policy before live activation.

### High: financial tables lack dedicated PostgreSQL row policies

`tools/scripts/db/grant-runtime-privileges.sql` grants the runtime role read/write access to all billing organizations, links, operations, trials and inbox rows. The isolated migrated database had zero `pg_policies` on 2026-11-03; Sonivo's broader RLS deployment remains a separate gated rollout. Application endpoints check active Group membership and billing titular, but a compromised runtime SQL context could read another organization's financial records. Keep live billing disabled until the existing RLS rollout supplies reviewed financial-table policies and negative cross-Group tests. Do not claim database isolation from the API tests alone.

Live writes now also require `Payments:Stripe:FinancialRlsReady=true`, defaulting to false. Set it only after the runtime-principal, policy, and negative database-test gates pass against the production schema. This configuration gate does not replace database verification.

### Medium: Stripe lifecycle needs external contract proof

`StripeBillingService` uses Checkout, invoice preview, pending subscription update, subscription schedules and restricted Portal configurations. The official SDK compiles and local signature checks pass, but no test account is connected. Stripe can reject a parameter combination or return a lifecycle state that local fixtures do not expose. Sandbox test Prices, webhook version, Portal configuration and all BILL-07 journeys are a release gate. Production flags remain false.

### Medium: provider call and local transaction are not atomic

Checkout and subscription changes call Stripe while `MutateAsync` holds a PostgreSQL transaction. If Stripe accepts a command but the database commit fails, local operation records can roll back. Stable Stripe idempotency keys reduce duplicate effects for retries; reconciliation later imports authoritative subscription state. A long outage beyond Stripe's idempotency retention still needs operator review of Stripe events and `BillingOperations` before retrying a paid change. The UI shows a generic failure and asks the owner to inspect status; it does not silently retry.

### Low: risk events without a customer require manual correlation

`charge.dispute.created` and `radar.early_fraud_warning.created` can omit a direct customer in their event object. Such signed events stay in `BillingInbox` and retry up to ten times with `ErrorCode=unmapped-customer`; they no longer disappear as processed. An operator must correlate dead-letter rows with Stripe event IDs. No automatic refund or suspension occurs.

## Controls verified

- Stripe-mode manual assignment returns 403; unrelated signed-in user receives 404 for billing read and Portal.
- Checkout without configured test credentials fails closed; forged or stale webhook signatures fail.
- Price IDs and return origins come from server configuration. Price amount, currency, tax behavior, recurrence and live/sandbox mode are checked before paid writes.
- Only environment-matched restricted `rk_*` API keys pass configuration; unrestricted `sk_*` keys fail closed. The plans UI also hides all billing writes while the provider is unavailable.
- Portal configuration must disable subscription plan changes and cancellations.
- Existing content deletion survives canceled billing; new content requires an entitlement.
- Legacy Studio access is backfilled only for an active Group with an active Owner. The migration aborts without that Owner.
- Live commands require explicit `AllowLiveCharges`, `FiscalReady`, and `FinancialRlsReady`; all default false or unset. No live keys, charges or production changes were used.

**Coverage:** 220 domain, 247 application, 314 API, 76 selected integration, one Stripe-mode E2E, Android debug assembly, Next production build and TypeScript passed. iOS and external Stripe sandbox remain untested. The broader repository RLS suite was not run against the isolated database because its production policies are not present there.

## Follow-up — 2026-11-04

The plans UI now keeps displayed prices and billing state read-only when Stripe credentials are unavailable; checkout, trials, portal, subscription changes and Group linking are hidden. The API remains authoritative and rejects writes when charging is not configured. Stripe API configuration now rejects unrestricted `sk_*` keys. Runbook clarifies that tax-inclusive Prices do not establish tax calculation or compliance.

Fresh checks: TypeScript passed; focused E2E passed (1/1); billing domain tests passed (11/11); API tests passed (1/1); focused integration tests passed (4/4 before the restricted-key test, then Stripe signature tests passed (3/3) in Release); NuGet vulnerability check found no vulnerable packages. `git diff --check` passed. Local browser showed disabled plan/period selectors, visible price, unavailable status and no payment buttons.

The Codex Security deep scan did not start because its desktop worker could not obtain the required managed filesystem permission profile. No Codex Security scan report is claimed. Financial-table RLS, real Stripe sandbox lifecycle, Mexican tax readiness, and production configuration remain release gates.

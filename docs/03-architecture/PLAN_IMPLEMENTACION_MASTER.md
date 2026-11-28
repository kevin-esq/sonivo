# Master Implementation Plan — Sonivo

**Historical draft:** Retained for provenance. Its proposals are not current project truth. Only ACCEPTED ADRs bind; see [`CONTEXT.md`](../00-context/CONTEXT.md), [`DECISIONS.md`](DECISIONS.md), and the proposed [delivery roadmap](../04-delivery/MASTER-PLAN.md).

**Date:** September 27, 2026
**Role:** Principal Architect, QA Lead, and General Orchestrator
**Approval status in the original draft:** Pending user review and approval

---

## Context and directive inventory (skills and stack indexing)

According to the infrastructure index:

- **Backend:** .NET 10.0 (`Sonivo.Api`, `Sonivo.Application`, `Sonivo.Domain`, `Sonivo.Infrastructure`) with EF Core, ASP.NET Core Identity, and PostgreSQL (`compose.yaml`).
- **Frontend:** React 19 + Vite + Tailwind CSS v4 (`sonivo-web`) with TypeScript 6, Lucide React, `qrcode.react`, and the SignalR client.
- **Authorized skills and rules:** 14 local skills (`code-review`, `codebase-design`, `diagnosing-bugs`, `domain-modeling`, `grill-with-docs`, `grilling`, `impeccable`, `implement`, `prototype`, `research`, `resolving-merge-conflicts`, `tdd`, `to-spec`, and `to-tickets`) and the binding policy in [`TOOLING-AUDIT.md`](file:///p:/repos/sonivo/docs/tooling/TOOLING-AUDIT.md).

---

## Incremental phase roadmap

```mermaid
graph TD
    Phase0[Phase 0: Reading and Master Plan] --> Phase1[Phase 1: Remediation and Hardening]
    Phase1 --> Phase2[Phase 2: Hybrid Payments Infrastructure]
    Phase2 --> Phase3[Phase 3: Frontend UI/UX Refactor]
    Phase3 --> Phase4[Phase 4: Integration Tests and Browser QA]
```

---

### Phase 1: Vulnerability remediation and backend hardening

- **Objective:** Fix frontend vulnerabilities identified by `npm audit` and implement HSTS/CSP headers and rate limiting in the .NET 10 API.
- **Subtasks:**
  1. `T-SEC-01` (DevSecOps worker): Remediate vulnerable packages, including `pdfjs-dist`, and dependencies in `web/sonivo-web/package.json` using `npm audit fix`.
  2. `T-SEC-02` (Backend worker): Configure HSTS (`Strict-Transport-Security`), CSP (`Content-Security-Policy`), `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff` security-header middleware.
  3. `T-SEC-03` (Backend worker): Configure `Microsoft.AspNetCore.RateLimiting` policies on sensitive endpoints (`/api/auth/*`, `/api/webhooks/*`).

---

### Phase 2: Hybrid payments infrastructure (Stripe + Mercado Pago)

- **Objective:** Decouple payment processing through the Gateway/Adapter pattern in `Sonivo.Application` and implement secure controllers with HMAC and PostgreSQL idempotency.
- **Subtasks:**
  1. `T-PAY-01` (Backend worker): Create EF Core entities `Subscription`, `Plan`, `PaymentCustomer`, and `WebhookEventLog` with their PostgreSQL migrations.
  2. `T-PAY-02` (Backend worker): Define the `IPaymentGateway` interface and the `StripePaymentGateway` and `MercadoPagoPaymentGateway` adapter classes.
  3. `T-PAY-03` (Backend worker): Implement `WebhooksController` with HMAC-SHA-256 cryptographic verification (`Stripe-Signature` / `X-Signature`), timestamp validation against replay attacks (300-second tolerance), and database idempotency.

> **REVERTED per ADR-0042 (2026-09-28):** Phase 2 billing scaffold removed — no ADR ever authorized it; Q10 billing is Deferred.

---

### Phase 3: Frontend UI/UX refactor (React 19 + Tailwind v4)

- **Objective:** Redesign navigation with a persistent collapsible sidebar, decouple the global audio player, and modularize the `/settings` route.
- **Subtasks:**
  1. `T-UI-01` (Frontend worker): Implement a collapsible `GroupSidebar.tsx` (64 px / 256 px) with state persisted in `localStorage` and `sticky` / `fixed` positioning without nested scrollbars.
  2. `T-UI-02` (Frontend worker): Create `AudioPlayerContext.tsx` and `PersistentGlobalPlayer.tsx` to allow rehearsal playback to continue while navigating between routes.
  3. `T-UI-03` (Frontend worker): Modularize `/settings` into clean subpages (`/settings/profile`, `/settings/security`, `/settings/billing`, `/settings/team`) with `SettingsLayout.tsx` and interactive tabs.

---

### Phase 4: Integration tests, browser QA, and closure

- **Objective:** Ensure all automated tests pass and perform visual and interactive verification in a real browser.
- **Subtasks:**
  1. `T-QA-01` (Backend QA worker): Run the full `dotnet test` suite (443+ unit and integration tests passing).
  2. `T-QA-02` (Frontend QA worker): Run `npm run build` (zero TSX/Vite errors) and audit WCAG 2.1 AA accessibility (`aria-label`, `aria-expanded`).
  3. `T-QA-03` (Browser QA worker): Start local servers (`npm run dev` and the API) and audit the UI and interactions in a real browser, capturing the sidebar, audio player, and settings tabs.
  4. `T-GIT-01` (Git/orchestration worker): Create thematic GitHub pull requests with `gh pr create` / `gh pr merge`, keeping history atomic and clean.

---

## Approval and orchestration protocol

For each subtask, the orchestrator follows this sequence:

```text
PLAN (Phase 0) ➔ APPROVAL ➔ DELEGATE TO WORKER ➔ AUDIT CODE AND TESTS ➔ BROWSER VERIFICATION ➔ GIT CHECKPOINT / PR
```

The original draft asked the user to approve the plan before starting Phase 1. This request is historical; it is not a current authorization or instruction.

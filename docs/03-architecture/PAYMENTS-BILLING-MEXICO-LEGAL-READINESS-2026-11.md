# Initial legal review: Sonivo payments in Mexico

**Date:** 2026-11-06
**Status:** Preliminary technical review; not a legal or tax opinion.
**Current market:** Mexico. The United States and Brazil are future expansions and are outside this review.

**Declared account holder:** An individual. RFC and address remain unconfirmed; these are launch blockers, not blockers to local technical work.
**Expected customers:** Individual consumers and music organizations contracting on behalf of their members. The contractual buyer may be an individual or a legal entity. The LFPC includes some legal entities as consumers; applicability depends on use and legal requirements, so counsel must review this mixed model.
**Complaints:** The account holder asked that complaints be handled within Sonivo. Existing Help contains guides and FAQs; no complaint intake or tracking was found. An in-product channel may be an additional method, but the LFPC requires the physical address, telephone numbers, and complaint/clarification channels to be disclosed before contracting. “Solo dentro de la plataforma” (“only within the platform”) does not by itself satisfy that disclosure. The digital channel must also remain accessible if the account cannot sign in.

## Conclusion

**Sonivo must not enable live charges yet.** The flow already requests and records express consent for recurring charges, but does not show the exact charge date or prove that a renewal notice is sent at least five calendar days beforehand. Tax, privacy, and retention decisions and evidence are also missing. The live indicators (`AllowLiveCharges`, `FiscalReady`, and `FinancialRlsReady`) must remain disabled.

The application can offer renewal cancellation from Membership. The Owner confirms the action, and the server schedules cancellation of the renewal immediately while preserving service through the paid period. Before live charges, Mexican counsel must confirm whether access through the end of the paid period meets the legal requirement to cancel “de manera inmediata” (“immediately”).

## Code evidence

| Requirement or control | Evidence observed | Status |
| --- | --- | --- |
| Clear price and billing period | `BillingPanel` shows the monthly price, and localized text states that the charge recurs monthly. | Partial: an exact charge date is not shown. |
| Express consent | The user must check the box; the API rejects `recurringConsent=false`; the service validates it again. | Implemented. |
| Consent evidence | `BillingAudit` records the actor, date, and `recurring-consent-v1` action with plan, interval, amount in cents, and currency. | Implemented; preserve the version and meaning of the associated text. |
| Advance renewal notice | No billing-notice process or `invoice.upcoming` handling was found; the worker does not create or send renewal notices. | Pending; blocks live charges. |
| In-product cancellation | Membership offers renewal cancellation; the API sends `cancel_at_period_end=true` and preserves access until expiry. | Implemented; legal interpretation and final copy require review. |
| Tax information | The runbook keeps `FiscalReady=false`; the administration system only receives accounting records, and no integrated CFDI issuance exists. | Pending; confirm taxpayer obligations and the CFDI workflow. |
| Privacy | A search of product routes and pages found no comprehensive privacy notice or ARCO mechanism linked from checkout. | Pending; requires the controller's identity and address and actual processing details. |
| Retention and purge | The 90-day space retention/purge and 30-day Group trash are not implemented; neither are file purge nor protection against resurrection from backups. | Pending; separate financial records subject to retention obligations. |
| Financial isolation in PostgreSQL | Financial RLS policies and their negative tests are not ready. | Pending; blocks live charges. |

Code sources: `apps/web/src/plans/BillingPanel.tsx`, `apps/web/src/i18n/locales/es.ts`, `apps/api/src/Sonivo.Api/Billing/BillingEndpoints.cs`, `apps/api/src/Sonivo.Infrastructure/Payments/StripeBillingService.cs`, `apps/api/src/Sonivo.Infrastructure/Payments/BillingWorker.cs`, `docs/03-architecture/STRIPE-BILLING-RUNBOOK.md`, and `docs/03-architecture/STRIPE-BILLING-SECURITY-REVIEW.md`.

## Mexican obligations reviewed

### Renewal and cancellation

The version of the **Federal Consumer Protection Law (LFPC)** published by the Chamber of Deputies reflects amendments through 2025-12-12. Article 76 Bis, section VIII, requires clear, prominent, accessible information about the period, amount, and date of recurring charges, and express, informed consent. For automatic renewal, it requires notice at least five calendar days in advance and cancellation without penalty. Section IX requires a mechanism to cancel “de manera inmediata” (“immediately”).

Application to Sonivo: the text and checkbox partially cover disclosure and consent. The charge date and evidence of advance notice are missing. Cancellation from Membership stops renewal without human assistance, but service remains available until the end of the period. A lawyer must confirm whether that arrangement meets the consumer-law requirement and review terms, refunds, and renewals.

Official source: [LFPC, Chamber of Deputies](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf), Article 76 Bis, sections VIII–IX.

Article 76 Bis, section III, also requires the physical address, telephone numbers, and other complaint or clarification channels to be disclosed before contracting. Article 2 includes individuals and legal entities that buy as end users; for certain business uses, it limits consumer status to accredited microenterprises/microindustries. Therefore, allowing a company to pay does not by itself resolve which regime applies: use and the contractual buyer must be reviewed. Sonivo's form must identify whether the payer is an individual or legal entity and collect tax details when applicable.

### Personal data

The **Federal Law on Protection of Personal Data Held by Private Parties (LFPDPPP)**, whose latest amendment is listed as 2025-11-14, requires a privacy notice with the controller's identity and address, data processed, purposes, options to limit use/disclosure, an ARCO mechanism, and means to report changes (Articles 14–16). It requires administrative, technical, and physical safeguards proportionate to risk (Article 18) and immediate notice to data subjects of breaches that significantly affect their rights (Article 19). It also provides for deletion when data are no longer necessary, after any applicable blocking period (Article 10).

The approved 90-day purge policy can coexist with selective retention where a current obligation exists, but implementation must separate product data, personal data, and tax receipts/records. Data must not be retained indefinitely for convenience, nor must required tax records be deleted with Groups.

Official source: [LFPDPPP, Chamber of Deputies](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf), Articles 10, 14–19, and 24.

### CFDI and tax retention

Article 29 of the **Federal Tax Code (CFF)** requires CFDI when applicable tax provisions require receipts; Article 30 governs retention of accounting and tax documents, generally for five years subject to statutory calculations and exceptions. This repository cannot establish which entity is the taxpayer, which tax regime applies, or the specific tax treatment of subscriptions.

A payment-provider receipt and Sonivo's own history row do not prove that a CFDI was issued. The current contract does not issue CFDI from Sonivo. Before enabling `FiscalReady`, an accountant/tax adviser must define who invoices, taxes, currency, customer data to collect, CFDI cancellation/replacement, and retention.

Official sources: [CFF, Chamber of Deputies](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf), Articles 29 and 30; [SAT: Generate invoices for your business](https://wwwmat.sat.gob.mx/tramites/84057/genera-facturas-para-tu-empresa).

## Before live charges

1. Ask Mexican counsel to confirm the contract for individuals and legal entities and how immediate cancellation applies when already-paid access continues through the end of the period.
2. Show the amount, billing period, first-charge date, and renewal date at checkout; preserve evidence of the full consent text version and its acceptance.
3. Implement a durable, localized transactional notice scheduled at least five calendar days in advance. Record the recipient, period, amount/date, transport acceptance, and failures; define retries and monitoring. SMTP acceptance alone does not prove that a message was read or finally delivered.
4. Confirm the individual controller's legal name, RFC, and address. Publish privacy notice and terms with those details, actual purposes, ARCO, providers, transfers, and retention.
5. Implement an in-product complaint channel with a reference number, status, history, and an alternate access path when the user cannot sign in. Also publish the contact details required by the LFPC before contracting. Define an owner and response time; do not present the existing Help section as a complaint channel.
6. Obtain accounting/tax validation for CFDI, VAT, and retention. Keep receipts separate from content purge.
7. Complete financial RLS, idempotent lifecycle/purge, file deletion, and tombstone testing after backup restoration.
8. Test an authenticated Stripe sandbox cycle for purchase, renewal, notice, cancellation, duplicate/out-of-order webhook, and payment recovery; then obtain separate legal/tax review and authorization for live charges.

## Decisions required from the responsible owner

- The individual controller's address and RFC; the account holder confirmed their operating model and provided their name, but the documents were not verified.
- Tax information to request when the paying customer is an individual or legal entity; counsel must define when the LFPC treats a legal entity as a consumer.
- Physical address and telephone numbers to publish with Sonivo's complaint channel; “solo dentro de la plataforma” (“only within the platform”) does not by itself provide the disclosure required by the LFPC.
- Owner and response times for Sonivo's in-product complaint channel, including access when an account is blocked or closed.
- Contract language and policy for charge dates, cancellation, and end of access.
- Actual CFDI process, VAT treatment, and tax owner.
- Retention periods by category and who authorizes ARCO requests.

The United States and Brazil were not reviewed; they are future markets and require a separate review before sales there. This note does not certify regulatory compliance.

# CONTEXT.md — Sonivo

Durable high-level project context.

**API contract versioning authorized 2026-11-28:** ADR-0120 sets public REST routes to `/api/v1`, keeps legacy `/api/...` aliases until three months after the first public v1 release, and limits built-in OpenAPI JSON to Development and Staging. Health, SignalR, signed administration, Stripe webhook, Google OAuth callbacks, and OpenID Connect protocol paths remain unchanged.

**Referral and accounting decisions confirmed 2026-11-05; signup-link capture added 2026-11-12; administration boundary clarified 2026-11-14:** ADR-0115/0118 make the referrer's reward 30 days after the referee's first positive paid invoice, move the referrer's next renewal, cap accumulated unconsumed referral time at 12 months, and process pending rewards FIFO without expiry. Refund/dispute handling remains manual review. A signed internal administration API can read account/payment/referral state and manage audited Billing Organization grants and suspension; it cannot alter provider billing or Group permissions. Accounting records stay local in an unsent outbox. Signup links carry a referral code through registration/login and prefill Membership; API submission remains explicit and authoritative. Key provisioning, unused-reward resolution after review, and receiver schema remain open. Spec: [Referrals and accounting administration](../04-delivery/specs/PHASE-REFERRALS-ADMIN-SPEC.md). The administration API, live referral rewards, and accounting delivery stay disabled until rollout gates pass.

**Administration boundary clarified 2026-11-14:** ADR-0118 allows a signed, scope-limited system-of-administration API for account/payment/referral queries, temporary grants, and administrative suspension. It cannot mutate subscriptions, collect/refund payments, change Group roles/ownership, or delete data. Stripe remains payment authority; Sonivo remains access authority. The API stays disabled until sandbox credentials and Phase 4.2 database-isolation gates pass. ADR-0119 authorizes four pinned billing review skills; payment-provider MCP stays disabled pending sandbox OAuth.

**Stripe billing authorized 2026-11-03; final plan, Owner and retention decisions confirmed 2026-11-05; Group-creation entitlement confirmed 2026-11-12:** ADR-0111/0112 define Stripe Billing Organizations; ADR-0113/0114 define localized Dúo/Banda/Estudio terms, one Owner, subscription-qualified transfer, the 14-day Banda trial, and separate five-day launch cleanup, 30-day Trash and 90-day expiry retention. ADR-0117 requires an eligible subscription, trial, or internal grant before Group creation; users without one may join existing Groups. The Banda trial can start before the first Group. Group remains the only authorization tenant. Limits remain hypotheses. Live charging and destructive purge remain disabled pending operational safety gates. Spec: [Stripe billing](../04-delivery/specs/PHASE-STRIPE-BILLING-SPEC.md). Implementation status belongs in `.scratch/NOW.md`. <!-- english-doc-check: ignore-line -->

**Rich lyrics authorized 2026-10-21; title-first lookup amended 2026-11-01:** ADR-0100/0101 add Sonivo-owned lyric handling with native TTML interchange, TTML/Enhanced LRC/provider-payload import, real word timing, line ends and overlapping vocal lines, reviewed Owner-triggered LRCLIB lookup, and native/classic/ChordPro/print exports. ADR-0107 allows LRCLIB search by title with optional artist/album refinements and selectable synced recordings. Existing Arrangement persistence and Practice firewalls remain; no automated alignment or scoring. Scope: [`PHASE-LYRICS-INTEROPERABILITY-SPEC.md`](../04-delivery/specs/PHASE-LYRICS-INTEROPERABILITY-SPEC.md).

**Agent tooling authorized 2026-10-28:** ADR-0103 adds project-local `caveman`, `ponytail`, `ponytail-review`, and `headroom-context` skills. RTK OSS and the Headroom MCP are optional owner-level aids; neither is a Sonivo runtime or contributor dependency. Inventory and provenance: [`../tooling/SKILLS-INVENTORY.md`](../tooling/SKILLS-INVENTORY.md).

**Harmony progression editor authorized 2026-11-02:** ADR-0108 adds a full-screen, Sonivo-owned chord progression editor to Arrangement editing. Versioned harmony state remains separate from ChordPro and uses Arrangement Group authorization/version concurrency. It includes local audio preview; it does not create MIDI or connect to Audiotool.
**Group default version authorized 2026-11-02:** ADR-0109 supersedes ADR-0025's no-preferred-Arrangement clause. `Song.DefaultArrangementId` selects a shared, live Arrangement for automatic selection; owners change it with Song concurrency. Existing Setlist/Event selections stay explicit.
**Song metadata and tags authorized 2026-11-02:** ADR-0110 adds optional Song album, release year, uploaded cover image, and Owner-managed Group tag definitions. Existing Song tags are backfilled into the Group catalog; Song editors select only configured tags. Arrangement-specific musical details remain unchanged.
**Last updated:** 2026-11-28 (ADR-0120: API v1 route policy)
**Song library presentation:** ADR-0106 (2026-10-27) amends ADR-0055 W-B to use the owner-selected responsive list-first library. Existing song search, favorite, filter, sort, pagination, domain and authorization contracts remain unchanged.
**Native mobile:** ADR-0093 authorizes native Kotlin/Compose and Swift/SwiftUI clients in `apps/android` and `apps/ios`, using Media3 and AVPlayer. ADR-0094 authorizes OIDC Authorization Code + PKCE, OpenIddict, and bearer validation; client/server implementation and deployment configuration are tracked in [`../03-architecture/PHASE-MOBILE-NATIVE-SPEC.md`](../04-delivery/specs/PHASE-MOBILE-NATIVE-SPEC.md).
**Development tooling:** ADR-0099 adds project-local Android device-control and GitKraken MCP servers in root `opencode.json`. Android writes are enabled for app testing while arbitrary ADB shell is disabled; GitKraken starts read-only. GitKraken account authentication remains local to the developer.
**Native mobile parity:** ADR-0098 (accepted 2026-10-20) expands the native clients from the member rehearsal journey to every authenticated web-app destination and existing action, including account and Group Owner workflows. Server-side authorization and product/domain boundaries remain unchanged; delivery tickets MOB-08–12 are in the mobile phase specification.
**Delivery:** Phases 0–3.9 are closed. Product completion Phases 4.0 (insights, reports, audit, Help, onboarding) and 4.1 (hierarchical repertoire access) are complete on `develop` (PR #282; Phase 4 critical E2E follow-up #283). Phase 4.2's current Render RLS rollout is complete on `develop` (PR #378): the deployed startup verifier passed, emitted its success event, and `/api/health/ready` returned 200. Future schema releases remain operator-run through the manual migration procedure; CI does not enforce that ordering. This is a documented operational limitation, not an unverified current RLS deployment. Render's active Neon `staging` database has RLS enabled on the 22 reviewed tables. ADR-0031–0032 and 0034–0038 are shipped (incl. S1 verification + S2 TOTP + S3 passkeys, PRs #96–#98); ADR-0033 is superseded (cloud LLM closed), and karaoke scoring is OUT. ADR-0039/0041 govern local Obsidian knowledge and the sole project-local skills tree. Billing scaffold (ADR-0042) was superseded by ADR-0073; the provider and CFDI remain open under ADR-0075. **UI/UX redesign (ADR-0043) ACCEPTED and SHIPPED 2026-09-30** as waves W0–W5 (PRs #115–#120): Grupo/Cuenta IA split, light/dark themes, es-default es/en frontend i18n, immersive Listas/Practice/Scheduling surfaces. Gate B **CLOSED**.
**Dashboard/shell delivery:** ADR-0053 and its addendum delivered the persistent left sidebar, group search, read-only calendar, and profile updates. **ADR-0092** keeps `/` as public marketing and places product pages under `/app/...` and identity pages under `/auth/...`; root-level legacy URLs redirect to their canonical namespaces. The dashboard is `/app/home` and Groups is `/app/groups`. Spec: [`../03-architecture/PHASE-HOME-DASHBOARD-SPEC.md`](../04-delivery/specs/PHASE-HOME-DASHBOARD-SPEC.md). The active implementation ticket and checkpoint are tracked in [`.scratch/NOW.md`](../../.scratch/NOW.md).

**Plans & personalization phase authorized 2026-10-05:** **ADR-0071** (entitlements catalog + plan-gated personalization levels), **ADR-0072** (Organization multi-group container), **ADR-0073** (Payments IN, supersedes ADR-0042). Spec: [`../03-architecture/PHASE-PLANS-SPEC.md`](../04-delivery/specs/PHASE-PLANS-SPEC.md) (placeholder v0.1). Groups UX refresh (responsive + branding/typography/UX, ADR-0070) merged via PR #210.
**Product completion work authorized 2026-10-17:** **ADR-0083** separates plan usage, product metrics/reports, group audit, and account security history; it keeps security controls outside plan gating and does not add client behavior tracking. **ADR-0084** requires optional, resumable onboarding and persistent localized Help. Ticketed delivery scope: [`../03-architecture/PHASE-4.0-INSIGHTS-HELP-SPEC.md`](../04-delivery/specs/PHASE-4.0-INSIGHTS-HELP-SPEC.md). Plan prices, trial values, limits, and retention remain provisional/open.
**Group settings refresh authorized 2026-10-19:** **ADR-0091** authorizes regrouping existing settings, carrying unsaved group name and full brand drafts across routes within one Group, persistent save/discard actions, staged image uploads, curated cover illustrations, and clearer intensity/color controls. See [`../03-architecture/PHASE-GROUP-SETTINGS-REFRESH-SPEC.md`](../04-delivery/specs/PHASE-GROUP-SETTINGS-REFRESH-SPEC.md). Existing authorization, plan gating, and server contrast validation remain binding.
**Granular repertoire access authorized 2026-10-17:** **ADR-0085** amends only ADR-0082's song-only item-override scope to cover the hierarchy Song → Arrangement → Arrangement Resource. A child grant cannot bypass a denied parent; item allows remain read-only. Ticketed scope: [`../03-architecture/PHASE-4.1-RESOURCE-ACCESS-SPEC.md`](../04-delivery/specs/PHASE-4.1-RESOURCE-ACCESS-SPEC.md). Phase 4.1 did not introduce RLS; ADR-0086 separately authorizes it for the next security phase.
**Tenant defense in depth authorized 2026-10-17:** **ADR-0086** supersedes the prior PostgreSQL RLS prohibition and adopts RLS as a second fail-closed row-isolation layer. Application membership checks, RBAC, item grants, and explicit Group-scoped queries remain mandatory. Render production uses Neon branch `staging`; its 22 reviewed tables have forced RLS. The deployed startup verifier confirmed the constrained runtime principal and forced-policy coverage. Migration `20261120200916_AllowCurrentSlugPublicBranding` from PR #374 is applied. Phase 4.2's current rollout is complete; future production migrations use the documented operator-run procedure. See [`../03-architecture/PHASE-4.2-POSTGRESQL-RLS-SPEC.md`](../04-delivery/specs/PHASE-4.2-POSTGRESQL-RLS-SPEC.md) and [`../03-architecture/DEPLOYMENT.md`](../03-architecture/DEPLOYMENT.md). Research: [`../03-architecture/POSTGRESQL-RLS-RESEARCH.md`](../03-architecture/POSTGRESQL-RLS-RESEARCH.md).
**Realtime revocation authorized 2026-10-17:** **ADR-0087** requires committed membership removal to evict existing SignalR connections from Group and PracticeRoom channels; every join still checks membership server-side, including a post-registration recheck. The process-local registry matches the current single-instance SignalR decision and reconnects reauthorize.
**Same-Group Setlist persistence authorized 2026-10-17:** **ADR-0088** adds a composite `(GroupId, SetlistId) → Setlists(GroupId, Id)` FK while preserving cascade semantics. This prevents a malformed child link from letting a Group-scoped parent deletion cascade into another Group's rows, where RLS cannot filter referential actions. Migration preflight must reject existing mismatches without mutation. RLS policies remain gated by Phase 4.2.
**Web surfaces and route ownership authorized 2026-10-18:** **ADR-0089** adopts a canonical frontend route catalog and a staged separation of public marketing (`sonivo.lat`), identity (`auth.sonivo.lat`), and product (`app.sonivo.lat`) deployments. Marketing is the only indexable surface; identity, product, and Group hosts are noindex. Existing host-only cookies, one-time handoff, exact-origin policies, and server-side Group authorization remain mandatory. Staging must leave the static export bridge before host-aware routing is enabled. Migration tickets and release gates: [`../03-architecture/PHASE-WEB-BOUNDARIES-SPEC.md`](../04-delivery/specs/PHASE-WEB-BOUNDARIES-SPEC.md). The current apex identity entry remains active until the new identity host passes the cutover gates.
**User-visible placeholders authorized 2026-10-19:** **ADR-0090** activates only the existing account notification inbox from App-shell navigation and keeps it separate from Group notifications. The broader completion scope and ticket dependencies are recorded in [`../03-architecture/PHASE-USER-SURFACE-COMPLETION-SPEC.md`](../04-delivery/specs/PHASE-USER-SURFACE-COMPLETION-SPEC.md); email categories, live payment providers, and external service choices remain gated by their accepted boundaries.
**Media uploads authorized 2026-10-19:** **ADR-0097** sets Group-plan audio upload caps (Starter 25 MiB, Pro 100 MiB, Studio 250 MiB), keeps other Resource files at 5 MiB, optimizes oversized web image uploads to the existing 2 MiB branding / 5 MiB Resource caps, and streams R2 downloads through the authorized API. Aggregate storage quotas remain unenforced until Organization-scoped Studio accounting is implemented. See [`../03-architecture/PHASE-MEDIA-UPLOADS-SPEC.md`](../04-delivery/specs/PHASE-MEDIA-UPLOADS-SPEC.md).
**White label (as-built):** the white-label program (ADR-0045…0052) is **ACCEPTED** and merged — `Group` slug + `/app/g/{slug}` path tenancy (with `/g/{slug}` retained as a legacy redirect), Owner-managed accounts, `.lrc`, extended roles, and per-group branding. **ADR-0054** (2026-10-02) is the White Label v2 amendment: widens `GroupBranding` with a secondary colour and a banner image, defines the scoped `--brand-*` token contract, computes AA `on-*` colours, sets `ThemeDefault` precedence and wires the organizer editor; `Features:GroupBranding` defaults **ON**. The group workspace keeps its current IA (no Tareas/Roles/Recursos/Archivos sections). See [`../03-architecture/PHASE-WHITELABEL-SPEC.md`](../04-delivery/specs/PHASE-WHITELABEL-SPEC.md). <!-- english-doc-check: ignore-line -->
**Group workspace redesign (ADR-0055) CLOSED 2026-10-03** — all waves W-A…W-H shipped (PRs #186–#192): grouped sidebar + immersive home, Canciones (tags/favourites), group calendar, Recursos library, presence + Miembros, song-detail tabs, and Tareas. Spec: [`PHASE-WORKSPACE-REDESIGN-SPEC.md`](../04-delivery/specs/PHASE-WORKSPACE-REDESIGN-SPEC.md).
**Repo:** Modular monolith + Group + repertoire API + library UI + docs

---

## How to read this file

| Label             | Meaning                                      |
| ----------------- | -------------------------------------------- |
| **FACT**          | Confirmed product or engineering decision    |
| **ASSUMPTION**    | Believed but not validated                   |
| **OPEN QUESTION** | Requires an explicit decision                |
| **PROHIBITION**   | Explicitly out of scope or forbidden         |
| **FUTURE**        | Possible later; must not drive current build |

Glossary: [`GLOSSARY.md`](GLOSSARY.md) · ADRs: [`../03-architecture/DECISIONS.md`](../03-architecture/DECISIONS.md) · Model: [`../02-domain/DOMAIN-MODEL.md`](../02-domain/DOMAIN-MODEL.md)

Knowledge navigation: [`INDEX.md`](INDEX.md) · Current task/checkpoint: [`../../.scratch/NOW.md`](../../.scratch/NOW.md)

---

## One-liner

**FACT:** Sonivo is a SaaS organizational layer for musical groups and musical projects: music, people, rehearsals, performances, and project coordination in one place — without replacing DAWs or distributors.

**Core job:** Keep a musical group’s shared repertoire, people, and upcoming performances organized so everyone works from the same current materials.

**Recurring loop (FACT — ADR-0015–0018):** **Prepare the next musical event.**

---

## FACTS

### Product

1. Product name is **Sonivo**.
2. Multi-segment positioning; worship supported, not defining (ADR-0001).
3. Value proposition: **Your music. Your people. Your projects. One organized place.**
4. Primary persona: Group Organizer; secondary: Member; Guest not required (ADR-0006).
5. Member read/use UX must be first-class (ADR-0006).
6. Organizer → Owner; Member persona → Member role (ADR-0012).
7. MVP value = library-anchored coordination, not song CRUD (ADR-0015–0017).

### Domain / tenancy (0005–0014 + Phase 1 package)

1. **Group** is the sole authorization tenant; a User can belong to multiple Groups. **Organization** is an accepted billing/UX container, not an authorization tenant (ADR-0005/0072/0079).
2. Owner is the fixed security principal; built-in membership roles and custom permission profiles are enforced server-side (ADR-0051/0082).
3. Multi-owner lifecycle; soft-delete Group (ADR-0013).
4. Song = identity; Arrangement = playable aggregate; Resources on Arrangement (ADR-0007, 0008, 0014).
5. Song may have zero Arrangements (ADR-0017). Song create does **not** require an Arrangement (**ADR-0025 ACCEPTED**).
6. Resource purpose: `chart`\|`lyrics`\|`audio`\|`click`\|`reference`\|`practice`\|`other`; required Label; optional free-text Part (ADR-0017 revised by **ADR-0024 ACCEPTED**).  
   13a. Song Title duplicates ALLOWED; Attribution free text; OriginKind `original`\|`cover`\|`other`; Arrangement Label required; shared `Song.DefaultArrangementId` (**ADR-0109**); Key free text; BPM optional int 1–400; lyrics/chords/structure/notes plain text; Song soft-delete cascades live Arr soft-delete with Song `expectedVersion` / one tx / 409 on conflict (**ADR-0025 ACCEPTED**).
   13b. Song Genre is optional nullable free text, max 100 characters, distinct from Tags and RightsNotes (**ADR-0104 ACCEPTED**). Album and release year are optional Song metadata; optional cover art is a bounded blob. Tags are selected from the Group Owner's configured catalog, with existing values backfilled (**ADR-0110**).
7. Setlist = reusable template; apply = copy to EventSetlistItems; `sourceSetlistId` provenance only (ADR-0016, 0017).
8. Duplicate Arrangement appearances ALLOWED (ADR-0016).
9. Event types: `rehearsal`\|`performance`\|`other`; cancel + soft-hide (ADR-0016).
10. EventSetlistItem: ArrangementId + copied display labels + order + overrides; tombstones not content snapshots (ADR-0018).
11. Historical contract: plan/RSVP/labels MUST stable; Arrangement body & Resources NOT GUARANTEED (ADR-0016–0018).
12. Deletes: soft Group/Song/Arrangement; hard Resource & Setlist template; Event cancel+soft-hide (ADR-0016–0017).

### Engineering

1. Stack/auth/session per ADR-0009–0011; modular monolith; no microservices/CQRS/ES.
2. Tooling policy ADR-0002 and project-local knowledge workflows/adapters ADR-0039/0040 ACCEPTED; Phase 0 CLOSED.
3. Application foundation (Phase 2.3) + Group slice + Phase 3.2 approved repertoire slice + Phase 3.3 thin S2 (Setlist → Event apply + UI + E2E) + Phase 3.4 thin invites (link token; PR [#8](https://github.com/kevin-esq/sonivo/pull/8), merge `8db0714`) + Phase 3.5 thin RSVP (T-3.5.01–03; PR [#10](https://github.com/kevin-esq/sonivo/pull/10), merge `cbc8824`) + Phase 3.6 Event PATCH/cancel (T-3.6.01–03) + Phase 3.7 People (T-3.7.01–03, PR [#15](https://github.com/kevin-esq/sonivo/pull/15), merge `0e0de72`) + Phase 3.8 invite hygiene (T-3.8.01–03) + Phase 3.9 optional invite email (T-3.9.01–04; link still canonical; Gmail API HTTPS best-effort) exist. File Resource (T-3.2.06) **COMPLETED** (PR [#35](https://github.com/kevin-esq/sonivo/pull/35)). Event/RSVP notification mail remains **DEFERRED**.
4. Phase 2 technical docs under `docs/03-architecture/` (ARCHITECTURE, TECHNICAL-SPEC, API, SECURITY, TESTING, PERSISTENCE).
5. ADR-0019–0021 **ACCEPTED** — Phase 2.1.
6. ADR-0022 was **SUPERSEDED** only for its composite-FK set and principal alternate keys by ADR-0088; ADR-0023 remains **ACCEPTED**. Phase 2.2 integer `Version` concurrency remains accepted.
7. Phase 2.3 foundation: `Sonivo.slnx`, Domain/Application/Infrastructure/Api, React web shell, initial EF migration `InitialFoundation`.
8. Phase 3.0–3.0.2.1 CLOSED (Group slice; Compose Postgres; CI/Playwright; public repo audit).
9. Phase 3.0.3 **CLOSED** — ADR-0024 **ACCEPTED** (practice Resources / Part metadata).
10. Phase 3.1 **CLOSED** — ADR-0025 **ACCEPTED**.
11. Phase 3.2 approved scope **COMPLETED** (T-3.2.01–05, 07, 08): Song / Arrangement / **Link** Resource with **nested** Resource routes; migration `AlignRepertoireToAdr0024And0025`; React Library Shell (Owner mutate / Member read UX, expectedVersion conflict UX); sparse Playwright TC-LIB-01/02/03 (Member browser E2E and 409 E2E deferred). File Resource / blob / `IBlobStore` / upload / content (**T-3.2.06**) **COMPLETED** (PR #35). Phase 3.3 thin S2 **COMPLETED** on `develop` (T-3.3.01–05, PR #6 / `80f5f63`): Setlist → Event apply → React UI → Playwright (TC-EVT-01/02). Phase 3.4 thin invites **COMPLETED** on `develop` (T-3.4.01–03, PR #8 / `8db0714`): link token, no email. Phase 3.5 thin RSVP **COMPLETED** on `develop` (T-3.5.01–03, PR [#10](https://github.com/kevin-esq/sonivo/pull/10) / `cbc8824`) per [`PHASE-3.5-RSVP-SPEC.md`](../04-delivery/specs/PHASE-3.5-RSVP-SPEC.md): Event `yes`/`no`/`maybe` upsert + Attendance UI + TC-RSVP-01. Phase 3.6 thin Event PATCH/cancel **COMPLETED** (T-3.6.01–03) per [`PHASE-3.6-EVENT-SPEC.md`](../04-delivery/specs/PHASE-3.6-EVENT-SPEC.md): Owner title/type/startsAt PATCH + cancel/soft-hide + TC-EVT-03. Phase 3.7 thin People **COMPLETED** (T-3.7.01–03) per [`PHASE-3.7-PEOPLE-SPEC.md`](../04-delivery/specs/PHASE-3.7-PEOPLE-SPEC.md): members list/remove/role/leave + People UI + Group rename/soft-delete + TC-PPL-01. Phase 3.8 thin invite hygiene **COMPLETED** (T-3.8.01–03) per [`PHASE-3.8-INVITE-HYGIENE-SPEC.md`](../04-delivery/specs/PHASE-3.8-INVITE-HYGIENE-SPEC.md): outstanding invite list/revoke + TC-INV-02. Phase 3.9 optional invite email **COMPLETED** (T-3.9.01–04) per [`PHASE-3.9-SMTP-SPEC.md`](../04-delivery/specs/PHASE-3.9-SMTP-SPEC.md): Gmail API HTTPS (`users.messages.send`) outbound of the join URL; config `Gmail:ClientId` / `ClientSecret` / `RefreshToken` / `From` + `PublicOrigin`; `emailed` best-effort; TC-INV-03. Event/RSVP mail remains **DEFERRED**. No merge to `main`.

---

## ASSUMPTIONS

1. Responsive web; organizer desktop-first; member mobile-usable.
2. Spanish-first UI with full English translation (es default, explicit switch; ADR-0043 ACCEPTED).
3. Song create does not require an Arrangement (ADR-0025); optional convenience “Song + initial Arrangement” use-case only.
4. Progressive UI may hide Arrangement chrome when only one Arrangement exists (**count-based**, independent of the Group default — ADR-0025/0109).
5. Soft-delete + later blob GC acceptable.
6. Soft-deleting a Song soft-deletes its **live** Arrangements in the same Application transaction (ADR-0025); SetlistItems remain; Event history uses copied labels.

---

## OPEN QUESTIONS

| ID      | Question                                                                                                                                                                                                                         |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Q8**  | Chart format — **CLOSED** by **ADR-0028** (hybrid ChordPro in Arrangement + file `chart` Resource)                                                                                                                               |
| **Q9**  | Realtime — conductor thin **ANSWERED** by **ADR-0036** (self-hosted SignalR Event room + Owner `BroadcastPosition`, PR #90); full multi-device sync (audio/clock/chat) stays FUTURE                                              |
| **Q10** | Billing                                                                                                                                                                                                                          |
| **Q11** | Native mobile / PWA                                                                                                                                                                                                              |
| —       | Hosting · account-deletion product                                                                                                                                                                                               |
| —       | Invite mechanics: thin 3.4 freeze **Q-I1–I8** (link canonical); thin 3.9 optional Gmail API HTTPS outbound ([`PHASE-3.9-SMTP-SPEC.md`](../04-delivery/specs/PHASE-3.9-SMTP-SPEC.md) Q-M2/Q-M3); Event/RSVP mail remains **FUTURE** |
| —       | Blob vendor — **DECIDED**: Cloudflare R2 alternate backend (ADR-0035, live in prod) · session TTLs · media upload caps now follow ADR-0097 (audio 25/100/250 MiB by plan; other Resources 5 MiB)                                              |

---

## PROHIBITIONS

1. Church-only / DAW / streaming / social / distributor / church-CMS.
2. Implement/scaffold/install without explicit approval.
3. Recording/Performance aggregates in MVP; Organizations do not replace Group tenancy.
4. Organizer/Guest roles; generic ACL engine; ambient tenant filters; web JWT storage; Supabase Auth. PostgreSQL RLS is authorized only as bounded defense in depth under ADR-0086; it is not RBAC or application authorization.
5. Silently reopen ACCEPTED ADRs 0001-0043 without a superseding ADR.
6. Content versioning / DAM / Event body snapshots in MVP.
7. Unauthorized user-global tooling as Sonivo dependency.

---

## FUTURE

Member edits · albums · live tools · mobile bearer · blob GC · account deletion · Event/RSVP notification mail · MusicXML / Guitar Pro · full realtime multi-device (beyond Q9 conductor thin) · commercial billing-provider/CFDI rollout · duration/transitions · Arrangement status · Resource soft-delete undo · `ResourceBlobs` table drop (after verified R2 backfill, ADR-0035) · aggregate Organization storage enforcement · cloud LLM reopen (usage evidence, ADR-0033)

_(Shipped, not FUTURE: Owner-authored Practice ChordPro follow-along / highlight — **ADR-0031**; Whisper digitizer + review-gated suggest — **ADR-0032/0034**; Q9 conductor thin — **ADR-0036**; tuner + YouTube reference embed — **ADR-0037**; R2 blob backend — **ADR-0035**. Karaoke scoring is OUT per **ADR-0037**.)_

---

## Change protocol

1. Material decisions → ADR → update FACTS when ACCEPTED.
2. Glossary ↔ domain docs together.
3. Phase 1 package (0015–0018) and Phase 2.1–2.2 packages (0019–0023) are **CLOSED** — do not reopen without superseding ADR.

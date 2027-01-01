# API.md — Sonivo

HTTP API conceptual surface. **No controllers.** Phase 2.2 **CLOSED**. ADR-0019–0023 **ACCEPTED**.

Auth: cookie session (ADR-0011). CSRF: [`SECURITY.md`](SECURITY.md) / ADR-0020.  
Tenancy: `/api/v1/groups/{groupId}/...` + membership (ADR-0019). **CLIENT-SUPPLIED GROUP ID ≠ AUTHORIZATION.**

Convention: JSON; Problem Details ([`TECHNICAL-SPEC.md`](TECHNICAL-SPEC.md) §8).

## OpenAPI baseline

**FACT:** `Microsoft.AspNetCore.OpenApi` 10.0.12 serves `/openapi/v1.json` in
Development and Staging only. The captured document declares OpenAPI `3.1.1`; [Microsoft
documents OpenAPI 3.1 as the .NET 10 default](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0).
The document endpoint requires an authenticated cookie under the fallback
authorization policy. No Swagger UI or build-time generator is configured.

**FACT:** The reviewed snapshot is
[`apps/api/tests/Sonivo.Api.Tests/Snapshots/openapi-v1.json`](../../apps/api/tests/Sonivo.Api.Tests/Snapshots/openapi-v1.json).
It includes health and client-error routes, plus the signed internal admin API
routes. It excludes SignalR hubs, the OpenAPI endpoint itself, and API/SPA
fallback endpoints. Admin endpoints remain disabled unless their independent
configuration gates pass; listing them in this Development/Staging-only document does
not enable them.

**FACT:** The generated document currently has no `securitySchemes` or
operation-level `security` declarations. It also does not describe the
Problem Details error responses consistently. Cookie authentication,
antiforgery, endpoint authorization metadata, and stable error behavior remain
documented by this file and tested by `EndpointInventoryTests` and
`ProblemDetailsApiTests`; consumers must not treat the OpenAPI snapshot as a
complete security or error contract yet.

**PROPOSAL (T-203):** Keep the reviewed OpenAPI snapshot as the CI drift
artifact. Do not generate clients from it yet. The API document does not encode
the runtime cookie/CSRF or native bearer-auth flows, and its Problem Details
responses are incomplete. Keep the endpoint-inventory snapshot as the
authorization/rate-limit metadata guard until OpenAPI describes those contracts
directly.

**PROPOSAL (T-203 client-generation review):** The web
[`client.ts`](../../packages/api-client/src/client.ts) owns cookie
credentials, CSRF, and `ApiError`; Android centralizes routes in
[`ApiEndpoints.kt`](../../apps/android/app/src/main/java/lat/sonivo/android/data/api/ApiEndpoints.kt)
and bearer-token requests in
[`NativeApiClient.kt`](../../apps/android/app/src/main/java/lat/sonivo/android/data/api/NativeApiClient.kt);
iOS uses `URLSession`, `Codable`, and native OAuth/version-gate handling in
[`MobileAPI.swift`](../../apps/ios/Sonivo/Data/API/MobileAPI.swift). Generated
transport code would replace or wrap these client-specific boundaries. OpenAPI
currently does not describe their authentication or error contracts, so
generated output cannot preserve those behaviors without custom
templates/adapters and additional contract work.

Two permissive-license options were reviewed, but neither is adopted:

| Option | Official capability and license | Fit for this ticket |
| ------ | -------------------------------- | -------------------- |
| `openapi-typescript` | Generates runtime-free TypeScript types from OpenAPI 3.0/3.1; MIT ([official project documentation](https://openapi-ts.dev/introduction), [license](https://github.com/openapi-ts/openapi-typescript/blob/main/packages/openapi-typescript/LICENSE)). | Web types only; does not generate the existing fetch/CSRF/error transport and does not cover Kotlin or Swift. |
| OpenAPI Generator | Provides stable Kotlin and Swift 6 client generators; Apache-2.0 ([Kotlin generator](https://openapi-generator.tech/docs/generators/kotlin/), [Swift 6 generator](https://openapi-generator.tech/docs/generators/swift6/), [license](https://github.com/OpenAPITools/openapi-generator/blob/master/LICENSE)). | A broad generated runtime would displace current native transport and decoding idioms. The specification's auth/error omissions need resolution first. |

The generator's license does not establish the license of each generated
runtime dependency; audit those separately. Keep generation separate. Revisit
it only after the OpenAPI auth, nullability, and error contract is complete, a
representative output is reviewed for each client, and the owner approves
generated files and runtime dependencies.

**ACCEPTED (ADR-0120):** Public REST routes use `/api/v1`. Legacy `/api/...`
routes rewrite to the same v1 endpoints until three months after the first
public v1 release. Web, Android, and iOS callers use the canonical prefix.
Health checks, SignalR hubs, signed `/api/admin/v1` routes, the Stripe webhook,
Google OAuth callbacks, and OpenID Connect protocol routes remain unchanged.
The built-in OpenAPI JSON is available only in Development and Staging; no
Swagger UI package is configured.

**Route ownership (ADR-0089):** `/api/v1/*` endpoint paths are owned by the .NET
API and documented by this contract. Browser page routes are owned by
`apps/web/src/routing/routes.ts`. Do not centralize both in one frontend
file: the frontend BFF proxies the stable API contract, while the API performs
authentication, antiforgery, input validation, and server-side Group
authorization regardless of the page host.

---

## Auth

| Use case | Method | Route | Auth | AuthZ | Input | Output | Success | Failures | Idempotent |
| -------- | ------ | ----- | ---- | ----- | ----- | ------ | ------- | -------- | ---------- |
| CSRF bootstrap | GET | `/api/v1/auth/csrf` | No | — | — | `{ token }` + antiforgery cookie | 200 | — | Yes |
| Register | POST | `/api/v1/auth/register` | No | — | email, password, displayName? | user id / pending verify | 201 | 400, 409 | No |
| Login | POST | `/api/v1/auth/login` | No | — | email, password, rememberMe? | user summary; Set-Cookie | 200 | 400, 401 | No |
| Logout | POST | `/api/v1/auth/logout` | Yes | — | — | — | 204 | 401 | Yes |
| Current user | GET | `/api/v1/auth/me` | Yes | — | — | user + memberships summary | 200 | 401 | Yes |
| Verify email | POST | `/api/v1/auth/verify-email` | No* | — | token | — | 204 | 400 | Yes |
| Forgot password | POST | `/api/v1/auth/forgot-password` | No | — | email | always opaque 202/204 | 202 | 400 | Yes |
| Reset password | POST | `/api/v1/auth/reset-password` | No | — | token, newPassword | — | 204 | 400 | No |

\*May require logged-out token flow only.

**CSRF:** All POST/PUT/PATCH/DELETE send `X-CSRF-TOKEN` (ADR-0020). GET `/api/v1/auth/me` does not. Missing/invalid CSRF → **400**.

---

## Groups & membership

| Use case                 | Method | Route                                              | Auth | AuthZ         | Notes                                                                                                          | Success                                 | Failures           |
| ------------------------ | ------ | -------------------------------------------------- | ---- | ------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------ |
| Create Group             | POST   | `/api/v1/groups`                                      | Yes  | Authenticated | Creator becomes Owner                                                                                          | 201                                     | 400                |
| Get Group                | GET    | `/api/v1/groups/{groupId}`                            | Yes  | Member        |                                                                                                                | 200                                     | 401, 404           |
| Rename / settings        | PATCH  | `/api/v1/groups/{groupId}`                            | Yes  | Owner         |                                                                                                                | 200                                     | 403, 404, 409      |
| Soft-delete Group        | DELETE | `/api/v1/groups/{groupId}`                            | Yes  | Owner         | Soft                                                                                                           | 204                                     | 403, 404           |
| List my Groups           | GET    | `/api/v1/groups`                                      | Yes  | —             | Memberships                                                                                                    | 200                                     | 401                |
| Invite (MVP)             | POST   | `/api/v1/groups/{groupId}/invitations`                | Yes  | Owner         | Thin 3.4 + 3.9: [`PHASE-3.9-SMTP-SPEC.md`](../04-delivery/specs/PHASE-3.9-SMTP-SPEC.md); optional `{ email }`; link still canonical | 201 `{ id, token, expiresAt, emailed }` | 403, 400, 404      |
| List outstanding invites | GET    | `/api/v1/groups/{groupId}/invitations`                | Yes  | Owner         | Thin 3.8: [`PHASE-3.8-INVITE-HYGIENE-SPEC.md`](../04-delivery/specs/PHASE-3.8-INVITE-HYGIENE-SPEC.md); no token                     | 200 `{ items }`                         | 401, 403, 404      |
| Revoke invite            | DELETE | `/api/v1/groups/{groupId}/invitations/{invitationId}` | Yes  | Owner         | Unused row hard-deleted                                                                                        | 204                                     | 401, 403, 404, 409 |
| Accept invite            | POST   | `/api/v1/invitations/{token}/accept`                  | Yes  | Authenticated | **200** `{ groupId, role }` (spec Q-I8; not 204)                                                               | 200                                     | 400, 409           |
| List members             | GET    | `/api/v1/groups/{groupId}/members`                    | Yes  | Member        | Thin 3.7: [`PHASE-3.7-PEOPLE-SPEC.md`](../04-delivery/specs/PHASE-3.7-PEOPLE-SPEC.md)                                               | 200 `{ items }`                         | 401, 404           |
| Remove member            | DELETE | `/api/v1/groups/{groupId}/members/{userId}`           | Yes  | Owner         | ADR-0013; self-remove **400** (use Leave)                                                                      | 204                                     | 400, 403, 404, 409 |
| Promote/demote           | POST   | `/api/v1/groups/{groupId}/members/{userId}/role`      | Yes  | Owner         | body `{ role: Owner\|Member }`                                                                                 | 204                                     | 400, 403, 404, 409 |
| Leave                    | POST   | `/api/v1/groups/{groupId}/leave`                      | Yes  | Member/Owner  | Last Owner **409**                                                                                             | 204                                     | 401, 404, 409      |

---

## Repertoire

**Authoritative Phase 3.2 contract:** [`PHASE-3.2-REPERTOIRE-SPEC.md`](../04-delivery/specs/PHASE-3.2-REPERTOIRE-SPEC.md) (API DTOs, AuthZ, concurrency, tickets). Summary below.

**Phase 3.2 status:** approved scope **COMPLETED** — T-3.2.01–05, 07, 08; **T-3.2.06 File Resource** (`IBlobStore` + Postgres `ResourceBlobs`, multipart create, `GET .../content`) — see [`PHASE-3.2.06-FILE-RESOURCE-SPEC.md`](../04-delivery/specs/PHASE-3.2.06-FILE-RESOURCE-SPEC.md).

All `...` = `/api/v1/groups/{groupId}`. Soft-deleted Songs/Arrangements excluded (GET → **404**). No list pagination/search in MVP.

**PATCH (Song / Arrangement / Resource):** omitted or JSON `null` → keep; non-null → apply; optional whitespace-only text → store `null`. JSON `null` does **not** clear. Arrangement `defaultBpm` (1–400) cannot be cleared via PATCH in current MVP.

| Use case | Method | Route | AuthZ | Notes | Success | Failures |
| -------- | ------ | ----- | ----- | ----- | ------- | -------- |
| List Songs | GET | `.../songs` | Member | Order by Title, Id | 200 | 401, 404 |
| Create Song | POST | `.../songs` | Owner | Song only; zero Arrangements ALLOWED | 201 | 401, 403, 404, 400 |
| Get Song | GET | `.../songs/{songId}` | Member | | 200 | 401, 404 |
| Update Song | PATCH | `.../songs/{songId}` | Owner | `expectedVersion` required | 200 | 401, 403, 404, 400, 409 |
| Soft-delete Song | DELETE | `.../songs/{songId}` | Owner | Body `{ expectedVersion }`; cascade live Arrs (ADR-0025 §8a) | 204 | 401, 403, 404, 400, 409 |
| List Arrangements | GET | `.../songs/{songId}/arrangements` | Member | Live only; order CreatedAt | 200 | 401, 404 |
| Create Arrangement | POST | `.../songs/{songId}/arrangements` | Owner | Label required; no IsDefault; optional `harmonyJson` v1 | 201 | 401, 403, 404, 400 |
| Get Arrangement | GET | `.../arrangements/{arrangementId}` | Member | Includes resource summaries and optional `harmonyJson` | 200 | 401, 404 |
| Update Arrangement | PATCH | `.../arrangements/{arrangementId}` | Owner | `expectedVersion` required; optional `harmonyJson` v1 | 200 | 401, 403, 404, 400, 409 |
| Soft-delete Arrangement | DELETE | `.../arrangements/{arrangementId}` | Owner | Body `{ expectedVersion }`; Resources left | 204 | 401, 403, 404, 400, 409 |
| List Resources | GET | `.../arrangements/{arrangementId}/resources` | Member | Link + file metadata (no bytes) | 200 | 401, 404 |
| Create link Resource | POST | `.../arrangements/{arrangementId}/resources` | Owner | JSON `kind=link`; `url` must be a well-formed absolute HTTP(S) URL without embedded credentials; reject JSON `kind=file` | 201 | 401, 403, 404, 400 |
| Create file Resource | POST | `.../arrangements/{arrangementId}/resources` | Owner | **multipart**: purpose, label, part?, note?, file; max 5 MiB; MIME allowlist | 201 | 401, 403, 404, 400 |
| Get Resource | GET | `.../arrangements/{arrangementId}/resources/{resourceId}` | Member | Includes `url` or file metadata; nested route only | 200 | 401, 404 |
| Get Resource content | GET | `.../arrangements/{arrangementId}/resources/{resourceId}/content` | Member | File bytes only; `Content-Disposition: attachment` | 200 | 401, 404, 400 |
| Update Resource | PATCH | `.../arrangements/{arrangementId}/resources/{resourceId}` | Owner | purpose/label/part/note; `kind`/`url`/blob fields immutable; **no** expectedVersion | 200 | 401, 403, 404, 400 |
| Delete Resource | DELETE | `.../arrangements/{arrangementId}/resources/{resourceId}` | Owner | Hard-delete; deletes blob best-effort | 204 | 401, 403, 404 |

**Not supported:** flat `.../resources/{resourceId}` get/patch/delete.

---

## Setlists

**Phase 3.3 scheduling status:** thin S2 **COMPLETED** (T-3.3.01–05) on `develop` (PR #6) — Setlist → Event apply → React UI → Playwright. Authoritative thin contract: [`PHASE-3.3-THIN-SPEC.md`](../04-delivery/specs/PHASE-3.3-THIN-SPEC.md). Invites **shipped** in Phase 3.4 (PR #8). Thin RSVP **shipped** in Phase 3.5 (PR #10; [`PHASE-3.5-RSVP-SPEC.md`](../04-delivery/specs/PHASE-3.5-RSVP-SPEC.md)). Event PATCH/cancel **shipped** in Phase 3.6 ([`PHASE-3.6-EVENT-SPEC.md`](../04-delivery/specs/PHASE-3.6-EVENT-SPEC.md)). Conceptual rows below remain the broader surface; hand-built plans are **not** in 3.6.

| Use case | Method | Route | AuthZ | Notes | Success | Failures |
| -------- | ------ | ----- | ----- | ----- | ------- | -------- |
| List | GET | `.../setlists` | Member | | 200 | 404 |
| Create | POST | `.../setlists` | Owner | | 201 | 403 |
| Get | GET | `.../setlists/{setlistId}` | Member | Items included | 200 | 404 |
| Update | PATCH | `.../setlists/{setlistId}` | Owner | Metadata | 200 | 409 |
| Delete | — | — | — | Not implemented; excluded from the closed Phase 3.3 thin slice | — | — |
| Replace items | PUT | `.../setlists/{setlistId}/items` | Owner | Full ordered list; duplicates OK | 200 | 400, 409 |
| Add item | POST | `.../setlists/{setlistId}/items` | Owner | | 201 | 400 |
| Update item | PATCH | `.../setlists/{setlistId}/items/{itemId}` | Owner | Overrides/order | 200 | 404 |
| Remove item | DELETE | `.../setlists/{setlistId}/items/{itemId}` | Owner | | 204 | 404 |

---

## Events & RSVP

| Use case | Method | Route | AuthZ | Notes | Success | Failures |
| -------- | ------ | ----- | ----- | ----- | ------- | -------- |
| List | GET | `.../events` | Member | Active; optional includeCancelled for Owner | 200 | 404 |
| Create | POST | `.../events` | Owner | type, time, location?, notes? | 201 | 400 |
| Get | GET | `.../events/{eventId}` | Member | Items + tombstones | 200 | 404 |
| Update | PATCH | `.../events/{eventId}` | Owner | body `expectedVersion` + title/type/startsAt; thin contract [`PHASE-3.6-EVENT-SPEC.md`](../04-delivery/specs/PHASE-3.6-EVENT-SPEC.md) | 200 | 400, 403, 404, 409 |
| Cancel / soft-hide | POST | `.../events/{eventId}/cancel` | Owner | body `expectedVersion` → 204; thin contract [`PHASE-3.6-EVENT-SPEC.md`](../04-delivery/specs/PHASE-3.6-EVENT-SPEC.md) | 204 | 400, 403, 404, 409 |
| Replace Event Plan from Setlist | POST | `.../events/{eventId}/apply-setlist` | Owner | body: setlistId, **expectedVersion**, **confirmReplace** if items exist; full replace (ADR-0021) | 200 | 400, 409 |
| Replace items manually | PUT | `.../events/{eventId}/items` | Owner | Hand-built plan | 200 | 400 |
| Patch item | PATCH | `.../events/{eventId}/items/{itemId}` | Owner | Overrides | 200 | 404 |
| RSVP | PUT | `.../events/{eventId}/rsvp` | Member (any membership: Owner + Member) | body field **`response`** (`yes`\|`no`\|`maybe`); thin contract [`PHASE-3.5-RSVP-SPEC.md`](../04-delivery/specs/PHASE-3.5-RSVP-SPEC.md) | 200 | 400, 404 |
| List RSVPs | GET | `.../events/{eventId}/rsvps` | Member | | 200 | 404 |

---

## Design notes

- Non-member → **404**; member wrong role → **403**; anonymous → **401** (ADR-0019).  
- `POST .../apply-setlist` = **Replace Event Plan from Setlist**; requires `expectedVersion`; if Event already has items, also `confirmReplace: true` else **409** (ADR-0021). Soft-deleted Arrangements in template → fail apply (400/409). Stale version → **409**.  
- Mutating root updates send `expectedVersion`; success responses include the **new** `version`; stale → **409** (never silent overwrite). See [`PERSISTENCE.md`](PERSISTENCE.md) §6.  
- CSRF: `X-CSRF-TOKEN` on POST/PUT/PATCH/DELETE; missing/invalid → **400** (ADR-0020).  
- The Development OpenAPI baseline and current security/error-schema limits are
  documented in [OpenAPI baseline](#openapi-baseline). No bulk RPC bags.
- Chart body format follows Q8; until then opaque string/blob on Arrangement.

## Native client contract (T-204)

Observed in `MobileAuthenticationSetup.cs` and `MobileVersionGateMiddleware.cs`. Client setup: [`apps/mobile/CLIENTS.md`](../../apps/mobile/CLIENTS.md).

- **Auth:** OAuth authorization code with PKCE, plus refresh tokens (ADR-0094). Access tokens last 5 minutes, refresh tokens 30 days. The web app uses Identity cookies and antiforgery, never these tokens.
- **Headers:** bearer requests and token exchange send `X-Sonivo-Platform` (`android` or `ios`). A missing or unknown platform returns 400 `mobile_platform_required`.
- **Minimum version:** optional per platform (`Authentication:Mobile:MinimumVersions:{Android|iOS}`, three parts, with an HTTPS store URL). When set, clients also send `X-Sonivo-App-Version`; an invalid value returns 400 `mobile_version_invalid`, and an older one returns 426 `mobile_update_required` with `platform`, `minimumVersion`, and `storeUrl`.
- **Exempt from the version check:** `/connect/authorize`, `/connect/token`, `/connect/revoke`, and OpenID discovery, so an old install can still sign out and receive the update response.

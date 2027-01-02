# Finish plan

**Status:** PROPOSED (2026-12-30). Owner review required. Accepted ADRs and their scope limits still apply; FUTURE scope is not part of "finished".

## Definition of finished

1. `develop` builds, all .NET and web tests pass, and no High or Critical advisory is open.
2. Every ticket on the board is merged, or explicitly closed with a reason.
3. Critical Playwright journeys pass against PostgreSQL.
4. The web app has been reviewed screen by screen at phone and desktop widths in light and dark themes, with no broken layout, untranslated string or accessibility blocker.
5. `main` matches a reviewed `develop` and the production host passes the smoke tests in `DEPLOYMENT.md`.

## Order

| Step | Work | Needs the owner |
|---|---|---|
| 1 | Dependency advisories (the build fails without this) | Review and merge |
| 2 | T-810 auth endpoint extraction and T-808 closing docs (local commits) | Review, push, merge |
| 3 | No-access tickets: T-801, T-804, T-702, T-304, T-301, T-403 | Review |
| 4 | T-601, T-602 legacy routes; T-204, T-901 mobile contract; T-803, T-802, T-503 | T-901 needs a device |
| 5 | Frontend polish and accessibility pass | Visual approval |
| 6 | T-302, T-305, T-402, T-404, T-502, T-603 | Host, database and provider access; cost choices |
| 7 | Release `develop` to `main`, triage Dependabot PRs | Yes |

Proposed to close without work unless a need appears: T-701 and T-902 (desktop spikes), T-903 (depends on T-901), T-503 (no onboarding gap proven; Compose was not exercised from a fresh checkout).

## Priority of the remaining work (2027-01-02)

The owner authorized commits, pushes, pull requests and merges into `develop`, and merging without waiting
for Playwright. `main`, production, spending and accounts still need a separate approval. Everything is
built and tested locally; the Hetzner deployment comes last.

| Order | Work | Blocked by |
|---|---|---|
| 1 | Desktop: lyrics with timing from the track folder, then a second screen | Nothing |
| 2 | Web: dialogs, error states, long lists, lyric editor with content, public pages, join page | Nothing; visual approval afterwards |
| 3 | Ticket records: close T-808, record the T-809 disposition | Nothing |
| 4 | Close T-503, T-701, T-902 and T-903 without work | Owner approval |
| 5 | Desktop: singer queue and account sync (new domain and native sign-in) | Own ticket and design |
| 6 | T-901 native release audit | A device |
| 7 | Release `develop` to `main`; clears the critical and high GitHub alerts, which point at paths `develop` no longer has | Owner approval |
| 8 | T-302, T-305, T-402, T-404, T-502, T-603 and the deployment | Server, database and provider access; cost |

## Decisions taken without the owner

| Decision | Choice | Rejected option and why | Revert |
|---|---|---|---|
| Vulnerable .NET packages | Patch updates to 10.0.16 | Suppressing the advisory hides a real High finding | Revert the csproj files |
| `Microsoft.Bcl.Cryptography` (pulled in by OpenIddict) | Pin 10.0.16 as a direct reference, as the repo already does for `Pkcs` and `Xml`. No new package enters the graph | Waiting for an OpenIddict release leaves the build broken | Delete the pin |
| npm advisories | Update only affected packages within their ranges | `npm audit fix --force` changes major versions | Revert `package-lock.json` |
| Liveness route | Document the existing two probes | A third route changes the public contract for no new behavior | Not applicable |
| SDK pinning (T-802) | `global.json` with `rollForward: latestFeature` | Central package management rewrites every project for no observed drift | Delete `global.json` |
| Legacy bridge (T-602) | Keep until the static export is retired | Removing a path now would break old links on the export host | Not applicable |
| 5 moderate npm advisories (`glob`, `minimatch` chain) | Left open | Fix requires breaking upgrades | Not applicable |

## Decisions pending for the owner

- Hetzner server size and monthly budget. The host itself is already decided (T-501, ADR-0069; owner reconfirmed Hetzner on 2026-12-31); Render serves `develop` until the cutover.
- Whether to approve the close-without-work list above.

## Frontend fixes applied (2026-12-30)

- Registration and login claimed end-to-end encryption, which the product does not provide. The copy now says the connection is encrypted (es, en, pt). Owner should confirm the wording.
- Month calendar showed only three weekdays at about 1200 px wide.
- Selected view buttons and tabs had unreadable text (shared CSS specificity).
- The group home hero was white on white in the light theme when the group had no cover; it now keeps the dark brand gradient.
- Group list header buttons were squeezed; metric card labels collided with their values.
- Registration now focuses the name field first.
- One Spain-only verb form replaced in the Spanish locale.

Screen audit (2026-12-31): 24 routes at 390 and 1280 px in light and dark, with one song, setlist and event; no horizontal overflow. Fixed after it: empty Membership page with a non-Stripe provider, overlapping home metric cards, a wrapped version name on phones, and low-contrast confirmation text.

Open: dialogs, error states, long lists, Stripe billing, the lyric editor with content, the public marketing and identity pages; the phone nav strip cuts off its third chip; "Powered by Sonivo" stays in English in every locale (brand line, owner to decide).

## Verification (2026-12-30)

- .NET: 994 of 994 tests pass on a fresh PostgreSQL 16.6. Two `RlsStartupVerificationTests` fail when the same database is reused for another run.
- Playwright: 119 passed, 5 skipped, 5 failed in the full run; the 5 passed when rerun alone. Treat them as intermittent; cause not investigated. The run used the installed Chromium 1255, not the build matching Playwright 1.66.1, and preceded the last two CSS and hero fixes.
- Static-export routing smoke test: not run.

## Verification (2026-12-31)

- .NET: 994 of 994 tests pass on a fresh PostgreSQL 16.6, before the local commits.
- Web build and app unit tests pass.
- Playwright: 124 passed, 5 skipped, 0 failed, with the fixes above. It used the installed Chromium 1255, not the build matching Playwright 1.66.1.
- Static-export routing smoke test: passed.

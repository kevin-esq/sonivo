# Web route ownership (T-601)

**Observed:** 2026-12-31, from source. Canonical paths live in `apps/web/src/routing/routes.ts` (ADR-0089, ADR-0092).

## Owners

| Paths | Owner | Notes |
|---|---|---|
| `/` | `app/page.tsx` | Marketing |
| `/app`, `/app/home`, `/app/groups`, `/app/join`, `/app/join/{token}`, `/app/calendar`, `/app/plans`, `/app/help`, `/app/account/**` | One App Router page each | |
| `/app/groups/{groupId}/**` | `GroupRouteContent.tsx` | Every group child route declared in `AppRouter.tsx` has a branch |
| `/app/g/{slug}/**` | `app/app/g/[...segments]` | Resolves the slug; the API checks membership |
| `/auth/login`, `/auth/register`, `/auth/{confirm,forgot-password,reset-password}`, `/auth/groups/{slug}/login`, `/auth/session/handoff` | App Router pages | |
| Old paths (`/groups/**`, `/join/{token}`, `/g/{slug}/**`, renamed segments) | `redirects()` in `next.config.ts` | Server build only; the static export relies on the React Router entries |

## Legacy bridge (`src/Mount` and `AppRouter.tsx`)

It has three callers, so none of it is dead:

1. `GroupRouteContent` default branch: unknown group sections.
2. `app/legacy-fallback`: the `fallback` rewrite in `next.config.ts` for unknown paths.
3. The static export served by the .NET host (`MapFallbackToFile("index.html")`, ADR-0069 parity bridge).

## Tests

`e2e/tests/static-export-routing.spec.ts` covers the export shell. CI runs it in a separate step.

## T-602 recommendation

Do not remove a bridge path yet. The static export is still the staging host (ADR-0069), so removal would break its old links. Revisit after the Hetzner cutover retires the export.

# Sonivo

**Your music. Your people. Your projects. One organized place.**

Sonivo is a SaaS organizational layer for musical groups and musical projects:
shared repertoire, people, rehearsals, and performances in one place — without
replacing a DAW or a distributor.

- **Core job:** keep a group's shared repertoire, people, and upcoming
  performances organized so everyone works from the same current materials.
- **Recurring loop:** prepare the next musical event — build a setlist, apply it
  to an event, members open the current materials and RSVP.
- **Personas:** Organizer (Owner) and Member (ADR-0006/0012). Guest is not
  required in the MVP.

## Status

Phases **0–3.9 are CLOSED/COMPLETED** and Gate B is closed. Product completion
Phases **4.0** (insights, audit, onboarding, Help), **4.1** (hierarchical
repertoire access), and **4.2** (PostgreSQL RLS defense in depth) are authorized
and in progress; 4.2 remains ticket-gated and has no active RLS policies yet.
Product truth lives in [`docs/00-context/CONTEXT.md`](docs/00-context/CONTEXT.md);
accepted decisions and their scope firewalls live in
[`docs/03-architecture/DECISIONS.md`](docs/03-architecture/DECISIONS.md).

The backend is on **.NET 10 / C# 14** (native upgrade, PR
[#214](https://github.com/kevin-esq/sonivo/pull/214)): `net10.0` under `apps/api/src/` and
`apps/api/tests/`, EF Core 10 + Npgsql 10, and the CI/Docker toolchain on the .NET 10
SDK/runtime.

> Product changes require explicit authorization. See [`AGENTS.md`](AGENTS.md)
> and the current checkpoint in [`.scratch/NOW.md`](.scratch/NOW.md).

Contributors: read [`CONTRIBUTING.md`](CONTRIBUTING.md) before starting work.

## Stack

| Layer | Technology |
| --- | --- |
| Backend | .NET 10 / ASP.NET Core Web API (minimal APIs), C# 14, EF Core 10, ASP.NET Core Identity, PostgreSQL (Npgsql), SignalR |
| Frontend | Next.js App Router, React 19, TypeScript, Tailwind CSS 4; Node.js 20+ |
| Tests | xUnit (domain / application / API / integration), Playwright critical journeys, PostgreSQL-backed CI |
| Storage | PostgreSQL by default; Cloudflare R2 optional blob backend (ADR-0035) |

Architecture is a **modular monolith** (ADR-0009–0011): no microservices, CQRS, or
event sourcing.

## Solution layout

```text
Sonivo.slnx
apps/
  api/src/                   # .NET API, Application, Domain and Infrastructure
  api/tests/                 # .NET unit, API and integration tests
  web/                       # Next.js product application
  marketing/                 # marketing site
  docs-site/                 # Fumadocs site
  android/                   # Android native app
  ios/                       # iOS native app
  mobile/                    # shared native mobile configuration
infra/
  Dockerfile                 # API + static web image
  compose.yaml               # local PostgreSQL only (host port 5433)
  deploy/                    # Caddy + production Compose files
packages/                    # shared TypeScript packages
tools/
  scripts/                   # repository scripts and database helpers
  lyrics-migration/          # one-off lyrics migration tool
Directory.Build.props        # NuGet audit / DevSecOps gates
e2e/                         # Playwright critical journeys
docs/                        # product, domain, architecture, tooling
.github/workflows/           # ci.yml, codeql.yml, security.yml
```

## Domain in one screen

- **Group** is the tenant; a User can belong to many Groups. Roles are
  **Owner** | **Member** (ADR-0005/0012).
- **Song** is identity; **Arrangement** is the playable aggregate;
  **Arrangement Resource** holds charts / audio / click / lyrics
  (ADR-0007/0008/0014/0024/0025).
- **Setlist** is a reusable plan template; applying it copies items onto an
  **Event** (ADR-0016/0017).
- **Event** (`rehearsal` | `performance` | `other`) with cancel/soft-hide and a
  per-member **RSVP** (`yes`/`no`/`maybe`). A thin conductor room uses
  self-hosted SignalR (ADR-0036).
- **Branding:** per-group white-label (colors, logo, banner, typography) with an
  AA-safe `--brand-*` token contract (ADR-0048/0054/0060).

## Prerequisites

- **.NET 10 SDK**
- **Node.js 20+**
- **Docker + Docker Compose**
- Playwright browsers (`npx playwright install chromium` in `e2e/`)

## Getting started

### 1. Local PostgreSQL

```powershell
docker compose -f infra/compose.yaml up -d
docker compose -f infra/compose.yaml exec postgres pg_isready -U sonivo -d sonivo_dev
```

The runtime uses the constrained `sonivo_app` database role. The compose
bootstrap creates it on a fresh database; apply it to an existing local volume
once with:

```powershell
./tools/scripts/db/bootstrap-rls-roles.ps1
```

After provisioning or updating the role, run
`./tools/scripts/db/apply-migrations.ps1` to apply the reviewed table grants and
verify the connected runtime principal before starting the API. This helper is
local-only and always forces the Compose database at `localhost:5433`; it
ignores inherited `SONIVO_MIGRATION_CONNECTION` values. Production migrations
must use the separate operator-controlled deployment procedure below.

Development runtime connection (`apps/api/src/Sonivo.Api/appsettings.Development.json`):

`Host=localhost;Port=5433;Database=sonivo_dev;Username=sonivo_app;Password=sonivo-app-dev-only`
(development-only credentials). The `sonivo` owner account is reserved for
local migrations; `./tools/scripts/db/apply-migrations.ps1` updates the schema and
applies the reviewed runtime table grants. Run it before starting the API on a
new database or after changing migrations.

### 2. Backend

```powershell
dotnet restore Sonivo.slnx
./tools/scripts/db/apply-migrations.ps1
dotnet build Sonivo.slnx
dotnet test Sonivo.slnx          # requires PostgreSQL for the integration project
dotnet run --project apps/api/src/Sonivo.Api --launch-profile http
```

API: `http://localhost:5171`

### 3. Frontend

```powershell
npm ci
npm run app
```

Next.js dev server: `http://localhost:5173` (proxies `/api` and `/hubs` to the API).

## Playwright E2E

With PostgreSQL, the API, and the Next.js dev server running:

```powershell
cd e2e
npm ci
npx playwright install chromium
npm test
```

The API must run with the E2E-only mailbox bypass enabled (`POST
/api/auth/test/confirm` 404s otherwise — **never** set this in production):

```powershell
$env:Auth__EnableTestHook = "true"
dotnet run --project apps/api/src/Sonivo.Api --launch-profile http
```

See [`docs/03-architecture/TESTING.md`](docs/03-architecture/TESTING.md).

## Security & tenancy invariants

- Group-scoped authorization is **server-enforced**; a client-supplied Group ID
  is **never** authorization.
- Web auth uses ASP.NET Core **Identity cookies + antiforgery** — no web
  JWT/BFF.
- File access is authorized; CSRF per ADR-0020.
- Google sign-in is configured via `Authentication:Google:*` and is
  **never** reused for `Gmail:*` sending.

## CI

- `ci.yml` — backend build & tests (PostgreSQL service), frontend build,
  Playwright E2E.
- `codeql.yml` — CodeQL static analysis.
- `security.yml` — SCA gate (`dotnet list package --vulnerable`; NuGet audit
  `all` mode, High/Critical advisories fail the build).

PRs use [`.github/pull_request_template.md`](.github/pull_request_template.md)
and must be green before merge.

## Git workflow

Branches:

```text
main          # stable / releasable
develop       # integration
feature/*     # product work from develop → PR → develop
fix/*         # fixes
chore/*       # tooling / CI
docs/*        # documentation
```

- Do not land feature work directly on `main`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/)
  (e.g. `feat(groups): …`, `fix(auth): …`, `test(e2e): …`, `chore(ci): …`).
- **Agent Git authority / checkpoints:** ticket completion ≠ commit/push. After
  human approval, a Git checkpoint is required before work is durably closed.
  Full policy: [`AGENTS.md`](AGENTS.md) (Git section). Session state:
  [`.scratch/NOW.md`](.scratch/NOW.md).

## Docs

Start Obsidian navigation at [`docs/00-context/INDEX.md`](docs/00-context/INDEX.md).
Project context is in [`docs/00-context/CONTEXT.md`](docs/00-context/CONTEXT.md),
accepted decisions in
[`docs/03-architecture/DECISIONS.md`](docs/03-architecture/DECISIONS.md), and
agent instructions are consolidated in [`AGENTS.md`](AGENTS.md).

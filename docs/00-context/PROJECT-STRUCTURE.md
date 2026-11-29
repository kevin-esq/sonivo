# Project structure

This map describes the current repository layout. It omits generated output,
package caches, local IDE state, and dependency directories.

```text
.
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── Sonivo.Api/
│   │   │   ├── Sonivo.Application/
│   │   │   ├── Sonivo.Domain/
│   │   │   └── Sonivo.Infrastructure/
│   │   └── tests/
│   │       ├── Sonivo.Api.Tests/
│   │       ├── Sonivo.Application.Tests/
│   │       ├── Sonivo.Domain.Tests/
│   │       └── Sonivo.Integration.Tests/
│   ├── android/                 # Native Android client
│   ├── ios/                     # Native iOS client
│   ├── marketing/               # Next.js marketing site
│   ├── docs-site/               # Fumadocs application
│   ├── mobile/                  # Shared native-client configuration/docs
│   └── web/                     # Next.js product application
├── packages/                    # Shared TypeScript packages
│   ├── api-client/
│   ├── i18n/
│   ├── routes/
│   └── ui/
├── e2e/                         # Playwright journeys and support
├── infra/
│   ├── deploy/                  # Caddy and production Compose
│   ├── Dockerfile               # API plus static web image
│   └── compose.yaml             # Local PostgreSQL
├── tools/
│   ├── lyrics-migration/
│   └── scripts/
├── docs/                        # Product, domain, architecture, delivery
├── .agents/skills/              # Authorized project-local procedures
├── .github/workflows/           # CI and security automation
├── package.json                 # Root npm/Turborepo workspace
├── Sonivo.slnx                  # .NET solution
└── render.yaml                  # Render blueprint discovery entry point
```

The TypeScript workspace is rooted at `package.json`; native mobile projects
are not npm workspaces. The solution file remains at the repository root.

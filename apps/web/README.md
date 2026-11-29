# Sonivo product web application

Next.js application for the Sonivo product. The shared npm workspace is defined
at the repository root; the API lives in `apps/api/` and remains the only data
source.

## Related workspaces

| Workspace | Path | Purpose |
|---|---|---|
| `@sonivo/app` | `apps/web/` | Product app, authentication and Group workspace |
| `@sonivo/marketing` | `apps/marketing/` | Marketing site |
| `@sonivo/docs` | `apps/docs-site/` | Fumadocs site |
| `@sonivo/i18n` | `packages/i18n/` | Shared es/en/pt dictionaries |
| `@sonivo/api-client` | `packages/api-client/` | Typed API client |
| `@sonivo/routes` | `packages/routes/` | Shared host and route rules |
| `@sonivo/ui` | `packages/ui/` | Shared UI tokens |

## Commands

Run commands from the repository root:

```bash
npm ci
npm run app
npm run build --workspace=@sonivo/app
npm run build
```

The app uses the Next.js App Router and retains its client-side bridge for
legacy routes during the ongoing route migration. The .NET host serves the
static export in staging; production uses the Next.js server/BFF on Vercel.
See [deployment topology](../../docs/03-architecture/DEPLOYMENT.md).

# Delivery board

**Status:** ticket status is shown per row; none grants implementation authorization. Dependencies are blocking edges. “Risk” and “size” are initial estimates and need confirmation during ticket review.

**T-101 overlap:** merged PR [#379](https://github.com/kevin-esq/sonivo/pull/379), merge commit `0357eb1`, already reconciled Phase 4 status across `CONTEXT.md`, `DEPLOYMENT.md`, and the RLS phase specification. T-101 records that work and covers document ownership only; no Phase 4 edits are repeated here.

| ID | Phase | Title | Status | Depends on | Risk / size |
|---|---:|---|---|---|---|
| [T-101](tickets/T-101-doc-source-reconciliation.md) | 1 | Reconcile phase status and document ownership | Merged (#382) | — | P0 · S · Low |
| [T-102](tickets/T-102-translate-context-product.md) | 1 | Translate context/product documentation | Merged (#389) | T-101 | P2 · M · Medium |
| [T-103](tickets/T-103-translate-domain-architecture.md) | 1 | Translate domain/architecture documentation | Merged (#390) | T-101 | P2 · L · High |
| [T-104](tickets/T-104-translate-design-tooling.md) | 1 | Translate design/tooling guidance | Merged (#390) | T-101 | P2 · M · Medium |
| [T-105](tickets/T-105-translate-historical-notes.md) | 1 | Translate historical security notes | Merged (#390) | T-101 | P3 · L · High |
| [T-106](tickets/T-106-english-doc-check.md) | 1 | Add English-prose regression check | Merged (#391) | T-102–T-104 | P2 · S · Medium |
| [T-107](tickets/T-107-documentation-taxonomy.md) | 1 | Define documentation taxonomy and contributor entry points | Merged (#391) | T-101 | P2 · M · Medium |
| [T-108](tickets/T-108-ignore-scratch-shots.md) | 1 | Ignore and untrack versioned scratch screenshots | Merged (#391) | T-101 | P2 · S · Medium |
| [T-201](tickets/T-201-api-version-policy.md) | 2 | Implement approved API v1 routes and compatibility aliases | Merged (#393) | T-202 | P0 · M · High |
| [T-202](tickets/T-202-openapi-baseline.md) | 2 | Capture reproducible OpenAPI baseline | Merged (#388) | — | P1 · S · Low |
| [T-203](tickets/T-203-openapi-drift-gate.md) | 2 | Add OpenAPI drift gate and client-generation decision | Merged (#394) | T-201, T-202 | P1 · M · Medium |
| [T-204](tickets/T-204-mobile-version-contract.md) | 2 | Document native minimum-version and auth contract | Merged (#411) | T-202 | P2 · S · Medium |
| [T-301](tickets/T-301-health-semantics.md) | 3 | Define liveness/readiness semantics | Merged (#411) | T-501 | P1 · S · Medium |
| [T-302](tickets/T-302-http-resilience.md) | 3 | Apply bounded resilience to approved integrations | Backlog | T-501 | P1 · M · High |
| [T-303](tickets/T-303-database-retry-rls.md) | 3 | Prove safe database retry boundaries under RLS | Merged (#387) | T-401 | P1 · M · High |
| [T-304](tickets/T-304-worker-lifecycle.md) | 3 | Map worker durability and recycle behavior | Merged (#411) | T-501 | P1 · M · High |
| [T-305](tickets/T-305-delivery-observability.md) | 3 | Decide durable notifications and operational telemetry | Backlog | — | P2 · M · High |
| [T-401](tickets/T-401-rls-pooler-tests.md) | 4 | Add transaction-pooler RLS regression coverage | Merged (#383) | — | P0 · M · High |
| [T-402](tickets/T-402-migration-release-gate.md) | 4 | Add privileged migration release gate | Backlog | T-501 | P1 · M · High |
| [T-403](tickets/T-403-environment-secret-map.md) | 4 | Document environment and secret ownership | Merged (#411) | T-501 | P2 · S · Medium |
| [T-404](tickets/T-404-neon-recovery-policy.md) | 4 | Set Neon branch, backup, and restore policy | Backlog | T-501 | P1 · M · High |
| [T-501](tickets/T-501-api-host-decision.md) | 5 | Resolve API host and release topology | Merged (#388) — owner confirmed Hetzner | T-101 | P0 · S · High |
| [T-502](tickets/T-502-host-capability-test.md) | 5 | Verify selected host before cutover | Backlog | T-501 | P1 · M · High |
| [T-503](tickets/T-503-local-compose.md) | 5 | Complete local Compose only for proven gaps | Proposed to close, no proven gap | T-101 | P2 · M · Medium |
| [T-601](tickets/T-601-legacy-route-inventory.md) | 6 | Map legacy and App Router route ownership | Merged (#411) | T-101 | P1 · S · Low |
| [T-602](tickets/T-602-legacy-route-slice.md) | 6 | Migrate one legacy route slice | Deferred until the static export is retired (WEB-ROUTES.md) | T-601 | P2 · M · High |
| [T-603](tickets/T-603-host-security-gates.md) | 6 | Verify cross-host routing and session security | Backlog | T-501 | P1 · M · High |
| [T-701](tickets/T-701-player-reuse-spike.md) | 7 | Measure whether playback needs shared package | Backlog | — | P3 · S · Low |
| [T-702](tickets/T-702-realtime-contract.md) | 7 | Specify SignalR events and compatibility | Merged (#411) | T-501 | P2 · M · High |
| [T-801](tickets/T-801-purge-ownership.md) | 8 | Move Group purge ownership out of Payments | Merged (#411) | T-101 | P2 · S · Medium |
| [T-802](tickets/T-802-dotnet-pinning.md) | 8 | Evaluate SDK/package version centralization | Merged (#411) | T-101 | P2 · S · Medium |
| [T-803](tickets/T-803-e2e-names.md) | 8 | Rename E2E specs in one feature batch | Merged (#411) | T-101 | P3 · S · Medium |
| [T-804](tickets/T-804-architecture-rules.md) | 8 | Extend architecture tests for proven gaps | Merged (#411) | T-101 | P2 · S · Medium |
| [T-805](tickets/T-805-monorepo-layout-consolidation.md) | 8 | Consolidate monorepo deployable and package layout | Merged (#396) | T-101 | P0 · L · High |
| [T-806](tickets/T-806-api-v1-endpoint-layout.md) | 8 | Place API v1 endpoint modules under versioned feature folders | Merged (#397) | T-201, T-203, T-805 | P1 · M · Medium |
| [T-807](tickets/T-807-api-v1-route-groups.md) | 8 | Group v1 endpoint routes and colocate versioned DTOs | Merged (#398) | T-806 | P1 · M · Medium |
| [T-808](tickets/T-808-share-v1-route-group-and-location-links.md) | 8 | Share one v1 route group and generate verified `Location` links | Merged (#405) | T-807 | P1 · M · Medium |
| [T-810](tickets/T-810-extract-core-auth-endpoints.md) | 8 | Extract core Identity account endpoints from `Program.cs` | In review; rebased on develop, waiting for CI | T-808 | P1 · M · High |
| [T-809](tickets/T-809-triage-vite-dependabot-alert.md) | Cross-cutting | Triage the Vite Dependabot High alert against current dependency graph | Resolved on develop (Vite 7.3.8); alerts stay open until main receives it | — | P1 · S · Medium |
| [T-901](tickets/T-901-native-release-audit.md) | 9 | Verify native auth/storage/version rollout | Backlog | T-204 | P1 · M · High |
| [T-902](tickets/T-902-desktop-spike.md) | 9 | Run no-code desktop feasibility spike | Backlog | T-701 | P3 · M · Medium |
| [T-903](tickets/T-903-area-ci-releases.md) | 9 | Define mobile and area CI/release policy | Backlog | T-901 | P2 · M · High |


# Sonivo Knowledge Index

This is the Obsidian entry point for durable project knowledge. It is a navigation page, not an independent source of truth.

## Project context

- [Project context](CONTEXT.md)
- [Glossary](GLOSSARY.md)
- [Product requirements](../01-product/PRODUCT.md)
- [Personas](../01-product/PERSONAS.md)
- [Domain model](../02-domain/DOMAIN-MODEL.md)
- [Domain language](../02-domain/DOMAIN.md)
- [Project structure](PROJECT-STRUCTURE.md)

## Architecture and delivery

- [Proposed multi-client architecture delivery plan](../04-delivery/README.md)
- [Recommendation verification](../04-delivery/RECOMMENDATIONS-VERIFICATION.md)
- [Master plan and owner decisions](../04-delivery/MASTER-PLAN.md)
- [Delivery board](../04-delivery/BOARD.md)

- [Architecture decisions](../03-architecture/DECISIONS.md)
- [Architecture](../03-architecture/ARCHITECTURE.md)
- [Deployment and host map](../03-architecture/DEPLOYMENT.md)
- [API](../03-architecture/API.md)
- [Security](../03-architecture/SECURITY.md)
- [Security sweep disposition — 2026-10](../03-architecture/SECURITY-SWEEP-2026-10.md)
- [Persistence](../03-architecture/PERSISTENCE.md)
- [Testing strategy](../03-architecture/TESTING.md)
- [Phase specifications](../04-delivery/specs/)
- [Phase 4.0 — Insights, audit, onboarding, and Help](../04-delivery/specs/PHASE-4.0-INSIGHTS-HELP-SPEC.md)
- [Phase 4.1 — Hierarchical repertoire access](../04-delivery/specs/PHASE-4.1-RESOURCE-ACCESS-SPEC.md)
- [Phase 4.2 — PostgreSQL row-level security](../04-delivery/specs/PHASE-4.2-POSTGRESQL-RLS-SPEC.md)
- [Web surfaces and route ownership](../04-delivery/specs/PHASE-WEB-BOUNDARIES-SPEC.md)
- [Native mobile clients](../04-delivery/specs/PHASE-MOBILE-NATIVE-SPEC.md)
- [User-visible placeholder completion](../04-delivery/specs/PHASE-USER-SURFACE-COMPLETION-SPEC.md)
- [PostgreSQL RLS research](../03-architecture/POSTGRESQL-RLS-RESEARCH.md)
- [Media upload research](../03-architecture/MEDIA-UPLOAD-RESEARCH-2026-10.md)
- [Plan-aware media upload specification](../04-delivery/specs/PHASE-MEDIA-UPLOADS-SPEC.md)
- [Financial OSS, skills, MCPs, and Stripe research](../03-architecture/FINANCIAL-TOOLING-RESEARCH-2026-11.md) — research and adoption proposal; not an accepted architecture decision.
- [Tooling policy](../tooling/TOOLING-AUDIT.md)

## Product design

- [UX guidelines](../design/UX_GUIDELINES.md)
- [Design system reference](../design/DESIGN_SYSTEM.md)
- [Redesign workflow](../design/REDESIGN_WORKFLOW.md)

## Working state

- [Current task and Git checkpoint](../../.scratch/NOW.md)
- [Agent operating rules](../../AGENTS.md)
- Reusable procedures live in `.agents/skills/`.
- Current runtime behavior is verified in source code and tests.

## Documentation status and authority

| Label | Use | Authority |
|---|---|---|
| Canonical | Current durable product or engineering truth | Follow the source-of-truth hierarchy in `AGENTS.md`. |
| Proposed | Work or decisions awaiting owner approval | Does not authorize implementation or override accepted ADRs. |
| Historical | Preserved record of an earlier plan, audit, or state | Evidence only; not current truth unless a canonical source confirms it. |
| Research | Exploration, comparison, or evidence gathering | Informs decisions; does not make them. |
| Operations | Current procedures and runbooks | Follow accepted decisions and current deployment state. |

The label belongs in each document's status or opening context. Accepted ADRs in `DECISIONS.md` remain the binding architecture decisions.

## Placement rules

- Keep durable facts in their existing canonical files under `docs/`; do not mirror them into a second `knowledge/` tree.
- Record material decisions in `DECISIONS.md` following its accepted status and approval rules.
- Keep only current work and checkpoint state in `.scratch/NOW.md`; link to specs or decisions for history.
- Treat `.obsidian/` as local vault configuration, not project knowledge.

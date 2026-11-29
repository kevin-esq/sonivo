# Phase 8 — Backend and E2E structure

**Status:** PROPOSED. **Goal:** improve capability ownership and enforce existing architecture with behavior-neutral steps. Owner explicitly authorized one consolidated layout PR on 2026-11-29; it is tracked by T-805 and does not authorize unrelated roadmap work.

**Scope:** T-805 moves deployables, shared packages, native clients, scripts, and deployment files to verified monorepo locations with all path/config references updated. Existing tickets T-801–T-804 remain separate follow-up scope unless explicitly listed in T-805.

**Out of scope:** behavior or persistence changes; rewriting Git history; untracking `.scratch/NOW.md`; generated API clients or new dependencies; desktop code; converting the canonical `DECISIONS.md` ledger into competing ADR files; speculative projects/layers.

**Exit criteria:** T-805 path moves build in .NET, web, Android, and iOS where supported; deployment configs resolve moved files; route/OpenAPI snapshots remain unchanged; all local links and scripts resolve; existing baseline test limitations are distinguished from regressions.

**Tickets:** T-801 to T-805. ChordPro project extraction remains deferred unless independent reuse is demonstrated.

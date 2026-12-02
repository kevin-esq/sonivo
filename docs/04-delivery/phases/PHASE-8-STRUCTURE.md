# Phase 8 — Backend and E2E structure

**Status:** PROPOSED. **Goal:** improve capability ownership and enforce existing architecture with behavior-neutral steps. T-805 records the owner-authorized monorepo layout; T-806 is separately authorized by the owner on 2026-11-29 for API v1 endpoint folder organization. T-808 is owner-authorized on 2026-12-02 for sharing the native v1 route group and generating verified relative `Location` paths.

**Scope:** T-805 moves deployables, shared packages, native clients, scripts, and deployment files to verified monorepo locations with all path/config references updated. T-806 relocates existing extracted v1 REST endpoint modules under versioned capability folders without behavior changes. T-807 gives extracted modules native ASP.NET Core route groups and colocates request DTOs without adopting a versioning package. T-808 shares one `/api/v1` group across those modules and replaces seven hard-coded `Location` paths with named-route generation while preserving relative values. Existing tickets T-801–T-804 remain separate follow-up scope unless explicitly listed in their own authorization.

**Out of scope:** behavior or persistence changes; rewriting Git history; untracking `.scratch/NOW.md`; generated API clients; `Asp.Versioning` or other new dependencies; desktop code; extracting inline Auth/Group mappings from `Program.cs`; converting the canonical `DECISIONS.md` ledger into competing ADR files; speculative projects/layers.

**Exit criteria:** T-805 path moves build in .NET, web, Android, and iOS where supported; deployment configs resolve moved files; route/OpenAPI snapshots remain unchanged; all local links and scripts resolve; existing baseline test limitations are distinguished from regressions.

**Tickets:** T-801 to T-808. ChordPro project extraction remains deferred unless independent reuse is demonstrated.

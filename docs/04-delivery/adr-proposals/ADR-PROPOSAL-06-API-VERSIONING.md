# REST API versioning and deprecation policy

**Status:** SUPERSEDED by accepted [ADR-0120](../../03-architecture/DECISIONS.md#adr-0120--version-public-rest-api-under-apiv1). Historical proposal; it is no longer the active decision record.

## Context

Kevin must select route strategy, aliases, retirement date rule, API contract version versus build version, client rollout guarantees, and whether health/hubs remain unversioned. No public route changes are approved by this draft.

## Original proposal (historical)

Prefer URL path versioning such as /api/v1 for public REST because it is visible, cacheable, and easy to document. Keep temporary old aliases until all known clients migrate; retire only after an owner-approved interval and usage evidence. Keep OpenAPI documents separated by contract version. Keep health and SignalR outside REST versioning unless explicitly decided.

## Proposed direction

Header versioning hides compatibility in request metadata; query versioning has cache and contract clarity costs. Running parallel endpoint sets can duplicate mappings, so use one OpenAPI generator and one UI integration.

## Alternatives

Changing paths breaks mobile binaries and external callers. Alias retirement must account for app-store upgrade lag. Separate API contract version from assembly/build semver.

## Consequences and scope limits

No versioning package was selected. Built-in .NET OpenAPI supports named documents; Swagger UI remains a separate decision and was not added by ADR-0120.

## Dependencies and licensing

https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0; ../RECOMMENDATIONS-VERIFICATION.md#r4--multi-client-contract

## References

undefined



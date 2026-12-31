# Realtime contract and background work

Describes the code as of 2026-12-30 (T-702, T-304). Source files are authoritative. This document does not change behavior.

## SignalR hubs

All hubs require an authenticated cookie session. Group and Event identifiers sent by a client are checked server-side.

| Hub | Client calls | Server events | Authorization |
|---|---|---|---|
| `/hubs/group` | `JoinGroup(groupId)`, `LeaveGroup(groupId)` | `GroupChanged { groupId, scope }`; `PresenceUpdate` on membership revocation | Group membership, checked before and after registration |
| `/hubs/notifications` | none | `NotificationCreated { kind, groupId }` | Connection joins only its own user channel |
| `/hubs/practiceroom` | `JoinRoom(eventId)`, `LeaveRoom(eventId)`, `BroadcastPosition(request)` | `PresenceUpdate`, `PositionUpdate` | Event participant; broadcasting requires conductor permission |

`BroadcastPosition` rejects negative positions, silently drops messages over the throttle, and never carries audio. The last writer wins.

Compatibility rule: treat method names, event names and payload fields as public contract. Add fields; do not rename or remove them while a released client uses them.

**Limit:** room state and the group connection registry live in process memory. Running more than one API instance requires a backplane and shared room state first.

## Background workers

| Worker | Cadence | State | On restart | Multiple instances |
|---|---|---|---|---|
| `DigitizeJobQueue` | On enqueue; 2 concurrent, capacity 16 | Queue and job store in memory (ADR-0032) | In-flight jobs are lost; the user must retry | Each instance only sees its own jobs |
| `GroupPurgeReplayWorker` | Every 6 h; 1 min after a failure | Database and purge ledger | Runs again at start | No worker lease; relies on the per-Group operation lock. Not verified under two instances |
| `BillingWorker` (Stripe only) | Every 1 min; full refresh every 15 min | Database inbox and reward rows | Unprocessed events are retried (max 10 attempts) | Not verified; verify idempotency before scaling out |

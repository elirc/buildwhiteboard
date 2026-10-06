# 16. Multiple server processes (design)

**Motivating facts.** Each process loads every record into its own `entries` map once, at startup (`server/store.js:28-44`), and never re-reads the directory. `checkVersion` compares against that in-memory record (`:19-22`). `persist` writes a whole snapshot from in-memory state (`:100-102`, `:108-115`). Rooms and presence are per process (`server/index.js:80`).

## What goes wrong if two processes share `DATA_DIR`

- **Metadata:** both processes hold `version: 1`. P1 accepts a rename (writes version 2); P2, still at version 1 in memory, also accepts a rename with `version: 1` and overwrites the file. Two winners.
- **Content:** a client on P1 and a client on P2 never see each other's edits (separate rooms), and each write replaces the file with that process's snapshot. The last writer's snapshot wins; the other edits are gone from disk.
- **Deletion:** P1 writes a tombstone; P2 keeps accepting edits and its next write replaces the tombstone with live content — a resurrected document.
- **Presence:** each process sees only its own sockets.

## Possible authorities

| Strategy | Who serialises writes | What else is needed |
| --- | --- | --- |
| one process per document (sticky routing by id) | that process | routing layer; handover on restart |
| shared database with conditional updates | the database | content stored as updates or snapshots with a version predicate |
| broker (pub/sub) for fan-out + database for state | database; broker for broadcast | presence via the broker with expiry |

## Exercises

**BW-16A — failure schedules.** *Goal:* write the three schedules above step by step.
*Check:* each step names the line that makes it possible (`server/store.js:21` for the stale version, `:102` for the snapshot overwrite, `:28-44` for "loaded once").

**BW-16B — choose and test.** *Goal:* pick one strategy and outline a two-process test.
*Check:* the test starts two `createCollaborationServer` instances on **one** directory (the factory already accepts `dataDir`, `server/index.js:70-79`) and asserts one-winner rename, no lost content, and no resurrection — and would fail against today's code. Compare with [review-06](review-06-command-ownership-and-multiple-writers.md).

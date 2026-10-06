# 21. Crash windows (design)

**Motivating facts.** A changed update goes: candidate → `writeFileSync(tmp)` → `renameSync(tmp, <id>.json)` → `Y.applyUpdate(live)` → `return true` → broadcast (`server/store.js:100-105`, `server/index.js:217-220`). No `fsync` is called on the file or the directory.

## Five places the process can die

| # | After | On disk after restart | Peers saw it? | Sender learns? |
| --- | --- | --- | --- | --- |
| 1 | candidate built, before write | old state | no | socket drops; unknown |
| 2 | temp file written, before rename | old state + orphan `.<id>-<uuid>.tmp` (ignored by the loader, `server/store.js:31`; never cleaned up) | no | unknown |
| 3 | rename done, before live apply | **new** state | no | unknown |
| 4 | live applied, before broadcast | new state | no | unknown |
| 5 | broadcast sent | new state | yes | still no ack |

Case 3 is the interesting one: the edit is durable (modulo OS caching) though nobody saw it; peers receive it on their next sync after restart. A client that assumes "connection lost = edit lost" is wrong here, and a client that resends is fine because Yjs updates are idempotent.

"Durable" in this code means "survived a process crash on a healthy OS". Surviving power loss would need `fsync` of the temp file before rename and of the directory after — and evidence on the target filesystem.

## Exercises

**BW-21A — the table.** *Goal:* rebuild the table from the source.
*Check:* each row cites the line it stops after; row 2 notes the orphan temp file is ignored by `endsWith('.json')`.

**BW-21B — a written contract.** *Goal:* one paragraph a team could put in its README: failure model, what "saved" means, what is excluded.
*Check:* the paragraph mentions process crash vs power loss explicitly, and claims nothing about power loss unless it adds `fsync`. Compare with [review-08](review-08-durability-and-protocol-evolution.md).

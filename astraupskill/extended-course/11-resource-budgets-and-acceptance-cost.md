# 11. Resource budgets and acceptance cost

## The limits that exist

| Limit | Value | Unit | Where | Does not bound |
| --- | --- | --- | --- | --- |
| HTTP body | 16 KiB | received bytes | `server/index.js:31` | number of requests |
| WebSocket message | 1 MiB | frame payload | `server/index.js:172` (`maxPayload`) | messages per second, connections |
| Document state | 8 MiB default | encoded Yjs state | `server/store.js:25`, checked at `:97` and on load at `:40` | CPU spent re-encoding it on every edit |
| Title | 100 | UTF-16 code units after trim | `server/store.js:15` | — |
| Presence entries | 10 | per awareness message | `server/index.js:226` | awareness messages per second |
| Presence name | 50 | UTF-16 code units | `server/index.js:238` | — |
| Import | 256 KiB | file bytes, client-side only | `client/src/App.tsx:275` | anything sent by a non-browser client |

There is no limit on documents per server, sockets per room, total connections, or send-buffer size per peer (`send`, `server/index.js:66-68`, only checks `readyState`).

## Every edit costs the whole document

For one changed update, `applyUpdate` (`server/store.js:90-107`) encodes the live state twice, builds a candidate doc from it, applies the update, encodes the candidate, base64-encodes it, writes the whole record, renames it, and applies the update to the live doc. All of it is synchronous on the event loop. A one-character edit to a large document therefore costs roughly O(document size) CPU and disk, and blocks every other room while it runs.

## Two different populations

- **Stored:** every `.json` (including tombstones) is loaded into a `Y.Doc` at startup (`server/store.js:31-44`) and stays in memory. Memory grows with the number of documents ever created.
- **Active:** `rooms` (`server/index.js:80`) holds only documents with a connected socket. Broadcast cost grows with sockets per room.

## Exercises

**BW-11A — budget table.** *Goal:* reproduce the table above from the source with the "does not bound" column.
*Check:* every row cites the same line; you list at least the four unbounded quantities named under the table.

**BW-11B — a measurement plan (design).** *Goal:* plan a local benchmark that separates document size from peer count.
*Check:* the plan uses a fresh `DATA_DIR`; measures acceptance time for at least three state sizes and two peer counts; asserts final text and file contents after each run (a faster run that skipped a write fails); and records Node version and machine. Compare with the rubric in [review-05](review-05-envelopes-budgets-and-tests.md).

# 03. Metadata conflicts and tombstones

Content merges; metadata does not. Title and deletion use an expected version.

## Version checks

`checkVersion` (`server/store.js:19-22`):

- not a positive safe integer → **400** "A positive metadata version is required." (malformed request)
- differs from the stored version → **409** "Document metadata changed. Refresh and retry." (stale precondition)

`rename` (`server/store.js:77-82`) has no "same title" shortcut: renaming to the current title with the current version still writes a new record with `version + 1`. A persist failure leaves `entry.record` untouched because the assignment comes after `persist`.

The client's `rename` catch (`client/src/App.tsx:217-221`) runs for **any** failure — 409, 400, 500, or a network error — shows the message, and reloads `current`. The proposed title stays in the input. Because `request` throws a plain `Error` (`client/src/App.tsx:42-45`), the client cannot tell a conflict from an outage without parsing the message.

## Tombstones

`delete` (`server/store.js:83-89`) checks the version, then persists `{ ...record, deleted: true, version: version + 1, update: <empty Yjs state> }`. It does not unlink the file or remove the map entry, and it does not destroy the live `Y.Doc` (which still holds the old text in memory until shutdown). Every public path goes through `require`, which 404s a deleted record (`server/store.js:57`), so the stale in-memory text is unreachable.

Consequences:

| Action after delete | Result | Where |
| --- | --- | --- |
| `GET /api/documents/:id` | 404 | `server/store.js:57` |
| list | hidden | `server/store.js:61` |
| `POST` same id | 409 "This document ID was deleted." | `server/store.js:68` |
| `DELETE` again with the old version | 404 (fails in `require` before `checkVersion`) | `server/store.js:84` |
| WebSocket reconnect | upgrade refused with 404 | `server/index.js:179-185` |
| restart | tombstone loads with empty state; still 404 | `server/store.js:30-44` |

The open sockets in the room are closed with 4004 by the HTTP handler after the store call (`server/index.js:155-157`).

## Exercises

**BW-03A — four rename requests.** *Goal:* predict status, title, version, and whether the file changes for: `version: "1"` (a string), `version: 0`, a stale `version`, and the current version with the same title.
*Check:* `"1"` and `0` → 400, file unchanged; stale → 409, file unchanged; same title + current version → 200, version incremented, file rewritten. Confirm against `server/store.js:19-21` and `:77-81`. (`body` accepts the string `"1"` because it only checks key names, `server/index.js:46-52`.)

**BW-03B — offline client after delete (needs install).** *Goal:* see the tombstone protect a reconnect. Read the test `deleting an active room closes clients and refuses their reconnection` (`server/test/documents.test.js:113-118`).
*Check:* it asserts close code 4004 and then an HTTP 404 on the upgrade (`unexpected-response`), which comes from `store.require(id)` at `server/index.js:179` throwing a 404 `DocumentError` that the `catch` turns into the raw `HTTP/1.1 404 Rejected` line at `:183-185`. `npm.cmd run test:server` passes.

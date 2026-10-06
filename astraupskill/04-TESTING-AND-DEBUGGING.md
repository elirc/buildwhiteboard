# Testing and debugging

## The three suites

| Suite | Command | Cases | Needs |
| --- | --- | --- | --- |
| Server | `npm.cmd run test:server` (`node --test test/*.test.js` in `server/`) | 17 | `npm ci --prefix server` |
| Browser | `npm.cmd run test:e2e` | 8 | all three installs + `npx.cmd playwright install chromium` |
| Teaching model | `node --test astraupskill/extended-course/labs/acceptance-model.test.cjs` | 5 | nothing |

`npm.cmd run verify` runs server tests, client lint, client build (`tsc -b && vite build`), then browser tests. CI (`.github/workflows/ci.yml`) runs the same on Node 24.

## How the server fixture works

`fixture` (`server/test/documents.test.js:20-45`) creates a fresh `mkdtemp` directory, starts a server on port 0 with a silent logger, and gives the test `api()` (fetch to `/api/documents…`) and `connect()` (a real `WebsocketProvider` using the `ws` package, waits until `synced`). In `finally` it closes every client and server and deletes the directory — after asserting the path really is a `whiteboard-test-*` folder under the OS temp dir. `start()` can be called again on the same directory to simulate a restart.

## What the 17 server tests cover

| Area | Tests (by name) |
| --- | --- |
| Create/open | `create returns a readable Location and repeated join preserves title` |
| Input validation | `validation rejects traversal blank titles malformed JSON and unexpected fields`; `metadata request size and origin rules are enforced` (415, 413, 403, 200); `UTF-8 titles survive request chunks split inside a character` |
| Versions | `competing metadata updates have one winner and stale delete conflicts` |
| Tombstones | `deletion persists a tombstone and its ID cannot be recreated`; `deleting an active room closes clients and refuses their reconnection` (4004, then 404 on upgrade) |
| Metadata write failure | `failed metadata write preserves version title and saved bytes` (stubbed `persist`); `real rename failure leaves disk record intact and cleans temporary file` (a directory squats on `notes.json`) |
| Sync | `two real WebSocket clients sync bidirectionally and isolate another room`; `simultaneous Yjs inserts converge without losing either edit` |
| Content write failure | `failed persistence prevents update broadcast and live server mutation` (1011, peer unchanged, bytes unchanged) |
| Limits | `oversized and invalid Yjs updates preserve stored state` (413, 400, `maxStateBytes: 100`) |
| Restart | `accepted collaborative state survives server recreation`; `corrupt stored JSON stops startup without rewriting the file`; `production entrypoint loads accepted state in a separate process` |
| Presence | `presence is removed after a client disconnects` |

The convergence tests assert on the **other** peer's text, and the isolation test checks that a third room stays empty — stronger than "a socket opened":

```js
a.text.insert(0, 'Hello'); await until(() => b.text.toString() === 'Hello');
b.text.insert(5, ' world'); await until(() => a.text.toString() === 'Hello world'); assert.equal(separate.text.toString(), '');
```

## What is not covered

- No test sends a hand-built WebSocket frame, so the 1003 (text frame), trailing-data, and >10-presence-entries branches in `index.js:194-196`, `:206-207`, `:226-227` are untested.
- No test exercises the presence ownership rejection (`:252-253`) — only that presence appears and disappears.
- No client unit tests; `replaceText` and `importFile`'s session check are covered only through the browser.
- Nothing measures performance or concurrency across processes.

## Debugging by boundary

| Symptom | Look at | Likely cause |
| --- | --- | --- |
| Browser stuck on "Connecting" / "Unavailable" | Network tab: `POST /api/documents` | server not running, wrong `VITE_SYNC_URL`, or 403 because the page's origin is not in `ALLOWED_ORIGINS` |
| "Reconnecting" loop | server log, WebSocket close code | 1008 = rejected message (bad presence profile, unknown type); 1011 = persistence failed (look for "Collaboration update failed" in the server log) |
| Edit visible locally but not in the other tab | close code 1011 on the sender | disk write failed; the peer and server never applied it |
| Rename shows "Document metadata changed. Refresh and retry." | `PATCH` response 409 | someone renamed or deleted first; the client already reloaded the version |
| Server refuses to start: "Stored documents could not be loaded" | the message names the reason | one invalid `.json` in the data dir; it was not modified — fix or move that file |
| Presence user disconnected unexpectedly | close 1008 | the reason sent is always the generic "Invalid or unavailable document" (`index.js:284-287`); the specific `DocumentError` text (for example "Presence ID belongs to another connection") is not sent or logged, so add a temporary log in the `catch` to see it |

Use a dedicated `DATA_DIR` for any failure experiment, never `server/data`.

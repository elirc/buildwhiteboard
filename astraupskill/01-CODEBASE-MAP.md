# Codebase map

## Files that matter

| File | Lines | Owns |
| --- | --- | --- |
| `server/store.js` | 117 | `DocumentStore`: loading and validating JSON records, create/rename/delete, content acceptance, atomic file replace |
| `server/index.js` | 354 | `createCollaborationServer`: HTTP routes, CORS/origin policy, WebSocket upgrade, sync + awareness protocol, room lifecycle, shutdown |
| `client/src/App.tsx` | 488 | the whole UI: room selection, metadata commands, Yjs session lifecycle, textarea↔Y.Text bridge, presence, tools, preview |
| `server/test/documents.test.js` | 156 | 17 `node:test` cases against real HTTP, real sockets, real files |
| `tests/collaboration.spec.ts` | 155 | 8 Playwright browser scenarios |
| `playwright.config.ts` | — | starts the server on 24123 and Vite on 25173 with a test data directory |

`server/index.js` exports the factory and only starts listening when run directly (`:340-354`). Tests call `createCollaborationServer({ dataDir, logger })` and `listen(0)` for an ephemeral port, so importing the module never binds 1234 or touches `server/data`.

## Trace 1 — rename a title (HTTP)

| Step | Where | What happens |
| --- | --- | --- |
| 1 | `App.tsx:204-225` `rename` | sends `PATCH /api/documents/:id` with `{ title, version: current.version }` |
| 2 | `index.js:101-116` | origin check (403 if an `Origin` header is present and not allowed), CORS headers, `OPTIONS` → 204 |
| 3 | `index.js:117-123` | `decodeURIComponent` of the path; failure → 400 |
| 4 | `index.js:141-152` | single-segment route match, `validateId`, `body(request, ['title','version'])` |
| 5 | `index.js:24-58` `body` | byte-counted read (16 KiB cap → 413), `application/json` prefix check (415), JSON parse (400), only allowed keys (400) |
| 6 | `store.js:77-82` `rename` | `require` (404 if missing/deleted), trim/validate title, `checkVersion` (400 malformed, 409 stale), persist new record, then install it |
| 7 | `index.js:164-169` | `DocumentError` → its status and message; anything else → logged, 500 "Document storage is unavailable." |

## Trace 2 — type a character (WebSocket)

| Step | Where | What happens |
| --- | --- | --- |
| 1 | `App.tsx:441` → `edit` (`:200-203`) → `replaceText` (`:48-66`) | compute common prefix/suffix, delete + insert inside one `doc.transact` |
| 2 | `y-websocket` provider | sends an envelope `0` / `messageYjsUpdate` |
| 3 | `index.js:193-202` | text frames → close 1003; `store.require(id)` on every message |
| 4 | `index.js:215-217` | `store.applyUpdate(id, payload)` |
| 5 | `store.js:90-107` | clone live state into a candidate doc, apply the update (400 if invalid), size check (413), no-op check, **persist**, then apply to the live doc |
| 6 | `index.js:217-220` | only if `applyUpdate` returned `true`: broadcast the update to every socket in the room (the sender included) |
| 7 | `App.tsx:128-131` | each client's `shared.observe` copies Y.Text into React state |
| 8 | `index.js:281-287` | errors: a non-`DocumentError` during update acceptance → close 1011 "Document persistence failed"; everything else → 1008 |

## Room lifecycle

`roomFor` (`index.js:83-100`) creates a room lazily on the first connection, with a server-side `Awareness` whose own local state is null. On socket close (`:290-299`) the socket's presence entries are removed; when the last socket leaves, the room's awareness is destroyed and the room is dropped. The stored document is unaffected. `DELETE` closes every socket in the room with code **4004** (`:157`), which the client recognises (`App.tsx:140-149`).

## Store invariants worth memorising

- File name is `<id>.json`; ids match `^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$` (`store.js:10`), so a path cannot escape the data directory.
- Startup reads **every** `.json` file and validates format, id, title, version, timestamps, base64, size, and that the bytes are a valid Yjs update (`store.js:30-44`). One bad file aborts startup and nothing is rewritten (`:45-48`).
- Writes go to `.<id>-<uuid>.tmp` with `flag: 'wx'`, then `renameSync` over the destination; the temp file is removed in `finally` (`store.js:108-115`).
- Content updates change `update` and `updatedAt` but **not** `version` (`store.js:100`). Version counts metadata changes only.

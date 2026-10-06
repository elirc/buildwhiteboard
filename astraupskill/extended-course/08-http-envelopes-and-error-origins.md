# 08. HTTP envelopes and error origins

A metadata command passes these gates in order (`server/index.js:101-169`). The first failing gate decides the status, so a fixture with several defects only tests the first.

| # | Gate | Line | Failure |
| --- | --- | --- | --- |
| 1 | `Origin` present and not allowed | `:102-105` | 403 (no `Origin` header → allowed) |
| 2 | `OPTIONS` | `:112-116` | 204, no routing |
| 3 | `decodeURIComponent(pathname)` | `:118-123` | 400 "Invalid URL." |
| 4 | route match (`/health`, `/api/documents`, `/api/documents/<one segment>`) | `:124-162` | 404 "Route not found." (no 405 for wrong methods) |
| 5 | `validateId` on the path segment | `:143` | 400 |
| 6 | body: > 16 KiB received | `:31`, `:37` | 413 (after the whole body has been read) |
| 7 | `Content-Type` does not start with `application/json` | `:38-39` | 415 (a prefix check, not a media-type parser) |
| 8 | JSON parse of the concatenated bytes | `:40-45` | 400 "Malformed JSON." |
| 9 | non-object, array, or a key outside the allowed list | `:46-52` | 400 "Unexpected request fields." |
| 10 | store validation (`validateId`, `validateTitle`, `checkVersion`) | `server/store.js:9-22` | 400 / 409 / 404 |
| 11 | anything else thrown | `:164-169` | 500 "Document storage is unavailable." + `logger` |

Notes:

- The body is decoded **after** all chunks are concatenated, so a UTF-8 character split across chunks survives (test `UTF-8 titles survive request chunks split inside a character`).
- The allowed-keys check does not require any key. `POST {}` passes gate 9 and fails at `validateId(undefined)` → 400.
- `POST` with only `id` uses the id as the title (`:135`).
- `server.requestTimeout = 15_000` (`:171`) is Node's limit for receiving the request; it does not interrupt synchronous store work.
- Unexpected errors never echo internals to the client; the detail goes only to `logger`.

## Exercises

**BW-08A — rejection ladder.** *Goal:* start from one `POST /api/documents` that has a disallowed `Origin`, a 20 KB body, `Content-Type: text/plain`, invalid JSON, and an extra key. Remove one defect at a time and record each status.
*Check:* 403 → 413 → 415 → 400 (malformed) → 400 (unexpected fields) → 201. With the server running locally, you can confirm each step with `curl.exe -i` against `http://127.0.0.1:1234/api/documents`.

**BW-08B — three "sizes" (needs install).** *Goal:* tell apart the 16 KiB body cap, the 100-character title rule, and the 8 MiB state cap.
*Check:* point to the tests that exercise each: `metadata request size and origin rules are enforced` (20 000-char title → 413 from the body cap, not the title rule), `validation rejects traversal blank titles…` (blank title → 400), and `oversized and invalid Yjs updates preserve stored state` (`maxStateBytes: 100` → 413). Then say which rule a 101-character title within a small body hits (`validateTitle`, `server/store.js:15`).

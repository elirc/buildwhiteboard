# Review 06 — chapters 13-16

## BW-13A

| Request | Status | Title afterwards | File written |
| --- | --- | --- | --- |
| absent id | 201 | requested (or id) | yes |
| same id again | 200 | stored | no |
| same id, different valid title | 200 | stored (request ignored) | no |
| same id, blank title | 400 | stored | no |
| tombstoned id | 409 | — | no |

## BW-13B

A good message: "This document is no longer available (it may already have been deleted)." Do not say "Deletion failed" — the first attempt may well have succeeded. If the product needs certainty, that requires a receipt (chapter 22).

## BW-14A rubric

- Readers: list, get, open, sync-read, presence; **sync-write rejected per message**, not just at upgrade.
- Editors: plus sync-write and rename.
- Owners: plus delete and membership changes.
- Non-members: same answer (404 or 403) on HTTP and upgrade; `list` omits the document; create-or-open of an existing id behaves like "not found", not "open".

## BW-14B rubric

Symmetric tests (A↛B and B↛A), positive grant test, upgrade tested as well as HTTP, and a sentence saying a test-injected principal does not prove real authentication.

## BW-15A rubric

One commit point for revocation; re-check at message handling (next to `store.require(id)`, `server/index.js:200`) gives a precise boundary; the revoked client gets a distinct close code; already-accepted edits stay; the client offers export of unaccepted local text.

## BW-15B rubric

Four states with distinct triggers (4004, revoked code, reader downgrade message, plain disconnect); only "transient disconnect" auto-reconnects; late events are ignored via the session guard.

## BW-16A

1. Stale version: P1 and P2 both hold v1 in memory (loaded once, `server/store.js:28-44`); both pass `checkVersion` (`:21`) for `version: 1`; both write; last write wins.
2. Lost content: P1 and P2 each persist snapshots of their own live doc (`:102`); the later snapshot lacks the other's edits.
3. Resurrection: P1 writes a tombstone; P2's next content write persists `{ ...entry.record }` from P2's memory, which still says `deleted: false`.

## BW-16B rubric

The test must use two server instances on one directory and fail today. A passing design names a single authority for each of: metadata version, content acceptance, deletion, and presence.

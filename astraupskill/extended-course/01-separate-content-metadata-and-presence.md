# 01. Separate content, metadata, and presence

One screen shows three kinds of state with three different owners and lifetimes. Mixing them up is the root of most wrong designs in this app (for example "delete the document when the last person leaves").

| State | Identity | Changed by | Stored? | Gone when |
| --- | --- | --- | --- | --- |
| Metadata (title, version, deleted) | document id | HTTP `POST`/`PATCH`/`DELETE` (`server/index.js:128-162`) | yes, in `<id>.json` | never; deletion leaves a tombstone |
| Content (Markdown) | document id + Yjs item ids | WebSocket sync/update (`server/index.js:203-221`) | yes, base64 Yjs state in the same file (`server/store.js:100`) | never; tombstone stores an empty state (`server/store.js:86`) |
| Presence (name, colour) | awareness client id, owned by a socket | WebSocket awareness (`server/index.js:222-267`) | no | the socket closes (`server/index.js:290-299`) |
| Remembered room | browser | `localStorage` `collab-room` (`client/src/App.tsx:22-29`, `:115-119`) | in the browser only | the user clears storage |

## Facts to anchor on

- **The id is a locator, not a permission.** `validateId` (`server/store.js:9-13`) restricts characters so it is safe as a filename. Nothing checks who is asking; requests without an `Origin` header are always allowed (`server/index.js:82`).
- **`version` counts metadata changes only.** `rename` and `delete` increment it (`server/store.js:79`, `:86`); `applyUpdate` does not (`:100`). Version 3 is not "the third edit".
- **`characters` is computed, not stored.** `metadata()` reads the live Y.Text length (`server/store.js:52`) — UTF-16 code units of the current text.
- **Create is create-or-open.** An existing active id returns `created: false` and its stored title, ignoring the requested title (`server/store.js:69`); the route maps that to 200 vs 201 (`server/index.js:137`).
- **An empty room is not a deleted document.** When the last socket closes, the room object is dropped (`server/index.js:295-298`); the stored record is untouched.

## Exercises

**BW-01A — timeline.** *Goal:* predict which state changes. Two tabs open room `cedar` (title "Planning", version 1, two presence entries). Tab A types; tab B renames with version 1; tab A disconnects. For each step write the new title, version, text, presence list, and whether `cedar.json` was rewritten.
*Check:* your table shows `cedar.json` rewritten at the type step and the rename step (each calls `persist`), the version going 1 → 2 only at the rename, and presence dropping to one entry at disconnect with the file unchanged. Confirm each against the cited lines.

**BW-01B — four lifecycles.** *Goal:* tell create, re-create, last-leave, and delete apart. For each give the HTTP status or close code, the title afterwards, the file state, and whether `rooms` still has an entry.
*Check:* first create → 201; repeated create → 200 with the original title; last leave → no HTTP call, file unchanged, room removed; delete → 204, sockets closed 4004, file kept with `deleted: true`, and a later create of the same id → 409 (`server/store.js:68`).

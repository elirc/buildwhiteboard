# 13. Create-or-open and command retry

The client's Join sends `POST /api/documents { id }` (`client/src/App.tsx:104-109`) and the server either creates or opens (`server/store.js:65-76`).

## Order inside `create`

1. `validateId(id)`, then `validateTitle(title)` — **before** looking up the id. `POST { id: 'notes', title: ' ' }` is a 400 even if `notes` exists.
2. Tombstone → 409.
3. Existing active → `{ created: false }` with the **stored** title (route answers 200).
4. Otherwise build a new doc and record, `persist` (on failure destroy the doc, install nothing), install → `{ created: true }` (201, with `Location`).

## Retry behaviour, command by command

| Command | Response lost after success; client retries the same request | Result |
| --- | --- | --- |
| create-or-open | sees the active record | 200, same document, original title — safe |
| rename (`version: n`) | version is now `n + 1` | 409; the client cannot tell it was its own write without comparing titles |
| delete (`version: n`) | record is a tombstone | 404 from `require` (`server/store.js:84`), not 409 |

Create-or-open is *effect*-idempotent (one document) but not *response*-idempotent (201 then 200, and a different requested title is ignored). There is no request id or stored receipt anywhere in the server.

A "Create **new** document" button would need the opposite rule: allocate one id per user intent, reuse it across transport retries, and treat "already exists" as success only if it is the same intent.

## Exercises

**BW-13A — five creates.** *Goal:* predict status, title, and whether a file is written for: absent id; same id again; same id with a different valid title; same id with a blank title; a tombstoned id.
*Check:* 201 + write; 200, no write; 200, original title, no write; 400, no write; 409, no write. Lines: `server/store.js:66-69`, `:73`.

**BW-13B — lost delete response.** *Goal:* write what the client should show if its `DELETE` times out and the retry returns 404.
*Check:* your answer says 404 here means "already gone or never existed" and that the client cannot distinguish its own success from someone else's delete without more information; it does not show "Deletion failed". Today's client shows the error text from `request` (`client/src/App.tsx:241-244`) — note that as the gap.

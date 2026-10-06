# 09. Startup corruption and recovery ownership

The `DocumentStore` constructor (`server/store.js:25-49`) loads every `*.json` in the data directory. Any problem stops startup.

## What is validated, per file

| Check | Line |
| --- | --- |
| parses as JSON | `:32` |
| `validateId(record.id)` | `:33` |
| filename is exactly `<id>.json`, `format === 1`, id not already loaded | `:34` |
| `validateTitle(record.title)` (result not written back — a title with surrounding spaces loads unchanged) | `:35` |
| `version` positive safe integer, `deleted` boolean | `:36` |
| `createdAt`/`updatedAt` strings that `Date.parse` accepts (no ordering check) | `:37` |
| `update` matches a strict base64 regex | `:38` |
| decoded bytes ≤ `maxStateBytes` | `:39-40` |
| `Y.applyUpdate` succeeds | `:41-42` |

On any failure the constructor destroys what it loaded and throws `Stored documents could not be loaded; files were not replaced: <reason>` with the original error as `cause` (`:45-48`). It never rewrites or deletes a file. Files not ending in `.json` — including leftover `.tmp` files from `persist` — are ignored.

## The trade-off

All-or-nothing startup keeps the failure loud: one bad record means no server, rather than a server that silently hides a document. A "quarantine and continue" mode would need a visible list of unavailable records.

## Recovery is a human decision

If someone edited `notes.json` and changed its `id`, the loader cannot know whether the filename or the id is right. A safe procedure: copy the file aside, record its hash, compare with a known-good record, write a repaired **copy**, and start a server on a separate `DATA_DIR` with only that copy before replacing anything.

`store.destroy()` (`server/store.js:116`) frees memory; it does not delete files. Keep "teardown" and "delete data" separate in helpers.

## Exercises

**BW-09A — validation table.** *Goal:* for each of: malformed JSON, filename/id mismatch, `version: 0`, `updatedAt: "yesterday"`, `update: "@@@"`, an update over the size cap, and valid base64 that is not a Yjs update — name the line that rejects it.
*Check:* your lines match the table above (`:32`, `:34`, `:36`, `:37`, `:38`, `:40`, `:42`).

**BW-09B — the existing corruption test (needs install).** *Goal:* see "does not rewrite" proven.
*Check:* `corrupt stored JSON stops startup without rewriting the file` (`server/test/documents.test.js:140-143`) writes `{broken`, asserts the constructor throws `/could not be loaded/`, and asserts the file still reads `{broken`. `npm.cmd run test:server` passes. Write one more test of the same shape for a filename/id mismatch.

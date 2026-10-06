# 20. List freshness and partial success

The client holds metadata in three places: `documents` (the sidebar list), `current` (the open document), and the `title` input. They are refreshed by separate requests (`client/src/App.tsx`).

## Rename: success then refresh failure

`rename` (`:204-225`) does, inside one `try`:

1. `PATCH` → on success `setCurrent(updated)`, `setTitle`, `setNotice('Title saved.')`;
2. `await refreshDocuments()`.

If step 2 fails, the `catch` runs: it sets `error` to the refresh failure's message (for example the browser's "Failed to fetch", or "Server request failed.") and re-`GET`s the document. The rename **was** saved, the notice says "Title saved.", and an error is shown at the same time. One `try/catch` around two requests cannot report "saved, but the list is stale".

## Delete: same shape

`remove` (`:226-248`): `DELETE` succeeds → disconnect, status `Deleted`, notice; then `refreshDocuments()` fails → `catch` shows an error and `GET`s the document, which now returns 404, so `latest` is `null`. The user sees "Document deleted." and an error together.

## Out-of-order lists

`refreshDocuments` (`:88-91`) has no request ordering: if an older list response arrives after a newer one, the older list wins. Joining a room, renaming, deleting, and the Refresh button all call it.

## Exercises

**BW-20A — trace the rename case.** *Goal:* list `current`, `title`, `notice`, and `error` after a successful `PATCH` followed by a failed list refresh.
*Check:* `current` = updated metadata (version + 1), `title` = new title, `notice` = "Title saved.", `error` = the refresh failure's message — all from `:209-221`. Your write-up states that the rename was persisted.

**BW-20B — newest-wins guard.** *Goal:* design a guard so a late, older list response is ignored.
*Check:* the design uses a counter or `AbortController` captured per call in `refreshDocuments`, applies `setDocuments` only for the latest call, and describes a test that resolves two deferred list responses in reverse order. Compare with [review-07](review-07-client-boundaries.md).

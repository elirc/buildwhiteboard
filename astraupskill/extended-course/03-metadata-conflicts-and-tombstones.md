# 03. Metadata conflicts and tombstones

Concurrent text edits and concurrent title edits do not use the same reconciliation rule in this project. Yjs handles collaborative content; rename and deletion use an expected metadata version. Deletion also reserves an identity through a tombstone. This chapter examines why those choices need separate tests even though they affect the same document.

Read create, rename, delete, require, and checkVersion in [store.js](../../server/store.js). Then read the matching HTTP handlers in [index.js](../../server/index.js). Trace the client rename and remove functions in [App.tsx](../../client/src/App.tsx) only after establishing the server contract.

## Validate the token before comparing it

checkVersion requires a positive safe integer. An invalid token produces a 400 DocumentError. A well-formed token that differs from the record's version produces a 409. These failures mean different things: one is malformed input, the other is a stale precondition. A client recovery flow should not treat arbitrary invalid numbers as a normal collaboration conflict.

The rename method requires the document, validates and trims the title, then checks version. It constructs a new record with incremented version and updated timestamp, persists that candidate, and only then installs it as entry.record. A rejected stale rename does not advance the version. A failed write should not update the title in live state merely because the user clicked Save.

There is no explicit no-op branch for renaming to the already stored title. A valid call with the current version can still create a new metadata version even if the trimmed text is identical. That observation matters when designing retry behavior: a repeated command with the original expected version can conflict after the first acceptance, even though the intended title is already present.

## Two stale editors

Both tabs load Planning at version one. A renames to Roadmap with expected one, receiving version two. B submits Questions with expected one and receives conflict. The client catches the error, fetches current metadata, and updates current while preserving the proposed title for review. It does not immediately resend the proposed title as part of the catch.

Preserving a title and automatically overwriting are different actions. The user can later choose to retry using refreshed metadata, but the product should make that decision clear. If another collaborator changes the title again before the retry, another conflict is possible. A single refresh is not a permanent lock on the current version.

The current request helper throws an Error with a message for non-success responses rather than preserving a typed status object. The rename catch refreshes after any failure, not only a known 409. This can help recover metadata, but it means a proposed richer UI should first decide how it will distinguish conflict, malformed input, unavailable storage, and ambiguous network outcomes. Do not describe the existing catch as a complete typed error-state machine.

## Deletion retains an identity marker

delete checks the current version, creates an empty Y.Doc only to encode empty stored state, and constructs a record marked deleted with the next version. It persists that record before replacing entry.record. The method does not remove the entry from the map or unlink the JSON record. That retained tombstone is how create knows an id was deleted and must not be reused.

require returns 404 for deleted records. list excludes them. create finds the tombstone and returns a conflict rather than recreating a new document under the same id. These responses are consistent because ordinary reads ask whether an active document exists, while creation also asks whether the identity is reserved by history.

After successful HTTP deletion, the server closes sockets in the active room using code 4004. The client recognizes that code, marks Deleted, clears current, disconnects its provider, and refreshes the document list. Other policy or storage close codes follow different paths. A test should verify the recognized deletion code rather than assuming every connection close means deletion.

## Why clearing stored state is not instant object destruction

The tombstone record contains an empty encoded update, but delete does not immediately destroy or replace the live Y.Doc in the entry. Normal operations still call require, which rejects the deleted record, and the HTTP path closes clients. This distinction matters if you inspect internal objects directly in a test: an internal doc retaining prior text does not mean public reads still accept the document.

At restart, the stored tombstone's empty state is what gets loaded. A future secure-erasure promise would require substantially more analysis than observing empty current JSON content, including old backups, filesystem behavior, and external copies. This course's claim is identity reservation and ordinary access rejection, not certified deletion from every storage medium.

## Incident: an old client reconnects after deletion

A browser was offline when its document was deleted. It reconnects with the old id and a local Y.Doc containing old content. The upgrade path calls store.require before accepting the WebSocket, so the tombstone prevents joining. A hypothetical future feature that reuses deleted ids would need an identity generation or equivalent mechanism to avoid attaching old updates to a different new document.

The lesson is broader than this editor: deletion policy and reuse policy belong together. Removing an object from a list is not enough to decide what an old reference means. The capstone later asks you to specify recovery without weakening this boundary accidentally.

**BW-03A, eight points:** Predict invalid version, stale version, current-version same-title rename, and storage failure. Record status category, title, version, and stored bytes for each.

**BW-03B, six points:** Write the two-tab conflict trace including client refresh and retained proposed title. Explain why neither a refresh nor copying a new version constitutes accepted overwrite.

**BW-03C, six points:** Trace deletion through tombstone, list/read/create behavior, socket close, and offline-client reconnect. Propose one safe requirement for any future id-reuse feature.

Review your evidence with [storage and metadata answers](review-01-storage-and-metadata.md), then study [connection ownership](04-room-lifetimes-and-presence.md).

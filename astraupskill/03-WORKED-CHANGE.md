# Worked changes: restore startup, then make persistence authoritative

The first reproduction was simply starting `server/index.js`. Node reported that `require` was undefined because the package declares `type: module`. Changing a file extension alone would not have completed the repair: the old code also depended on an internal server-helper import that the installed `y-websocket` client package did not expose. The delivered entrypoint uses explicit ES-module imports and the installed sync/awareness protocol APIs.

The server factory separates construction from listening. Tests can import it, choose an ephemeral port, provide a temporary data directory, and close the exact resources they created. Running the file directly still starts the application. This small separation is useful in CRUD services because an import should not unexpectedly launch a production listener or touch a user's dataset.

The persistence change establishes a specific order of operations:

```text
decode incoming collaborative update
copy current Yjs state into a candidate document
apply and validate the candidate update
encode and persist the candidate record
apply the update to the live server document
broadcast the accepted update to connected peers
```

The failed-persistence test deliberately throws from the write boundary. The sender's local document already contains its attempted edit, but the server's live document, another client, and the saved bytes remain unchanged. This is more meaningful than asserting only that an exception occurred. A second test forces a real rename failure by placing a nonempty directory at the destination path inside a temporary fixture, then verifies preservation and cleanup.

Metadata gets an ordinary optimistic-concurrency contract. Rename and delete require the version returned by a metadata read. The store checks the expected value before writing, and increments the metadata version after accepted changes. Two concurrent rename requests using the same version produce one 200 response and one 409 response. Collaborative content edits use Yjs instead of incrementing this metadata version for every keystroke.

Deletion persists a tombstone before closing active room connections. Reads and joins then reject the deleted ID. This prevents stale clients from recreating the room after reconnecting. The file keeps lifecycle metadata with an empty persisted Yjs state; active in-memory objects are released through normal server shutdown/room cleanup rather than being treated as a user-visible restore feature.

A real integration test exposed another subtle defect during implementation: standard providers forward received awareness updates. Rejecting every update mentioning another connection's client ID disconnected legitimate peers. The server now ignores older or already-known state before evaluating ownership of a genuinely new state. Presence appears in both clients and disappears after disconnection in the passing test.

On the client, one controlled textarea path replaces the old combination of a native input listener, React onChange, and a timer guard. The old guard could skip a real input event while a remote update flag was still set. The current handler applies a bounded text difference in one Yjs transaction, and the observer updates React state. This does not solve every cursor or IME interaction; those remain explicit exercises. Read the [tests](../server/test/documents.test.js) and [browser scenarios](../tests/collaboration.spec.ts) to see which outcomes are actually verified.

# 02. Persist before live state and broadcast

A collaborative server can converge perfectly while losing accepted work on restart. It can also save rejected work by mutating the live document before checking whether persistence succeeds. BuildWhiteboard's applyUpdate method makes these failure boundaries explicit by using a candidate Y.Doc. This chapter follows that candidate through validation, storage, and publication.

Read [DocumentStore.applyUpdate and persist](../../server/store.js), then the sync-update branch in [server/index.js](../../server/index.js). Your deliverable is an event ledger showing which effects have happened when an error occurs. A single label such as save failed is too coarse for this path.

## The candidate starts from accepted state

applyUpdate first requires a live, nondeleted document. It creates a fresh Y.Doc and applies an encoded copy of the current live document into that candidate. It then attempts the incoming update on the candidate. An invalid incoming collaborative update becomes a DocumentError with status 400 in this method's inner catch.

After applying the candidate update, the method encodes the candidate's complete state and checks its size against maxStateBytes. The default is eight mebibytes. This is a limit on encoded resulting document state, not on Markdown character count or the incoming WebSocket payload alone. The WebSocket server has its own one-mebibyte maxPayload setting. Both boundaries matter, and one cannot substitute for the other.

The method encodes the previous live state and compares bytes. If they are equal, it returns false without persisting or broadcasting through the server's conditional branch. This is the inspected implementation's no-change test. Do not generalize it into a claim that every semantically equivalent Yjs history always has identical bytes; that would require deeper protocol evidence.

## Acceptance has a visible order

For a changed candidate, the store creates a new record with encoded state and updatedAt. It calls persist before applying the incoming update to the live document and replacing entry.record. Only when applyUpdate returns true does the server construct and broadcast a sync update to room sockets.

Write this order as candidate, size check, persistence, live application, record replacement, broadcast. A failure at persistence prevents later live mutation and ordinary broadcast on this path. The sender may already have the edit in its local document, because the browser applied its own Y.Text operation before sending. The guarantee therefore concerns accepted server state and peers, not retroactive removal of local speculative text.

A failure after the file has been replaced but before all peers receive the message is a different outcome. The new state may survive restart even though a client has not observed it. A retry or reconnect strategy must tolerate that ambiguity. Treating every disconnection as proof that storage did not change would be as wrong as treating every local edit as already durable.

## Understand what temporary rename establishes

persist constructs a destination from validated id and a temporary sibling filename containing a random UUID. It writes the temporary file with exclusive creation, then renames it to the destination. Finally it removes the temporary file if it still exists. This prevents exposing a partially serialized destination during the ordinary write/replace path and cleans up an unsuccessful temporary write artifact when possible.

The code does not explicitly fsync the file or directory. It does not coordinate multiple server processes writing the same document directory. A temporary rename should therefore not be described as a universal power-loss durability or cross-process serialization guarantee. The existing design is a local persistence strategy whose exact environmental guarantees need appropriately scoped evidence.

The finally cleanup can itself fail under hostile filesystem conditions. A thorough incident plan records both the primary operation and cleanup outcome rather than assuming no temporary file can ever remain. The normal failure test can establish the ordinary case without proving every operating-system failure mode.

## A meaningful injected failure

Use the existing [server tests](../../server/test/documents.test.js) as a reading reference. The named test for failed persistence checks broadcast and live server mutation, while another tests a real rename failure and saved bytes. These boundaries are complementary: replacing persist with a throwing fake isolates acceptance ordering, while an actual filesystem failure exercises the adapter's behavior.

For an independent practice fixture, capture server text, the exact stored record bytes, and a peer's update observation before the attempted edit. Cause persistence to reject. Assert all three retained their previous accepted state. Also record the sender's local text separately; it may contain the unaccepted edit. A test that inspects only the sender can misleadingly conclude the server accepted the change.

Cleanup belongs in finally and must target only the fixture's fresh temporary directory. Never point a failure experiment at the application's default server/data directory. A deterministic synthetic fixture needs only a few characters to expose the ordering; a huge real document adds risk without improving the proof.

## Why an asynchronous rewrite needs a queue

A proposed replacement of synchronous file writes with asynchronous storage changes scheduling. If two updates both clone the same live state before either persistence completes, naive independent completions can publish snapshots in an order that does not preserve both accepted changes. Yjs merging helps combine content, but the application still needs to define when and where each accepted state is stored.

One proposal is a per-document acceptance queue, with explicit behavior for rejection and deletion while work waits. Another delegates transactional ordering to a repository. Either needs tests for two updates, an update racing rename or deletion, and a failed first write followed by another operation. Merely adding async keywords does not establish these contracts.

**BW-02A, eight points:** Draw the acceptance ledger for unchanged update, invalid update, oversized resulting state, persistence failure, and successful changed update. Mark which cases can reach live mutation and broadcast.

**BW-02B, six points:** Design the three-observation failure fixture: live server text, stored bytes, and peer observation. Explain why sender text is a separate fourth observation rather than the server authority.

**BW-02C, six points:** Propose an asynchronous storage queue and one deterministic schedule that breaks an unqueued rewrite. State the limits of file rename evidence and avoid promising power-loss durability without further work.

Use [review one](review-01-storage-and-metadata.md) after predicting the outcomes. Continue with [metadata conflicts and tombstones](03-metadata-conflicts-and-tombstones.md).

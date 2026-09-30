# Practice ladder toward a durable multi-user CRUD service

These exercises extend the delivered local lab. They are proposals, not existing guarantees. Start with a behavior contract, write a failing test, implement one coherent change, and describe its limit before adding the next feature. Keep the original document files out of failure-injection experiments.

## 1. Show a useful metadata conflict comparison

When a title rename conflicts, display the latest server title beside the user's proposed title. Offer an explicit retry or discard action. Two tabs should read version 1; tab A saves, tab B conflicts, and tab B can inspect both values before deciding. Do not automatically overwrite the winner just because a refreshed version is now available. Preserve the user's draft if refreshing metadata also fails.

## 2. Add an acknowledged persistence status

Define a server acknowledgment that identifies accepted collaborative state or an application-level revision after persistence succeeds. Distinguish connected, synchronized, pending local edits, and durably acknowledged state in the UI. A lost acknowledgment must not duplicate content on retry. Test a server write failure and a response lost after a successful write. Do not equate receiving a sync step 2 message with proof that a later local edit is on disk.

## 3. Improve editor selection and composition behavior

*Why the callback form.* Find-and-replace must call `text.replace(search, () => replacement)` (or `split(search).join(replacement)`), never `text.replace(search, replacement)`: with a string replacement, JavaScript interprets `$&` (the match), `$1`, `` $` `` and `$'` inside it. A user replacing `foo` with `$&bar` would get `foobar` instead of the literal `$&bar`. Add this browser scenario to `tests/collaboration.spec.ts` as part of this ticket: type `foo foo`, search `foo`, replace with `$&x`, click replace, and expect the document text to be exactly `$&x $&x`.


Use Yjs relative positions or an appropriate editor binding to preserve selection around remote inserts. Test two clients editing near the same cursor, selection replacement, emoji, multiline input, and composition events. The current prefix/suffix diff is a useful small example, but it does not establish robust IME or cursor semantics. Keep the text model authoritative and avoid adding another independent DOM input listener.

## 4. Move document storage behind a durable repository

Replace synchronous whole-state file writes with a designed persistence strategy. Consider snapshots plus an update log, compaction, bounded history, and recovery after interruption. Define which operation publishes accepted state and when compaction can remove old updates. Test restart after a partially completed compaction. Merely changing `writeFileSync` to an unawaited async write would weaken the existing acceptance order.

## 5. Add authenticated ownership and sharing

Acceptance criteria (this ticket is the one that turns the project into the target stack, so it gets the same precision as tickets 1 and 2):

1. The owner of a document is derived from the session on the server (`req.session.userId` or a verified token), never from the request body or the room name.
2. `GET /api/documents/:id` for a known id by a non-member answers **404**, not 403: a caller must not learn that a document exists. Members get 200; the owner can add members with `POST /api/documents/:id/members`.
3. The WebSocket join is authorized the same way: a socket for a room the user is not a member of is closed before sync step 1 runs.
4. A server test proves isolation: create a document as user A, attempt `GET` and the socket join as user B, assert 404 and a closed socket, then add B as a member and assert both succeed. A second test proves A cannot read B's document either (symmetry).
5. The existing `documents.test.js` cases still pass with a default test session.


Introduce users and document membership. Apply authorization to list, create, read, rename, delete, WebSocket upgrade, and subsequent content/presence handling as required by your revocation policy. A room ID is not a secret or an access-control mechanism. Test an unauthorized user who knows another document's ID, and a connected collaborator whose access is revoked. Origin allowlists and display names do not supply authentication.

## 6. Support multiple server processes deliberately

Choose where document authority lives and how processes coordinate updates, metadata versions, tombstones, and presence. Two independent in-memory maps writing the same JSON directory are not a shared transactional repository. Add tests where different processes receive competing rename requests and collaborative updates. Explain whether a database, broker, leader assignment, or another mechanism owns each consistency boundary.

## 7. Add lifecycle and operational controls

Design tombstone retention, export before deletion, document-size policy, and recovery tooling. If IDs may eventually be reused, introduce a generation identifier so old clients cannot attach stale content to a new document. Add metrics for rejected writes and persistence latency without logging document contents or user text. Demonstrate a corrupt-record recovery flow that preserves the original and produces a reviewable recovered copy rather than silently discarding it.

A mid-level review should trace one accepted edit and one rejected edit through browser state, transport, validation, persistence, broadcast, and acknowledgment. Include evidence from real adapters and explain what remains uncertain.

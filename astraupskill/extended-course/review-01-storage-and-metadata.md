# Review 01. Storage, metadata, and identity lifetimes

Attempt the first three chapters before using these worked answers. Each section begins with a hint you can apply without reading the complete solution. Keep the distinction between source inspection, a pure model, an executed adapter test, and a browser observation. They are different kinds of evidence even when they support the same explanation.

## BW-01A: three authorities

Hint: ask whether disconnecting should erase the value in each column.

Content is the Yjs document state, accepted through the store's persistence path and exchanged through sync messages. Metadata is the document record's title, version, and lifecycle state, changed by HTTP commands. Presence is the room's awareness state associated with connection ownership. Disconnect can remove presence without removing stored content or title.

In the worked timeline, text changes do not increment metadata version. A successful title rename advances that version. The first person's departure removes their awareness state; it does not delete their accepted text. Award four points for the category map and four for a timeline that keeps those effects separate. A universal version column loses information and should not receive full credit.

A protocol client id is also not a durable edit sequence. It identifies a participant within the collaboration protocol's relevant lifetime. The server's ownership map does not turn it into a receipt for every character that participant ever produced. A response should name the evidence needed to connect a particular edit to a particular acceptance event.

## BW-01B: opening, leaving, and deleting

Hint: distinguish the store's entries map from the server's active rooms map.

First create persists a new record and returns created true; the adapter sends 201. Repeated create of an active id returns created false and the existing metadata, preserving its title; the adapter sends 200. Last-client disconnect destroys awareness and removes the active room, while the store retains the active document. Delete persists a tombstone, makes ordinary reads unavailable, reserves the id against recreation, and closes active clients through the HTTP path.

Award two points for create/open distinction, two for disconnect, and two for deletion. A statement that the room was removed is ambiguous unless it identifies which map or stored record is meant. The same noun can describe a transient network container and a persistent document identity.

## BW-01C: Live is a connection observation

Hint: find the provider event that sets the status string.

The client sets Live when the provider reports a synchronized state. That is useful for deciding when ordinary editing can proceed, but it is not an acknowledgment of every later local edit's disk acceptance. The UI explicitly warns about this limit. A per-edit saved indicator would need an identity for covered work, an acceptance event after persistence, and a way to distinguish newer pending changes.

Award three points for the current event and three for a coherent additional-evidence list. A proposal based only on metadata version fails because applyUpdate does not advance that field. A proposal based on a short delay also fails: elapsed time is not proof that a write succeeded.

## BW-02A: the candidate ledger

Hint: put persistence before live application in every row, then stop each failure row at its rejecting boundary.

An unchanged encoded state returns false before persistence and the server does not enter its broadcast branch. Invalid incoming update application rejects before a record candidate is stored. Oversized resulting state rejects after candidate encoding but before persistence. A persistence failure prevents the subsequent live application and ordinary broadcast. A successful changed update persists, applies to live state, replaces the record, returns true, and reaches broadcast.

Award one point for each row and three for correct ordering. The sender's local state may differ during failure because it already applied its own edit. A strong ledger includes that observation without calling it accepted server state. A candidate doc is destroyed in finally, so resource cleanup is part of the trace even when acceptance stops early.

The no-change row should refer to encoded byte equality as the implementation's test. Do not claim that every possible semantically equivalent CRDT representation must encode identically unless you establish that separately. Precision in a narrow statement is more useful than an unsupported universal property.

## BW-02B: three server-facing observations

Hint: a passing status assertion does not reveal whether state changed before the error.

Capture accepted server text, saved bytes, and a peer's update log. Trigger a controlled persistence failure and compare each against its baseline. The peer must not receive the rejected update through the normal broadcast path, and the server's accepted text and file remain unchanged under that fixture. Record the sender's speculative state independently so a retained local edit is not misclassified as server mutation.

Award two points for each of the three observations. A test that replaces persist with a fake throwing function establishes ordering around that seam; a real filesystem failure establishes a different adapter boundary. Both are useful, but neither alone certifies power-loss durability. Cleanup should use a fresh temporary directory whose ownership the fixture controls.

## BW-02C: asynchronous acceptance requires coordination

Hint: allow two operations to clone the same live state before either completes persistence.

Without a per-document queue or another authoritative serialization mechanism, two asynchronous candidates can be based on the same earlier state and reach storage in an unexpected order. A proposal must define how the next candidate sees previously accepted work and how deletion interacts with queued updates. A queue can serialize acceptance, but its failure handling must permit later work to proceed or explicitly close the document according to policy.

Award two points for the breaking schedule, two for a coherent proposed mechanism, and two for storage limits. The current temporary file plus rename code has no explicit fsync and no multi-process coordination. Saying atomic rename solves every crash and concurrency problem overstates the inspected mechanism.

## BW-03A: malformed, stale, redundant, and failed

Hint: compare token validity separately from equality to the current version.

A nonpositive or unsafe/noninteger version produces a 400 DocumentError. A valid positive integer that differs from current produces 409. A current-version rename to the same trimmed title still follows the normal accepted path and increments metadata version because there is no no-op shortcut. A persistence failure leaves entry.record unchanged because installation follows persist.

Award two points for each case. In an HTTP fixture, unexpected storage exceptions become generic 500 responses and are logged through the injected logger. The course does not promise the same status when invoking the store directly; that boundary throws. Identify the layer before naming the observable result.

## BW-03B: retaining a proposal is not accepting it

Hint: inspect whether the catch block calls rename again.

After B's stale rename fails, the client reports the error and fetches current metadata. If that fetch succeeds, current is updated while title remains B's proposed string. The catch does not automatically resend. The refreshed version is evidence for a later deliberate attempt, which can still conflict if another writer wins first.

Award two points for server state, two for retained local title, and two for the next-attempt distinction. The current helper's Error value does not carry a structured HTTP status, so the catch is broader than a typed 409 handler. A proposed UI should not pretend all failures mean the same recovery action.

## BW-03C: a tombstone keeps old references meaningful

Hint: deleted is a stored flag, not removal of the map entry.

The store persists deleted true, increments version, and stores an empty encoded state. list excludes that record, require rejects it as not found, and create refuses its id with conflict. The server closes active room sockets with code 4004 after successful deletion. An offline client's later upgrade fails store.require, preventing its old updates from joining that deleted identity.

Award three points for stored/read/create behavior, two for socket and reconnect behavior, and one for an id-reuse requirement. A plausible future requirement is a generation identifier included in every join and update context, with old generations rejected. Naming generations alone is insufficient for a full implementation, but it demonstrates awareness of stale references.

The current live Y.Doc may still contain old content internally after delete, because the method changes the record rather than replacing that object. Ordinary access goes through require, and restart loads the empty tombstone state. Do not confuse this internal observation with either continued public access or a certified secure-erasure guarantee.

Return to [the route](README.md) and explain the acceptance ledger aloud before moving to network lifetimes. If you cannot locate the first visible mutation in each method, repeat the source trace with a smaller fixture.

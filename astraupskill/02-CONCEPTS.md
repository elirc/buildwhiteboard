# Versions, collaborative state, presence, and durable acceptance

A document has metadata and collaborative content. The title is an ordinary CRUD field: two people renaming it can overwrite each other's intent unless the write checks what version they read. The server requires an expected metadata version for rename and deletion. Two writes using version 1 produce one winner and one 409 conflict. Content updates do not increment that metadata version, so typing does not constantly invalidate a title editor.

```json
{"title":"Review notes","version":1}
```

That proposed PATCH body means “apply this title only if metadata is still version 1.” It is not a merge algorithm. On conflict, the browser keeps the proposed title and refreshes its expected version; the user decides whether to retry. A production UI could additionally show both titles side by side rather than relying only on the error message and refreshed document list.

Yjs content uses a different model. Edits carry identities and dependencies so compatible updates can be merged and replayed without treating every edit as a full-document overwrite. A state vector tells another peer which structures it already knows; sync responses send missing state. The two-client test inserts A and B concurrently and verifies convergence without losing either insertion. This does not prove every editing interaction, cursor position, or input method behaves perfectly.

The store validates incoming updates on a candidate document. It serializes that candidate before changing the authoritative live document or broadcasting to peers. If disk persistence fails, the live server state and other clients remain unchanged. The sender may still display its local edit and reconnect later. Consequently, the UI's Live label describes protocol synchronization, not a per-edit durable acknowledgment. Acknowledging committed revisions is a separate exercise.

Presence is ephemeral awareness state. Display names are user-controlled labels, not authenticated identities. The server tracks which connection introduced each awareness client ID so a new state cannot simply take over another active connection's ID. Standard providers also relay received awareness messages. Stale or identical echoes must be ignored before checking ownership of genuinely new state; otherwise ordinary clients can be disconnected merely for participating in the protocol.

Deletion needs a rule for old clients. Removing a file and allowing immediate ID reuse could let a reconnecting client push old content into a newly created room with the same name. The implementation persists a tombstone, hides the document from normal reads, closes active sockets, and permanently reserves that ID. This is a small explicit lifecycle policy. It consumes retained metadata and does not provide a restore feature.

Atomic file replacement keeps one record from being partially overwritten in ordinary tested failures. It does not coordinate two server processes, guarantee power-loss durability, authenticate users, or make the entire directory a transactional database. The synchronous store also blocks the Node event loop while encoding and writing state, which is acceptable for this bounded learning app but an important scaling exercise. Explain each boundary separately before describing the project as ready for a multi-user deployment.

## Two channels, one document

```
   client A                      server                        client B
   ────────                      ──────                        ────────
   POST /api/documents  ──HTTP──▶ validate, version+1, persist ◀──HTTP──  GET /api/documents/:id
        (metadata: title, version; 409 on a stale version)
   ┌─────────────────────────── WebSocket (y-websocket) ───────────────────────────┐
   │ sync step 1: "here is my state vector"  ──▶  server replies with the missing updates │
   │ sync step 2: client applies them; both now hold the same Yjs document                 │
   │ update: every keystroke is a CRDT update broadcast to every peer in the room          │
   │ awareness: cursors and names, ephemeral, never persisted                              │
   │ persist: the server writes the Yjs state to disk on a timer / on room close            │
   └────────────────────────────────────────────────────────────────────────────────────────┘
                                   ▲ "Live ≠ durable": a peer can see your text before the server has persisted it
```

**Glossary.** *State vector*: a compact summary of which updates a peer already has, per client id; sync step 1 sends it. *Sync step 1 / step 2*: the handshake in which a joining client states what it has and receives what it lacks, then confirms. *Update*: one CRDT delta, applied in any order with the same result. *Awareness*: presence data (cursor, name) shared over the same socket but not part of the document. *Versioned metadata*: the title and version row behind `POST /api/documents`, with the compare-and-set check; the text is not versioned this way because the CRDT resolves it. *Live ≠ durable*: the gap between what peers see and what the server has written; practice ticket 2 closes it with an acknowledged persistence status.


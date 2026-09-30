# Solution guidance: separate the guarantees before combining them

Use these notes after attempting the [practice ladder](05-PRACTICE.md). They describe possible next implementations. The delivered lab has metadata version checks and collaborative persistence, but no authenticated membership, durable edit receipts, multi-process coordination, or database-backed update log.

For metadata conflicts, keep three values distinct: the original version the user edited, the latest server title/version, and the user's proposed title. A conflict response or follow-up read can populate the comparison. Retrying should be a deliberate action that sends the reviewed latest version. If the refresh fails, preserve the proposal and explain that the latest server state is unavailable; do not pretend a stale version became safe.

For persistence acknowledgment, choose an identifier the client can correlate with its pending work. A server revision or accepted state-vector protocol needs a precise definition, especially when one update depends on another. Persist before issuing the acknowledgment. Test both failure before commit and loss of the acknowledgment after commit. The client must not infer success from a connected socket or erase pending local content simply because a timeout occurred.

For selection handling, a raw DOM offset is unstable when another user inserts text before it. Relative positions can anchor selection to collaborative structures. Translate between the editor's selection and the document model at appropriate lifecycle points, and test composition rather than assuming all input arrives as a simple keypress. A proper editor binding may be a better teaching extension than expanding a hand-written textarea synchronizer indefinitely.

For storage, define a unit of accepted state. An append-only update log can reduce full-snapshot write cost, but introduces compaction and recovery work. A safe compaction sequence writes a complete replacement snapshot and records which log entries it covers before removing redundant entries. If asynchronous writes are introduced, serialize or coordinate them so an older write cannot finish after a newer one and overwrite it. A faster event loop is not an improvement if it loses the persistence ordering guarantee.

For authorization, derive identity from a trusted session and enforce membership at every adapter. A successful WebSocket upgrade is not necessarily permanent authorization: decide how revocation affects connected clients and queued updates. Presence names remain display values. A browser Origin header can help constrain expected browser callers but cannot establish who owns a document.

For multiple processes, decide whether a document is assigned to one authority or can be edited through several coordinated authorities. Metadata compare-and-update needs a shared atomic boundary. Tombstones must propagate before a stale process accepts another update. Presence needs expiration and ownership semantics across processes. A shared filesystem alone does not provide those guarantees.

During review, ask for an actual sequence diagram of one accepted edit and one failed edit. Label local application, network send, server validation, durable commit, live-state update, broadcast, and acknowledgment. Then ask which steps can be retried and which IDs make retries safe. A strong answer distinguishes CRDT replay, HTTP metadata conflicts, request idempotency, and lifecycle generation checks rather than calling them all deduplication.

The final artifact should include a failing test that motivated each change, a passing real-adapter check, and a concise statement of limits. Keep document contents out of operational logs and use disposable fixtures for corruption tests. These are practical habits for reviewing CRUD services, not merely additional folders to add to the repository.

## The ordering the delivered lab already commits to

`server/store.js:90` is the current answer to "persist before you acknowledge". The candidate document is built and size-checked first, the record is written to disk, and only then is the live document mutated — which is why a failed write leaves both server memory and the other peer untouched.

```js
  applyUpdate(id, update) {
    const entry = this.require(id);
    const candidate = new Y.Doc();
    try {
      Y.applyUpdate(candidate, Y.encodeStateAsUpdate(entry.doc));
      try { Y.applyUpdate(candidate, update); } catch { throw new DocumentError(400, 'Invalid collaborative update.'); }
      const encoded = Y.encodeStateAsUpdate(candidate);
      if (encoded.length > this.maxStateBytes) throw new DocumentError(413, 'Document state exceeds its size limit.');
      const previous = Buffer.from(Y.encodeStateAsUpdate(entry.doc));
      if (previous.equals(Buffer.from(encoded))) return false;
      const record = { ...entry.record, update: Buffer.from(encoded).toString('base64'), updatedAt: new Date().toISOString() };
      // Disk acceptance precedes live state mutation and broadcast by the server.
      this.persist(record);
      Y.applyUpdate(entry.doc, update);
      entry.record = record;
      return true;
    } finally { candidate.destroy(); }
  }
```


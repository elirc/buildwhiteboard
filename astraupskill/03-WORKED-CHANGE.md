# Worked changes

The repo's history starts after these changes, so there is no "before" file to diff. The before-state below comes from the delivery record and the comments left in the code; the after-state is the current source.

## Change 1 — a server that starts, and a factory that tests can own

**Before.** `node server/index.js` failed immediately: `require` is not defined in a package with `"type": "module"`, and the code imported a server helper path the installed `y-websocket` no longer exports.

**After.** Explicit ESM imports of `ws`, `lib0/encoding`, `lib0/decoding`, `y-protocols/sync`, and `y-protocols/awareness` (`server/index.js:1-9`), and the server is built by `createCollaborationServer(options)` (`:70`). The entrypoint block at `:340-354` only runs when the file is executed directly, reads `HOST`, `PORT`, `DATA_DIR`, `ALLOWED_ORIGINS`, and wires SIGINT/SIGTERM to `close()`.

Why it matters: tests import the factory, pass a temporary `dataDir` and a silent `logger`, and call `listen(0)`. Nothing a test does can bind port 1234 or touch `server/data`. The last server test (`production entrypoint loads accepted state in a separate process`) still covers the real entrypoint by spawning `node index.js` with `PORT=0` and reading its stdout.

## Change 2 — content is persisted before anyone else sees it

```js
// server/store.js:90-107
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

| Piece | Reason |
| --- | --- |
| candidate `Y.Doc` | validation and size check happen on a copy; the live doc is never half-updated |
| inner `try` → `DocumentError(400)` | a malformed update is the client's fault (close 1008), not a storage failure (1011) |
| size check on the **encoded result** | bounds stored state (default 8 MiB, `store.js:25`); the 1 MiB `maxPayload` on the socket (`index.js:172`) bounds a single message — different limits |
| `return false` when bytes are equal | the server skips both the write and the broadcast for no-op updates (e.g. a resent step 2) |
| `persist` before `Y.applyUpdate(entry.doc, …)` | if the write throws, live state and peers are untouched |
| `finally { candidate.destroy() }` | releases the scratch doc on every path |

The WebSocket handler completes the contract by broadcasting only on `true` (`index.js:217-220`) and by tagging the update path with `acceptingUpdate` so that a non-`DocumentError` there closes with 1011 instead of 1008 (`:216`, `:282-287`).

## Change 3 — presence echoes stop disconnecting people

The first version rejected any awareness entry whose client id was owned by another socket. Standard providers relay presence they receive, so ordinary clients were disconnected for echoing a peer — the presence integration test failed. The fix (`index.js:242-251`) drops stale or identical entries **before** the ownership check:

```js
const knownClock = room.awareness.meta.get(clientId)?.clock;
const knownState = room.awareness.getStates().get(clientId) ?? null;
if (
  knownClock !== undefined &&
  (clock < knownClock ||
    (clock === knownClock && (state !== null || knownState === null)))
)
  continue;
if (room.owners.has(clientId) && room.owners.get(clientId) !== socket)
  throw new DocumentError(400, 'Presence ID belongs to another connection.');
```

Note the one equal-clock case that is *not* skipped: an incoming `null` (removal) when the server still holds a non-null state. That reaches the ownership check, so only the owner can remove its own presence.

## Change 4 — one input path in the client

The old client combined a native `input` listener, React `onChange`, and a timer-based "remote update in progress" flag; the flag could swallow a real keystroke. Now there is one path: `onChange` → `edit` → `replaceText` (`client/src/App.tsx:48-66`, `:200-203`) applies the minimal delete/insert inside one Yjs transaction, and a single `observe` callback (`:128-131`) copies Y.Text back into React state for both local and remote changes. The textarea is disabled unless the status is `Live` and no metadata command is running (`:185`).

What it still does not do: preserve the caret when a remote edit lands before it, handle IME composition specially, or compare by grapheme. See extended chapter 18.

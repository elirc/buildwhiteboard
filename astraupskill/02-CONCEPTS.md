# Concepts, in this repo's code

## 1. Optimistic concurrency for metadata

A rename carries the version the client last read:

```json
{"title":"Review notes","version":1}
```

`checkVersion` (`server/store.js:19-22`) rejects a non-integer or < 1 with 400 and a mismatch with 409; on success `rename` writes `version + 1` (`:79`). Two tabs that both read version 1 and both save produce one 200 and one 409 — the server test `competing metadata updates have one winner and stale delete conflicts` asserts exactly that. The losing client keeps its proposed title in the input and reloads `current` so a retry would use the new version (`client/src/App.tsx:217-221`); it does not resend automatically.

Typing does not bump the version (`store.js:100`), so a long editing session does not invalidate someone's pending rename. The flip side: `version` is not a content revision and cannot be used as a save receipt.

## 2. CRDT content

Yjs edits carry identities, so two clients inserting at the same position both survive and converge (test `simultaneous Yjs inserts converge without losing either edit`). Sync is a two-step handshake: on connect the server sends **step 1** (its state vector, `index.js:300-303`); the client answers with **step 2** (what the server lacks) and its own step 1; the server answers that with step 2 (`index.js:208-214`). After that, each local change is an **update**.

The server treats step 2 and update the same way (`index.js:215`): both go through `store.applyUpdate`, so a reconnecting client's offline edits are validated and persisted like any other edit.

## 3. Persist, then publish

`applyUpdate` (`server/store.js:90-107`):

```text
candidate = copy of live doc
apply incoming update to candidate        -> 400 if Yjs rejects it
encode candidate; if > maxStateBytes       -> 413
if encoded bytes equal current bytes       -> return false (no write, no broadcast)
persist record with the candidate state    -> throws on disk failure
apply update to the live doc; install record; return true
```

The server broadcasts only when `applyUpdate` returns `true` (`index.js:217-220`). So if persistence fails, **no other client sees the edit and server memory is unchanged** (test `failed persistence prevents update broadcast and live server mutation`). The sender's own browser already applied the edit locally; its socket is closed with 1011.

What this does *not* give you: the sender never learns which of its edits reached disk. The UI's **Live** label means "provider connected and synced" (`App.tsx:137-139`), not "saved" — the sidebar says so in plain text (`App.tsx:348-350`).

## 4. Presence is temporary and connection-owned

Awareness updates carry `(clientId, clock, state)` triples. The server validates at most 10 per message and requires `state.user.name` ≤ 50 chars and a `#rrggbb` colour (`index.js:226-241`). It records which socket introduced each client id (`room.owners`) so one connection cannot overwrite another's presence (`:252-253`). Standard providers re-send presence they received from others, so before the ownership check the server skips entries that are older or identical to what it already has (`:244-251`). On disconnect the socket's entries are removed (`:290-294`).

Names are user-typed labels; ownership here means "this socket", not "this person".

## 5. Tombstones instead of deletion

`delete` (`store.js:83-89`) writes the record back with `deleted: true`, an empty Yjs state, and `version + 1`; the file stays. `require` then returns 404, `list` hides it, and `create` with that id returns 409 (`store.js:68`). The WebSocket upgrade also calls `require` (`index.js:179`), so a client that was offline during deletion cannot reconnect and push the old content back into a recreated room. The cost: ids are never reusable and tombstones accumulate.

## 6. Atomic replace is not durability

Write-temp-then-rename means a reader never sees a half-written `<id>.json`. It does not call `fsync` on the file or directory, does not coordinate two server processes sharing a directory, and runs synchronously on the event loop. Each of those is a separate claim you should not make about this code.

## Two channels, one document

```text
client A                          server                              client B
--------                          ------                              --------
PATCH /api/documents/:id  --HTTP-->  checkVersion -> persist -> 200/409
   (metadata: title, version)

WebSocket /<id>
  <-- sync step 1 (server state vector) -- on connect
  -- step 2 + step 1 -->                 applyUpdate (validate, persist)
  <-- step 2 --
  -- update -->                          applyUpdate: persist first;
                                         only if changed and saved -->  update --> B
  -- awareness -->                       validate, check owner  ------> awareness --> B
                                         (never written to disk)
```

Peers see an edit only **after** the server has written it. The gap that remains is on the sender's side: "Live" never confirms that a particular keystroke was saved.

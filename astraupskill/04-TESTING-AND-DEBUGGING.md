# Test the protocol boundary with real peers

Run `npm.cmd run test:server` before browser tests. The backend suite uses Node's test runner, real HTTP requests, real `ws` sockets, standard `WebsocketProvider` clients, Yjs documents, and temporary files. It does not substitute an in-memory fake transport for collaboration. The factory lets every fixture use an ephemeral port and clean up its own clients and servers.

Several tests protect conventional CRUD behavior: create returns a readable Location, repeated create-or-open preserves the existing title, invalid IDs and bodies are rejected, split UTF-8 request chunks preserve a title, and competing metadata writes produce one winner. Deletion tests verify the persisted tombstone, missing-resource responses, and refusal to reuse the deleted ID.

The collaborative tests observe both peers. One inserts text, another receives it and appends more, and the first receives the combined result. Another inserts A and B concurrently and waits for convergence while asserting that both characters remain. A third room stays empty, proving the room identifier actually isolates protocol state. These are stronger than checking that a WebSocket opened successfully.

Failure tests inspect the state on each side of the boundary. When persistence fails, the writer's connection closes, the other client's text stays unchanged, and server memory and file bytes retain the previous state. Oversized or invalid updates are rejected before live mutation. A separate-process startup test loads previously accepted content through the actual entrypoint, so persistence is not inferred from rereading the same object.

For a presence failure, inspect the client IDs, clocks, states, and connection ownership map together. A standard provider can relay a peer's update. An identical or stale relay should not become a new ownership claim. The first presence test failed during implementation because this distinction was missing. Avoid debugging by simply disabling all validation: preserve the real protocol behavior and the ownership boundary.

For a UI failure, check the connection status before typing. Editing is disabled while the new room synchronizes. Inspect the current room, session generation, Y.Text value, and React textarea value. Room cleanup must destroy the previous provider and document, and an asynchronous import must still belong to the same live session before it replaces content.

Run `npx.cmd playwright install chromium`, then `npm.cmd run test:e2e`. The configuration starts loopback services on separate test ports and refuses to reuse an unrelated existing server. Test data uses `.test-data` by default; `WHITEBOARD_E2E_DATA_DIR` can point to a disposable directory. Delivery verification supplies a temporary directory explicitly. Browser traces and screenshots are retained for failures, with desktop/narrow evidence captured by the scenarios.

Finally, run `npm.cmd run verify` to combine backend tests, lint, TypeScript/build, and browser checks. Passing a build does not prove synchronization, and passing a synchronization test does not prove authenticated access or power-loss durability. Use the [verification record](VERIFICATION.md) to keep the executed scope distinct from the [future exercises](05-PRACTICE.md).

## What "observe both peers" looks like

These are the two collaborative tests described below, from `server/test/documents.test.js:92`. They drive real `WebsocketProvider` clients and assert on the *other* peer's text, which is what makes them stronger than checking that a socket opened.

```js
test('two real WebSocket clients sync bidirectionally and isolate another room', () => fixture(async ({ api, connect }) => {
  await api('', 'POST', { id: 'notes' }); await api('', 'POST', { id: 'separate' });
  const a = await connect('notes', 'Alice'); const b = await connect('notes', 'Bob'); const separate = await connect('separate');
  a.text.insert(0, 'Hello'); await until(() => b.text.toString() === 'Hello');
  b.text.insert(5, ' world'); await until(() => a.text.toString() === 'Hello world'); assert.equal(separate.text.toString(), '');
}));
test('simultaneous Yjs inserts converge without losing either edit', () => fixture(async ({ api, connect }) => {
  await api('', 'POST', { id: 'notes' }); const a = await connect('notes'); const b = await connect('notes');
  a.text.insert(0, 'A'); b.text.insert(0, 'B');
  await until(() => a.text.length === 2 && a.text.toString() === b.text.toString()); assert.deepEqual([...a.text.toString()].sort(), ['A', 'B']);
}));
```


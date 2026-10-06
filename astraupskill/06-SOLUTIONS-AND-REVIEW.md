# Solutions and review rubric

## Exercise 1

After `propose → persist → disconnect`: `accepted === 'cedar'`, `receipt === null`, `pending.persisted === true`. The point: the client lost its connection *after* the server saved the work. A client that treats every disconnect as "my edit failed" is wrong in this schedule; one that treats every visible local character as "saved" is wrong in the reject schedule.

## Exercise 2

`String.prototype.replace` with a **string** second argument expands `$&` to the match, so `'foo foo'.replace('foo', '$&x')` gives `foox foo`. A function's return value is inserted literally. `split(search).join(replacement)` never interprets patterns. Ordinary alphabetic fixtures would not catch a refactor to the string form; the `$&` fixture does.

## Exercise 3

See the Check output. Two observations a reviewer would make:

- Repeated characters (`aaa` → `aa`) make the deletion position ambiguous; the algorithm picks the end. For a single local edit this is harmless, but it is not necessarily where the user's caret was.
- Comparison is per UTF-16 code unit, so emoji or other astral characters can be split mid-pair. A fix is to back `prefix` up by one if it stops between a high and low surrogate (and likewise for `suffix`), or to diff on code points.

## Exercise 4

```js
test('text frames are refused with 1003', () => fixture(async ({ api, base }) => {
  await api('', 'POST', { id: 'notes' });
  const code = await new Promise((resolveClose) => {
    const socket = new WebSocket(base.replace('http', 'ws') + '/notes');
    socket.on('open', () => socket.send('hello'));
    socket.on('close', (closeCode) => resolveClose(closeCode));
    socket.on('error', () => {});
  });
  assert.equal(code, 1003);
}));
```

The server sends sync step 1 to the socket on connect; the raw client ignores it. (Written against the current code; not executed in this documentation pass — see VERIFICATION.)

## Exercise 5

Keep three values separate: the version the user edited from, the latest server title/version, and the proposed title. "Use mine" sends the proposed title with the **latest** version — a deliberate overwrite; "Keep theirs" copies the latest title into the input. If the refresh `GET` also fails, keep the proposal and say the latest state is unknown. Reject: any version that retries on 409 without user action.

## Exercise 6

Key details: the attacker's update must have `clock > knownClock`, otherwise `index.js:247-251` skips it and nothing is rejected; assert close code 1008 (not 1011, because `acceptingUpdate` is false on this path); assert Alice's state survives on an observer. The mutation check (removing `:252-253`) is what proves the test exercises the ownership rule rather than the stale-clock skip.

## Exercise 7 rubric

A complete design:

1. Acknowledges **after** `persist` returns, never on receipt or on sync.
2. Names the unit acknowledged (a client-chosen batch id, or the server's state vector after acceptance) and how the client maps it back to pending local edits.
3. Handles the lost-ack case: the server saved but the client never heard. Because Yjs updates are idempotent, resending is safe for content; the design must still say how the client learns the batch is covered (for example by comparing state vectors after reconnect).
4. Distinguishes rejection (400/413 → the edit will never be accepted) from storage failure (1011 → may succeed on retry).
5. Says what happens on deletion while edits are pending (4004 → pending work is discarded or exported, not resent).
6. Model tests: ack-before-persist throws; lost ack keeps accepted state; an ack for an unknown batch is rejected.

## Exercise 8 rubric

1. Identity is derived on the server from a verified credential, in both the HTTP handler and the `upgrade` handler — never from the body, room id, or presence name.
2. Membership is checked on list, get, create-or-open, rename, delete, and upgrade; `list` filters to the caller's documents.
3. Existence policy chosen explicitly (404 for non-members hides existence; 403 reveals it) and applied consistently, including on upgrade.
4. Revocation: either re-check on each message or close the socket when membership changes; accepted work stays, queued work from the revoked socket is dropped.
5. Tests: A creates, B is refused on HTTP and upgrade; B is added and then succeeds; B creates, A is refused (symmetry). Origin checks remain but are documented as not authentication.

## Reviewing a change to this codebase

Approve when: the persist-before-publish order in `applyUpdate` is unchanged (or replaced by something with an equal guarantee); new error paths use `DocumentError` for client mistakes so they close 1008, not 1011; a new test fails on the old code; and the PR states what it does not prove (multi-process, power loss, authentication). Request changes for any edit that broadcasts before `persist`, maps every error to 409/1008, or makes `writeFileSync` asynchronous without serialising writes per document.

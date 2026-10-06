# Practice exercises

Exercises 1-3 need nothing installed. Exercises 4-6 need `npm ci --prefix server` (and 5 the full browser setup). Exercises 7-8 are design work whose Check is a review against the rubric in [06](06-SOLUTIONS-AND-REVIEW.md). Use a temporary directory, never `server/data`, for anything that writes documents.

---

## Exercise 1 — Run the teaching model (easy)

**Goal.** See the difference between "persisted" and "acknowledged" in a 27-line state machine before reasoning about the real server.

Read `astraupskill/extended-course/labs/acceptance-model.cjs`. Predict the state after `propose A → persist A → disconnect A`: what are `accepted`, `receipt`, and `pending.persisted`? Then run:

```text
node --test astraupskill/extended-course/labs/acceptance-model.test.cjs
```

*Hints:* `disconnect` returns the state unchanged.

**Check.** `# pass 5`, `# fail 0`. Your prediction matches the assertions in the test `lost acknowledgment leaves accepted state and unresolved attempt` (`accepted: 'cedar'`, `receipt: null`, `pending.persisted: true`).

---

## Exercise 2 — Why the replace button uses a callback (easy)

**Goal.** Understand the `$&` regression that `client/src/App.tsx:473` and `:479` avoid.

Predict all three outputs, then run:

```text
node -e "const t='foo foo'; console.log(t.replace('foo', () => '$&x'), '|', t.split('foo').join('$&x'), '|', t.replace('foo', '$&x'))"
```

(In PowerShell, run it from Git Bash or escape `$` as `` `$ ``.)

Then find the browser test that guards this behaviour.

**Check.** Output is `$&x foo | $&x $&x | foox foo`. The guarding test is `switches rooms without copying old content and treats replacement dollars literally` (`tests/collaboration.spec.ts:124`), which expects `$& Alpha`.

---

## Exercise 3 — Run the editor diff by hand (easy)

**Goal.** Know exactly what `replaceText` sends to Yjs, including where it is unit-unaware.

Save this as a scratch file outside the repo (it is the two loops from `client/src/App.tsx:48-59`, without Yjs) and run it with `node`:

```js
function diff(previous, next) {
  let prefix = 0;
  let suffix = 0;
  while (prefix < previous.length && prefix < next.length && previous[prefix] === next[prefix]) prefix++;
  while (
    suffix < previous.length - prefix &&
    suffix < next.length - prefix &&
    previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) suffix++;
  return { prefix, removed: previous.length - prefix - suffix, inserted: next.slice(prefix, next.length - suffix) };
}
const cases = [['red blue', 'red green blue'], ['red blue', 'red gold'], ['aaa', 'aa'], ['same', 'same'], ['\u{1F600}', '\u{1F601}']];
for (const [a, b] of cases) console.log(JSON.stringify(a), '->', JSON.stringify(b), JSON.stringify(diff(a, b)));
```

Predict each line first. For the last case (😀 → 😁), explain what is odd about `inserted`.

**Check.** Output:

```text
"red blue" -> "red green blue" {"prefix":4,"removed":0,"inserted":"green "}
"red blue" -> "red gold" {"prefix":4,"removed":4,"inserted":"gold"}
"aaa" -> "aa" {"prefix":2,"removed":1,"inserted":""}
"same" -> "same" {"prefix":4,"removed":0,"inserted":""}
"😀" -> "😁" {"prefix":1,"removed":1,"inserted":"\ude01"}
```

The emoji edit is computed in UTF-16 code units: both emoji share the high surrogate, so the edit deletes and inserts half of a surrogate pair.

---

## Exercise 4 — Cover the text-frame branch (medium)

**Goal.** Add the first test that sends a raw WebSocket frame.

`index.js:194-196` closes a socket that sends a text (non-binary) frame with code 1003. No test covers it. Add a test to `server/test/documents.test.js` that creates `notes`, opens `new WebSocket(base.replace('http', 'ws') + '/notes')` (the `ws` package is already imported), sends the string `'hello'` once open, and asserts the close code.

*Hints:* `fixture` gives you `api` and `base`. With the `ws` package, the `close` event handler receives `(code, reason)`. Wrap it in a `Promise` like the 4004 test at `:113-118` does.

**Check.** `npm.cmd run test:server` reports 18 tests, all passing. Temporarily change `1003` to `1008` in `index.js:195`: your test fails. Revert.

---

## Exercise 5 — Show both titles on a rename conflict (medium)

**Goal.** Improve the conflict UX without weakening the version check.

Today a 409 sets an error message and reloads `current` (`App.tsx:217-221`); the user sees their proposed title but not the winner's. Show the server's latest title next to the proposed one, with "Use mine" (retry with the refreshed version) and "Keep theirs" (reset the input). Never retry automatically.

*Hints:* `request` throws a plain `Error`, so the status is lost (`App.tsx:42-45`); either match the server's 409 message or make `request` throw an error that carries `response.status`.

**Check.** Extend `two stale title editors receive a conflict and can review before retrying` (`tests/collaboration.spec.ts:134`) to assert both titles are visible after the conflict and that "Use mine" results in a 200. `npm.cmd run verify` passes.

---

## Exercise 6 — Prove the presence ownership rule (hard)

**Goal.** Test the branch at `index.js:252-253`, which no test reaches today.

Connect Alice with `connect('notes', 'Alice')`. Build an awareness update that claims Alice's `doc.clientID` with a **higher** clock than the server holds, and send it from a second raw socket as envelope type 1. Assert that socket is closed with 1008, and that Alice's presence is still present on a third client.

*Hints:* create a `Y.Doc`, set its `clientID` to Alice's, wrap it in `new Awareness(doc)` from `y-protocols/awareness`, and call `setLocalState(...)` a few times so its clock passes Alice's. Encode with `encodeAwarenessUpdate`, then frame it as `writeVarUint(1)` + `writeVarUint8Array(update)` with `lib0/encoding` (mirror `envelope`, `index.js:60-65`). An entry with an equal or lower clock is silently skipped (`:244-251`), so your test would pass for the wrong reason if the clock is too low. Assert the close code, not just "closed".

**Check.** The test passes. Delete lines 252-253 of `index.js` temporarily: the test fails because the socket stays open (or Alice's name is replaced). Revert.

---

## Exercise 7 — Design an acknowledged save status (hard, design)

**Goal.** Close the gap described in [02](02-CONCEPTS.md) §3: the sender cannot tell which edits reached disk.

Write a one-page protocol: what identifier a client attaches to a batch of edits, when the server sends an acknowledgment relative to `persist` (`store.js:102`), what a reconnect does with unacknowledged batches (remember: Yjs updates are idempotent, so resending is safe for content), and which UI states you show (`Connected`, `Syncing`, `Unsaved changes`, `Saved`). Extend the teaching model in a **new** file beside it to cover multiple pending batches.

**Check.** Your model test file runs with `node --test` and includes a test that fails if `ack` is allowed before `persist`. Your write-up addresses every item in the Exercise 7 rubric in 06.

---

## Exercise 8 — Add document membership (hard, design)

**Goal.** Plan authorization for a server that currently has none.

There is no session layer: the server is a raw `node:http` handler (`index.js:101`) and the WebSocket upgrade (`:173-187`) checks only origin and existence. Design: where a principal comes from (signed cookie or bearer token parsed in the request handler and in `upgrade`), a membership record per document, the check on every HTTP route **and** the upgrade, what a non-member gets (404 vs 403), and what happens to an open socket when membership is revoked.

**Check.** Your plan names the exact functions it changes (`createServer` handler, `server.on('upgrade')`, `DocumentStore.create/list`) and covers each item in the Exercise 8 rubric in 06, including the two-user symmetric test.

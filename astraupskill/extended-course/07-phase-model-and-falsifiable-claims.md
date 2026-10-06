# 07. A phase model, and what it cannot tell you

[`labs/acceptance-model.cjs`](labs/acceptance-model.cjs) is a 27-line state machine with no Yjs, files, or sockets. It exists to make one ambiguity concrete: the same "connection lost" can happen before or after the server persisted your edit.

```text
node --test astraupskill/extended-course/labs/acceptance-model.test.cjs
```

Expected: `# pass 5`, `# fail 0`. This runs only the model.

## The model

State: `{ accepted, pending, receipt, deleted }`. Events:

| Event | Allowed when | Effect |
| --- | --- | --- |
| `propose(id, text)` | not deleted, nothing pending | `pending = { id, text, persisted: false }` |
| `reject(id)` | pending id matches, not persisted | `pending = null` |
| `persist(id)` | pending id matches | `accepted = text`, `pending.persisted = true` |
| `ack(id)` | pending id matches **and** persisted | `receipt = id`, `pending = null` |
| `disconnect` | pending id matches | no change |
| `delete` | always | `deleted = true`, `pending = null` |

## What each test rules out

| Test | Wrong design it catches |
| --- | --- |
| rejected candidate does not change accepted state | rejection that leaks into accepted state, or mutates the input object |
| acknowledgment cannot precede persistence | a "Saved" label shown on send |
| lost acknowledgment leaves accepted state and unresolved attempt | treating disconnect as rejection |
| acknowledgment settles exactly the named attempt | an old ack settling new work |
| tombstone prevents a new attempt | reusing a deleted identity |

## What it leaves out

One pending attempt at a time; whole strings instead of CRDT updates (so nothing about merging or idempotence); no retained receipts (a second `ack` after settlement throws "unknown attempt"); no session identity.

Mapping to the real code: `persist` ≈ `persist` + live apply in `server/store.js:102-104`; `reject` ≈ the 400/413 paths at `:95-97`; `delete` ≈ the tombstone at `:83-89` plus the 4004 close at `server/index.js:157`; `ack` has **no** counterpart.

## Exercises

**BW-07A — predict, then run.** *Goal:* write the four states after `propose A → persist A → disconnect A → ack A`.
*Check:* after `persist`, `accepted` is `'cedar'` (in the test's text) and `receipt` is `null`; after `ack`, `receipt === 'A'` and `pending === null`. The test `acknowledgment settles exactly the named attempt` shows the last two.

**BW-07B — break it on purpose.** *Goal:* prove the tests are meaningful. Copy the model and test to a scratch folder; in the copy, remove the `if (!attempt.persisted)` line in the `ack` branch.
*Check:* `node --test` on the copy now reports exactly one failure: `acknowledgment cannot precede persistence`. Restore nothing in the repo — you only edited the copy.

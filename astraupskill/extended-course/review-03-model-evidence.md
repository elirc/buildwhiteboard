# Review 03 — chapter 07

## BW-07A

| After | `accepted` | `pending` | `receipt` |
| --- | --- | --- | --- |
| `propose A 'cedar'` | `''` | `{ id: 'A', text: 'cedar', persisted: false }` | `null` |
| `persist A` | `'cedar'` | `{ …, persisted: true }` | `null` |
| `disconnect A` | `'cedar'` | unchanged | `null` |
| `ack A` | `'cedar'` | `null` | `'A'` |

`accepted` changes at `persist`; `receipt` only at `ack`. A client that sees the connection drop between those two cannot tell this schedule from a rejection unless it has more evidence.

## BW-07B

Removing the persisted guard lets `ack` succeed straight after `propose`, so the test `acknowledgment cannot precede persistence` fails and the other four still pass — verified on a scratch copy during the 2026-10-06 refresh (`# pass 4`, `# fail 1`). Each of the five tests is there to reject one specific wrong transition; that is what makes the suite evidence rather than decoration.

## What not to conclude from a green model

The model says nothing about Yjs merging, about multiple pending edits, about receipts surviving a restart, or about whether the real server behaves this way. Its `ack` has no counterpart in the server at all.

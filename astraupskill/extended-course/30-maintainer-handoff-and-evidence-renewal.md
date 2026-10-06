# 30. Maintainer handoff

Documentation about code goes stale when the code changes. This chapter is about keeping claims honest.

## A claim register

For each important claim, record: the claim, its source anchor, the evidence (test name or command), and what change would invalidate it. Example rows:

| Claim | Anchor | Evidence | Re-check when |
| --- | --- | --- | --- |
| content is persisted before it is broadcast | `server/store.js:102-103`, `server/index.js:217-220` | `failed persistence prevents update broadcast…` | `applyUpdate` or the sync branch changes |
| a deleted id cannot be reused | `server/store.js:68` | `deletion persists a tombstone…` | `create`/`delete` change, or ids become reusable |
| text frames close with 1003 | `server/index.js:194-196` | none yet (core Exercise 4) | message handler changes |
| Live is not a save receipt | `client/src/App.tsx:137-139`, `:348-350` | reading | any acknowledgment feature lands |
| the server is single-process | `server/store.js:28-44` | reading | any shared storage is introduced |

The citation checker used for this course is simple: every `path:line` in the docs must point at an existing file and line. Re-run something equivalent after any refactor that moves code.

## Review three hypothetical changes

1. Broadcast before `persist` "for latency".
2. Import guard compares the room name instead of the session object.
3. A sequence counter added to `refreshDocuments`.

## Exercises

**BW-30A — register.** *Goal:* ten rows, at least two design proposals marked as such.
*Check:* every "current" row has a `file:line` that exists today and a test name or "none"; no proposal is described in the present tense.

**BW-30B — review the three changes.** *Goal:* for each, name the register rows it invalidates and the test that should fail.
*Check:* (1) invalidates the persist-before-broadcast row and `failed persistence prevents update broadcast…` should fail; (2) invalidates the session-identity claim of chapter 17 — no automated test catches it today, which is itself a finding; (3) invalidates nothing and fixes chapter 20's ordering gap. Compare with [review-09](review-09-operations-and-independent-capstones.md).

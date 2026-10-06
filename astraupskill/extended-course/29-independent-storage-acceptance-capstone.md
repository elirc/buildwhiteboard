# 29. Capstone: storage acceptance (design + implementation)

Pick **one** server-side extension and implement it in the store with tests:

| Extension | Builds on | Must preserve |
| --- | --- | --- |
| acknowledged content acceptance | chapters 06, 07 | persist before broadcast (`server/store.js:102-103`) |
| metadata receipts for retry | chapter 22 | 409 for genuine conflicts |
| per-document async write queue | chapter 02 | no interleaving of two updates' snapshots |
| `fsync` of file and directory | chapter 21 | atomic replace; startup ignores `.tmp` |

## Invariants every option keeps

1. A rejected update changes neither the file, the live doc, nor any peer (`failed persistence prevents update broadcast…` still passes).
2. A tombstone still blocks reads, creates, and upgrades.
3. Corrupt files still stop startup without being rewritten.
4. All 17 existing server tests pass.

## Exercises

**BW-29A — contract and failure matrix.** *Goal:* write the acceptance contract and a table of failure points × expected file / memory / peer / client outcome.
*Check:* includes at least one "accepted but not acknowledged" row and one row where recovery must stop instead of guessing. Compare with [review-09](review-09-operations-and-independent-capstones.md).

**BW-29B — implement.** *Goal:* ship the extension.
*Check:* `npm.cmd run test:server` passes with your new tests, and each new test fails when you revert the corresponding code change.

# 06. Capstone: design acknowledged recovery (design)

**Motivating fact.** The server never tells the sender that an edit was saved. It persists before broadcasting (`server/store.js:102-103`, `server/index.js:217-220`), but the sender's only signals are the provider's `status`/`sync` events (`client/src/App.tsx:133-139`) and a close code. A 1011 close does not tell the client whether *any* of its recent edits made it to disk.

**The feature.** Show, per batch of local edits, whether the server has persisted it, and recover honestly when the answer is lost.

## Constraints your design must respect

- Keep Yjs for content; do not switch to whole-string last-writer-wins to make counting easier.
- `version` is not usable as a content receipt — content updates do not change it (`server/store.js:100`). `updatedAt` is not unique.
- Yjs updates are idempotent: re-sending an already-applied update is a no-op on the server (`applyUpdate` returns `false`, `server/store.js:99`). This makes content retry safe; the hard part is *knowing* what is covered.
- Deletion (4004) during pending work must end in a clear state, and a deleted id is never reused (`server/store.js:68`).

## Four outcomes to model

1. rejected before persistence (400/413 → 1008, or storage failure → 1011);
2. persisted and acknowledged;
3. persisted, acknowledgment lost (socket dropped after `persist`);
4. still unknown (no response yet).

## Exercises

**BW-06A — the contract.** *Goal:* one page defining the acknowledgment: identifier, what it covers, when it is sent relative to `persist`, what the client keeps until it arrives, and what survives a server restart.
*Check:* covers every item in the BW-06A rubric in [review-02](review-02-lifetimes-editor-and-capstone.md); uses neither `version` nor `updatedAt` as the receipt.

**BW-06B — schedules in the lab.** *Goal:* extend the phase model ([chapter 07](07-phase-model-and-falsifiable-claims.md)) in a **new** file to support two pending batches and a delete during uncertainty.
*Check:* `node --test` on your new test file passes, and includes a test that fails if a client marks a batch rejected merely because a `disconnect` event arrived.

# 22. Receipts and retry (design)

**Motivating facts.** No request id, receipt, or retry record exists in the server. Content retries are safe without one because `applyUpdate` returns `false` for an update that changes nothing (`server/store.js:99`). Metadata retries are not: a retried rename gets 409 (chapter 13), and a retried delete gets 404.

## Where receipts would help

Metadata commands. A client could send `requestId` with `PATCH`/`DELETE`; the server stores `{ requestId → response }` **in the same record write** as the change. A retry with the same `requestId` returns the stored response instead of 409/404.

## Decisions

1. **Scope:** per document, per actor (once chapter 14 exists).
2. **Fingerprint:** a hash of method + path + body. Same id + different fingerprint → 422, not a silent replay.
3. **Atomicity:** effect and receipt in one `persist` call, so no crash can leave one without the other. (A separate receipts file would reintroduce the problem.)
4. **Retention:** how long, and what a retry after expiry gets.
5. **Compatibility:** the `body` allow-list (`server/index.js:46-52`) rejects unknown keys, so old servers would 400 a new client's `requestId` — clients must be upgraded after the server.

## Exercises

**BW-22A — the matrix.** *Goal:* for effect committed/absent × receipt committed/absent, describe what a retry sees.
*Check:* you identify the two inconsistent cells (effect without receipt → duplicate or 409; receipt without effect → false success) and show why a single `persist` of both prevents them.

**BW-22B — four retries.** *Goal:* specify responses for: lost response then identical retry; identical retry twice; same id with a different title; retry after expiry.
*Check:* compare with the rubric in [review-08](review-08-durability-and-protocol-evolution.md); your design changes nothing about content updates.

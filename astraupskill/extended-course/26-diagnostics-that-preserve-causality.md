# 26. Diagnostics (design)

**Motivating facts.** The server logs in exactly two places, both only for unexpected errors: `logger('Document request failed:', error)` (`server/index.js:165`) and `logger('Collaboration update failed:', error)` (`:283`). Every `DocumentError` (400/404/409/413, presence rejections) is silent. WebSocket close reasons are generic (`:286`). There are no request ids, no metrics, and no timing. The one startup line is `console.log` of the listening address (`:349`).

## What an operator cannot answer today

- "Why did Alice's socket close?" — 1008 has one generic reason for a dozen causes.
- "Did that 1011 happen before or after the write?" — the log has the error but not the phase (chapter 21).
- "How long do writes take?" — not measured.

## A minimal event vocabulary

| Event | Emitted at | Fields | Never include |
| --- | --- | --- | --- |
| `update.rejected` | `catch` with `DocumentError` | doc id, socket id, reason code | document text |
| `update.persisted` | after `persist` returns | doc id, bytes, duration ms | text |
| `update.failed` | `catch` with `storageFailure` | doc id, phase, error class | text, file paths in client output |
| `metadata.conflict` | 409 | doc id, expected vs actual version | titles if they may be private |

Rates need denominators: "rejected updates per 1 000 received", not a raw count.

## Exercises

**BW-26A — two 1011 incidents.** *Goal:* list the evidence that would distinguish "failed before persist" from "failed after persist".
*Check:* you name the file's `updatedAt`/hash after the incident and a phase field in the log, and you write a support reply that does not promise the edit was lost.

**BW-26B — three metrics.** *Goal:* define acceptance rate, write latency, and reconnect rate with explicit numerator, denominator, and emission point.
*Check:* each emission point cites a line in `server/index.js` or `server/store.js`. Compare with [review-09](review-09-operations-and-independent-capstones.md).

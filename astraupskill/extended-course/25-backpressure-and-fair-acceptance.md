# 25. Backpressure (design)

**Motivating facts.** Each message is handled synchronously to completion, including a whole-document write for a changed update (`server/index.js:193-288`, `server/store.js:90-107`). `send` checks only `readyState` (`server/index.js:66-68`); there is no check of `socket.bufferedAmount`, no per-connection rate limit, no connection limit, and no per-room limit. The only caps are per message (1 MiB) and per document (8 MiB) — chapter 11.

## Three distinct pressures

| Pressure | Symptom | Lever |
| --- | --- | --- |
| one room sends many updates | event loop busy writing that room's file; every other room waits | per-room queue + batching writes |
| one slow reader | its socket buffer grows with every broadcast | cap `bufferedAmount`; close and let it resync (Yjs sync recovers missed content) |
| presence churn | awareness fan-out on every cursor/name change | rate-limit type-1 messages per socket |

Closing a slow reader loses nothing: on reconnect, sync step 1/2 sends whatever it missed. Dropping a *sender's* update is different — the sender's edit would be lost from the server unless the client resends.

## Exercises

**BW-25A — budget table.** *Goal:* five workloads (large doc/two editors, small doc/fifty editors, one fast typist, one slow reader, presence churn) × which current limit applies × what is unbounded.
*Check:* for every row you cite a line from chapter 11's table or state "no limit" — and the slow-reader row says "no limit".

**BW-25B — slow-consumer policy.** *Goal:* specify the threshold, the close code, and the client's behaviour.
*Check:* the policy uses `bufferedAmount`, separates presence from content, and relies on sync for recovery. Compare with [review-09](review-09-operations-and-independent-capstones.md).

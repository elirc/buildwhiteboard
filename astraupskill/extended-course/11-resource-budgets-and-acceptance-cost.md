# 11. Resource budgets and acceptance cost

BuildWhiteboard has several numeric limits, each attached to a different representation and operation. A performance or abuse-resistance review must keep those limits separate. A maximum document state does not automatically bound parsing work per second, total stored documents, or broadcast pressure from many connected peers.

Read [server/index.js](../../server/index.js), [server/store.js](../../server/store.js), and the import path in [App.tsx](../../client/src/App.tsx). Create a budget table containing unit, enforcement point, rejection behavior, and what remains unbounded by that particular limit.

## Four size domains

The HTTP metadata body collector uses sixteen kibibytes of received bytes as its threshold. The WebSocket server is configured with a one-mebibyte maximum payload. The store defaults to eight mebibytes for the fully encoded candidate document state. The browser import feature refuses files larger than 256 kibibytes before reading them.

Those numbers cannot be compared as if they were one hierarchy of text lengths. A metadata body includes JSON syntax and encoded Unicode. A WebSocket message contains protocol framing and an update. A stored Yjs state includes collaborative structures beyond visible Markdown. A file import is raw file bytes before conversion into text and then collaborative edits. Each limit protects a particular boundary.

The title validator adds a one-hundred-character limit after trimming a JavaScript string. As earlier chapters noted, this is not a grapheme count or the same unit as Buffer byte length. A product requiring user-perceived character limits should specify and test that rule separately.

## Candidate construction has real cost

For each changed update, applyUpdate creates a candidate Y.Doc, encodes live state, applies that encoding to the candidate, applies the incoming update, encodes the candidate, encodes previous live state again for comparison, serializes a record, writes a temporary file, renames it, and finally applies the incoming update to live state. This design prioritizes a clear acceptance boundary, but its work grows with document state.

A small incoming edit can therefore trigger whole-state work. Measuring only incoming payload size would miss much of the CPU, allocation, and storage cost. A benchmark should record encoded state size, incoming update size, acceptance duration, and peer count separately. Do not infer scalability from a one-character test against an empty document.

Synchronous filesystem calls also occupy the process's event loop during their execution. Replacing them with asynchronous calls can improve responsiveness but introduces coordination questions from chapter two. Performance changes must preserve acceptance ordering, metadata interaction, and failure recovery. A faster path that publishes before storage is a contract change, not a free optimization.

## Broadcast cost depends on room population

After acceptance, the server sends the message to every socket in the room, including the sender through the loop. The send helper checks readyState OPEN and invokes socket.send. The inspected helper does not implement an explicit application-level bufferedAmount threshold or per-peer queue policy.

This does not prove that every slow peer causes a production failure. It identifies a missing application-level budget decision to investigate. A proposed policy could disconnect persistently slow peers, cap queued bytes, or reduce update frequency under a documented rule. Each choice affects user recovery and should preserve accepted content while explaining transport loss.

Presence updates also fan out through awareness events. A document with little text but many rapidly changing presence profiles can consume resources differently from a large document with two quiet editors. Separate content and presence workloads in your experiment instead of reporting one messages-per-second number.

## Stored population and room population differ

The store loads every selected JSON record at startup into a Y.Doc, including tombstones represented by their encoded empty state. The active rooms map is created lazily when sockets connect and removed when the last socket closes. A server can therefore have many stored documents and few active rooms, or one active room with many sockets.

Startup time and memory should be measured against stored records and encoded sizes. Broadcast pressure should be measured against active sockets and update rates. Tombstone retention is another resource policy: keeping identities reserved prevents stale reuse, but indefinite retention needs capacity planning or an explicit archival design. Deleting old tombstones casually would weaken the identity contract.

## Plan a bounded measurement

Choose three synthetic document sizes and two peer counts small enough for a local experiment. Warm the process deliberately, then measure several accepted updates at each configuration. Record median and a tail statistic only when the sample size supports them. Preserve exact runtime version and environment context rather than claiming universal performance from one workstation.

Assertions must accompany timings. Verify resulting text, accepted file state, room isolation, and no duplicate or missing edit. A benchmark that gets faster by skipping a write or omitting a peer has failed correctness. Keep the workload deterministic enough that you can compare before and after behavior, not just elapsed time.

The current course does not execute this load experiment. It supplies the source-grounded cost model and evidence plan. The existing small integration tests establish selected behaviors, not throughput under every resource limit.

## Independent practice

**BW-11A, eight points:** Fill the budget table for HTTP body, WebSocket payload, encoded state, file import, and title length. For each, give one quantity it does not bound.

**BW-11B, six points:** Draw the work sequence for a one-character accepted edit in a large document. Propose one optimization and list the acceptance/failure invariants its test must retain.

**BW-11C, six points:** Design a bounded experiment distinguishing large state, many peers, and presence churn. Include correctness assertions and an honest statement of what a successful run would not prove.

Use [the separate review](review-05-envelopes-budgets-and-tests.md), then continue to [test-layer evidence](12-tests-as-bounded-evidence.md).

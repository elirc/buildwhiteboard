# 25. Backpressure and fair acceptance

The current server bounds an individual HTTP body, WebSocket payload, and encoded document state, but those limits do not define a complete overload policy. In [index.js](../../server/index.js), the send helper checks that a socket is open and calls send. In [store.js](../../server/store.js), accepted content work includes cloning, applying, encoding, comparing, and synchronous persistence. This chapter designs a proposed admission and backpressure policy around those concrete costs. It does not claim the current code has queues, per-user quotas, or slow-consumer eviction. Answers are in the [separate review](review-09-operations-and-independent-capstones.md).

## Capacity has several dimensions

An individual message can be small while the aggregate rate is overwhelming. A room can have modest text but many connected clients. A client can receive more updates than its connection drains. The process can spend most of its time repeatedly encoding large state even when every payload is valid. Therefore, define budgets for incoming message rate, document-state size, active connections, queued outbound bytes, and expensive acceptance work separately.

The current single-process synchronous store has an important scheduling consequence: while it performs synchronous work, other JavaScript callbacks cannot advance on that event loop. A request timeout setting does not preempt a synchronous encode or file write midway through its execution. A proposed timeout can bound an asynchronous wait or reject before work begins, but it should not be described as a CPU interrupt for arbitrary synchronous code.

Begin with a workload table rather than an arbitrary requests-per-second target. Include many small edits to one large document, many rooms with occasional edits, one slow receiver in a busy room, repeated unchanged updates, and frequent metadata operations. Each stresses a different part of the system. A capacity plan that tests only one small document on one client may miss the cost of full-state encoding and fanout.

## Admission before expensive work

A proposed server can reject or defer work before creating a candidate document when a budget is exhausted. The admission decision should be cheap enough that rejected work does not consume the resource it is meant to protect. For example, a per-connection message counter can be checked before decoding a large update, while a global work queue can limit the number of accepted expensive jobs awaiting execution.

However, admission needs an identity and fairness policy. A per-socket limit can be bypassed by opening many sockets unless connection creation is also controlled. A per-room limit can protect the process while allowing one busy participant to crowd out others in that room. A per-user limit requires an authenticated user boundary absent from the current application. State the chosen scope and its limitations instead of calling every quota a user limit.

If work is queued, define whether authorization and document existence are checked again at execution time. A document might be deleted or a proposed membership revoked while an update waits. Admission is not permanent permission. The execution boundary must still enforce current lifecycle and authority rules, using the policy developed in the earlier revocation chapter.

## Slow receivers are a separate problem

An accepted update may be ready for broadcast while one receiver cannot keep up. The current send helper does not show an application-level threshold for buffered outbound data. A proposed design can observe queue growth and close or pause a slow connection under a documented policy. Dropping arbitrary collaborative updates without a recovery protocol can leave a client missing required state, so the policy must explain how it resynchronizes.

For a state-synchronizing protocol, disconnecting a persistently slow consumer and requiring a fresh synchronization may be safer than retaining an unbounded queue. That choice still has user-visible costs: the client may repeatedly reconnect, lose presence continuity, or become temporarily unable to edit. Avoid a feedback loop where immediate reconnects create even more load. A retry delay and bounded recovery behavior belong in the proposal.

Presence can have a different policy from durable content. A newer presence state may supersede an older cursor or display-name update, whereas accepted content changes cannot be discarded on the same rationale. Coalescing ephemeral updates can be reasonable if the protocol preserves ownership and clock rules. The current awareness handling has those rules; a proposed queue must not reorder or merge messages in a way that lets stale states defeat them.

## Fair scheduling across rooms

Imagine room Alpha sends one hundred updates while room Beta sends one. A single global FIFO can force Beta behind a long Alpha burst. A proposed round-robin scheduler across rooms can improve fairness, but it must preserve the necessary ordering within each room and bound the total queued work. A priority policy for metadata or deletion may also be useful, yet it needs a clear rule for already admitted updates.

Deletion is particularly instructive. If it jumps ahead of queued content, those later-executed updates should fail against the tombstone rather than revive the document. If deletion waits behind all queued content, an overloaded room may delay a user-visible destructive action for a long time. Neither ordering is automatically correct for every product; the service must choose and expose a coherent acceptance order.

A fair scheduler does not increase total capacity by itself. It distributes waiting and protects latency for small workloads. Measure queue delay, service time, rejection rate, and per-room distribution separately. A lower average latency can hide starvation of a minority of rooms, so include tail observations and bounded fairness assertions in the experiment design.

## A queue model laboratory

Create an isolated model with two rooms, a bounded queue per room, a global maximum, and one worker that accepts one job per step. Each job has an ID, room, and operation kind. Add deletion as a state transition that causes later content jobs for that document to be rejected. The model should report admitted, rejected, executed, and superseded operations distinctly.

Test a burst in one room followed by a job in another, global saturation, per-room saturation, deletion while work waits, and a simulated slow receiver whose outbound budget is exceeded. This is a scheduling model, not a benchmark. It cannot estimate actual Yjs cost or disk throughput. Its value is proving that your stated ordering and boundedness rules are internally consistent before attempting an integration.

Keep overload responses separate from accepted-operation results. A job rejected before acceptance should not receive a success receipt. A job accepted and persisted but unable to reach a receiver remains accepted; disconnecting that receiver does not roll back the document. This distinction connects backpressure to the receipt protocol rather than treating network congestion as a storage transaction.

## Exercises

**BW-25A, eight points:** Create the workload and budget table for five scenarios. Identify which current limits apply and which aggregate resource remains unbounded by those limits. Explain why requestTimeout does not preempt synchronous store work.

**BW-25B, six points:** Specify a fair queue policy for two rooms, including deletion ordering and revalidation at execution. Give a deterministic trace demonstrating that a busy room cannot indefinitely starve a quiet one under your stated assumptions.

**BW-25C, six points:** Design a slow-consumer policy that separates presence from content and defines resynchronization after disconnection. State what happens to accepted content and why arbitrary message dropping is not an adequate recovery strategy.

## Exit evidence

Your proposal should bound memory and waiting without confusing rejection, persistence, and delivery. A reviewer should be able to identify the owner of each queue and the exact event that releases its budget. If a queue can grow without an owner, maximum, or expiry rule, the overload policy is incomplete even when every individual message passes validation.

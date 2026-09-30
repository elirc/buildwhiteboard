# 26. Diagnostics that preserve causality

An incident can include a failed file write, a closed socket, a reconnecting UI, and a stale list. Those observations are related, but they are not interchangeable explanations. The current server accepts an injected logger and uses it on selected failure paths in [index.js](../../server/index.js). The client displays errors and status in [App.tsx](../../client/src/App.tsx). This chapter designs a proposed diagnostic vocabulary that preserves causality without recording document content. Use the [review](review-09-operations-and-independent-capstones.md) after your own analysis.

## Start with an evidence ledger

For each observation, record who observed it, when, through which channel, and what it directly establishes. A client saw close code 1011. The server logger received an exception. A destination record retained its old hash. Another client did not display the attempted text. These are four observations, not one automatically proven story.

The current WebSocket handler tracks whether it entered the accepting-update path and classifies a non-DocumentError failure there as a storage failure for logging and close behavior. That classification is useful operationally, but its flag is not a forensic proof that the filesystem was the exact cause. An unexpected exception elsewhere in that acceptance path can enter the same category. The diagnostic label should guide investigation while preserving the underlying error and phase evidence.

Likewise, a 1008 policy close can cover invalid protocol or rejected application input, depending on the path. A 4004 close is used for document deletion. The client has explicit terminal handling for that deletion code. A generic reconnecting state does not tell the user whether the prior update was rejected, accepted without observation, or still uncertain. A proposed support workflow should avoid inferring acceptance solely from a status label.

## Correlation without identity confusion

A request ID connects logs for one HTTP request. A connection ID connects events during one socket lifetime. A document ID identifies the room's resource. An operation ID in the proposed receipt protocol identifies one immutable attempted effect. These should not be collapsed into a single field because their lifetimes and uniqueness rules differ.

For example, a reconnect creates a new connection while retrying the same operation. A support engineer needs both facts to understand that the second connection is recovering earlier uncertainty. Conversely, one connection can carry many operations. Logging only a connection ID makes it difficult to identify which effect reached the acceptance boundary before a failure.

The current application does not implement all these structured correlation fields. This chapter proposes them. If a client supplies an ID, treat it as untrusted input with bounded syntax and length; do not let it inject arbitrary log lines or become an authorization credential. Server-generated IDs can improve correlation, but they still need propagation through the relevant phases to be useful.

## Event names tied to boundaries

Define events such as update_received, update_rejected, update_persisted, update_broadcast_attempted, and connection_closed. Each name should correspond to a precise point in control flow. Avoid update_saved if the event fires before persistence completes, and avoid update_delivered merely because send was called. Delivery to a browser, application of an update, and user observation are stronger claims than placing bytes into an outbound path.

For each event, specify stable fields: timestamp, document scope, operation or connection identity when available, phase, result category, duration, and bounded error code. Do not include raw Markdown or full collaborative update bytes in ordinary logs. Those payloads can contain private content and are often unnecessary to identify the failing boundary. A controlled forensic capture can have a different explicit policy, but it should not be the default diagnostic stream.

Measure durations with a clock appropriate to elapsed time rather than assuming wall-clock timestamps are monotonic. Wall clocks are useful for correlating human timelines, while elapsed durations need protection from clock adjustment. The current code does not expose a full metrics system, so this is a design requirement for a proposed instrumented adapter rather than a description of existing measurements.

## A failure chronology

Construct an incident with these facts: a sender attempted update U, the server entered candidate validation, persistence threw, the server logged an acceptance-path failure, and the sender received a 1011 close. A peer retained old text and the destination file hash remained unchanged. This set supports a narrow conclusion that the tested failure before successful persistence did not change accepted state in that scenario.

Now remove the file-hash observation and move the injected failure after persistence. The same close code no longer supports the same rollback conclusion. The diagnostic report should say the outcome requires checking stored state or a receipt, not that all 1011 closes mean no effect. This exercise is deliberately about changing one premise while leaving the visible symptom similar.

A good incident template contains known facts, supported conclusions, unresolved questions, and next evidence. It should not force every incident into one root cause before enough information exists. An unresolved acceptance outcome is a legitimate result, especially when the protocol lacks operation receipts. Honest uncertainty directs the next check; false certainty can cause harmful retries.

## Metrics and their denominators

A rejection rate needs a denominator: all received frames, all decoded content updates, all authorized attempted operations, or all unique operation identities. These produce different numbers. A reconnecting client may resend the same update many times, so frame counts can overstate distinct user actions. Similarly, a persistence latency histogram should identify whether it includes validation, encoding, file write, rename, or the entire acceptance path.

Define a dashboard from questions rather than available counters. To ask whether users are waiting on storage, measure the relevant phase and queue delay separately. To ask whether one room dominates work, aggregate by a bounded room classification or carefully controlled identifier dimension. Unbounded high-cardinality labels can make metrics expensive and expose identifiers unnecessarily. The proposal should specify which dimensions are safe and useful.

Do not derive a service-level success rate from HTTP responses alone when most content traffic uses WebSockets. Metadata request success and collaborative content acceptance are separate populations. A composite user journey metric can combine them only after defining the journey and observation window. Otherwise, a healthy list endpoint can hide a failing content path.

## An incident exercise without live traffic

Create a synthetic event ledger for three cases: validation rejection before persistence, persistence failure, and accepted update with lost response or connection. Include enough fields to distinguish phases but no document content. Ask another learner to classify the outcome and list missing evidence. If they can infer an answer only from a suggestive event name, improve the ledger so the evidence itself supports the conclusion.

Then deliberately remove one event from each ledger. The correct analysis should become less certain where appropriate. This tests whether the diagnostic design supports causal reasoning or merely encourages a familiar narrative. A system that reports unknown honestly can still be operable if it provides a clear recovery query; a system that confidently mislabels accepted work as rejected is much harder to trust.

## Exercises

**BW-26A, eight points:** Define an event vocabulary for the current acceptance path and a proposed receipt extension. Identify the exact emission boundary and forbidden payload fields for each event. Explain why send-called is weaker than delivered.

**BW-26B, six points:** Compare two 1011 incidents: failure before persistence and failure after the stored effect. List the evidence needed to distinguish them and write a cautious support conclusion for an incomplete ledger.

**BW-26C, six points:** Design three metrics with explicit denominators and phase boundaries. Include one measure for content acceptance, one for queue or storage delay, and one for reconnect behavior. Explain why HTTP success alone is insufficient.

## Review standard

The best diagnostic design reduces uncertainty while resisting invented certainty. It preserves operation identity across reconnects, separates phases, limits payload exposure, and makes every metric's population explicit. Those properties matter more than the number of log lines produced.

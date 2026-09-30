# 22. Proposed receipts and retry fingerprints

BuildWhiteboard currently synchronizes Yjs updates without an application-level receipt identifying each user operation. The UI explicitly says Live is not a per-edit disk-save receipt. This chapter designs a possible extension; none of its receipt fields or retention policies should be mistaken for existing behavior. Begin with the update path in [index.js](../../server/index.js), the acceptance method in [store.js](../../server/store.js), and the explanatory UI in [App.tsx](../../client/src/App.tsx). Review answers are [separate](review-08-durability-and-protocol-evolution.md).

## Define the unit being acknowledged

A user keystroke, a Yjs transaction, an encoded update, a WebSocket message, and a persisted full-state snapshot are not necessarily the same unit. Before assigning an operation ID, decide which one the receipt names. A receipt for a transport message can establish acceptance of those message bytes. It does not automatically mean every human action that contributed to the document has an independently queryable result.

For this design exercise, choose a client-generated operation envelope containing a document generation, an operation ID, and exact update bytes. The server receipt names that envelope and the accepted result. The generation is a proposed identity boundary for future lifecycle policies, not the current metadata version. If deletion permanently reserves IDs as today, the generation may be constant for a document's lifetime; if a future service permits ID reuse, it becomes essential to avoid confusing old updates with a new document.

The client must retain the same operation ID and the same bytes when retrying that envelope. Generating a new ID on every reconnect makes deduplication ineffective. Reusing an ID with changed bytes creates an ambiguity that the server must reject or explicitly resolve. A receipt system is not merely a dictionary of recent IDs; it is a contract connecting identity to a particular attempted effect.

## Choose a fingerprint deliberately

The simplest fingerprint in this exercise covers exact encoded bytes plus the document identity and protocol version. That supports a clear rule: the same operation identity with the same fingerprint can recover the previous result; the same identity with a different fingerprint is a conflict. A cryptographic digest can compact the retained comparison value, but the design must specify the canonical input and collision assumptions. The word hash alone is not a complete protocol.

Do not casually replace exact-byte identity with the visible final text. Two Yjs updates can produce the same visible string while carrying different structural history or effects relevant to later synchronization. Conversely, an equivalent logical update might have a different transport encoding under a changed serialization scheme. If the service wants semantic equivalence, it must define and test that equivalence separately. Exact bytes are a narrower and easier-to-audit starting contract.

Also distinguish envelope identity from authentication. A client-supplied operation ID is not proof of actor identity or permission. The receipt lookup must remain scoped to an authorized document and, where appropriate, an actor or client namespace. Otherwise, predictable IDs could disclose another user's operation result or allow one client to interfere with another's retry identity. This extends the membership proposal from earlier chapters without claiming the current server already authenticates users.

## Work the four basic outcomes

First delivery of a valid authorized operation can be accepted and recorded. An identical retry can return the retained receipt without reapplying the application-level operation. A retry with the same ID but different fingerprint can return a specific conflict. A lookup after the retention window expires needs an explicit policy rather than silently pretending the operation never existed.

The fourth case is often neglected. If the server forgets receipts after a day but clients can retry after a week, an old operation may appear new. Yjs may make some repeated update effects idempotent at its own level, but that does not automatically cover new side effects such as billing, audit events, notifications, or monotonic acceptance counters. The receipt retention policy must match the supported retry horizon and any irreversible effects coupled to acceptance.

A proposed client can distinguish retryable uncertainty from a definitive conflict. Network failure after submission is uncertain. A same-ID/different-fingerprint response is a protocol error requiring investigation or a new deliberate operation identity, not a reason to mutate the old receipt. A permission denial may change over time, so decide whether denied attempts are retained and under what scope. The answer can vary, but it must not accidentally freeze a temporary authorization state forever.

## Atomicity between effect and receipt

The critical design question is what happens if the document effect commits but the receipt does not, or the receipt commits but the effect does not. Either split undermines recovery. A receipt claiming success before the effect is durable lies to the client. An effect without a discoverable receipt can be repeated or remain uncertain. The proposed implementation needs an atomic authority for both, or a carefully specified recovery log that makes incomplete states resolvable.

With a database, one possible design stores the accepted document change and receipt in the same transaction, subject to appropriate uniqueness constraints. With files, adding a second receipt file next to the document file does not automatically create atomicity across both renames. A write-ahead journal or another recovery protocol would be needed to coordinate them. Do not present a pair of ordinary file writes as equivalent to a transaction.

The existing store persists a single record per document. A teaching prototype might include bounded receipt information inside the same record, but then record growth, pruning, contention, and cross-process coordination become part of the design. This can be a useful experiment, yet it still inherits the storage durability assumptions discussed in the previous chapter. Packaging two facts in one JSON object does not establish a stronger machine-failure guarantee by itself.

## Lost responses and client recovery

Trace operation K with fingerprint F. The server accepts it and commits the effect plus receipt. The response is lost. The client retains K and F, reconnects, and resubmits or queries according to the protocol. The server finds the retained matching result and returns it. The client can now mark that operation acknowledged without inventing a new effect.

Now change only the retry payload to fingerprint G. The server must not return success as though G were accepted under K. It should report the identity mismatch using a stable protocol error. This is especially important if the user kept typing while the first response was uncertain. New text belongs to a new operation; it must not replace the payload of a pending operation merely because the client uses one mutable variable for the latest draft.

A robust client queue therefore separates immutable pending envelopes from the current editable document. It may batch new changes into later operations, but it preserves the bytes associated with each outstanding ID. The queue's UI can show pending, accepted, and acknowledged states without treating them as interchangeable. The existing educational acceptance model introduces this distinction at a small scale; the proposed protocol adds persistence and identity requirements around it.

## Protocol compatibility

The current server understands particular Yjs message types. A new receipt envelope cannot simply be inserted into arbitrary existing messages and assumed to work with unmodified providers. The design must specify negotiation or a separate channel, versioning, fallback behavior, and how old clients behave when the extension is unavailable. A course implementation should begin as an isolated model or explicitly separate adapter, not by silently changing production protocol expectations.

Compatibility also includes error semantics. A client should be able to distinguish unsupported protocol from rejected update and lost connection. If a fallback mode lacks per-operation receipts, the UI must downgrade its claims rather than continuing to display the stronger guarantee. This is a product-visible capability difference, not merely an internal serialization detail.

## Exercises

**BW-22A, eight points:** Define a receipt envelope and fingerprint input for this project. Explain why visible text alone is insufficient, how actor/document scope is enforced in the proposed design, and what a same-ID/different-payload retry returns.

**BW-22B, six points:** Draw the effect/receipt atomicity matrix with four combinations of committed or absent. Identify the two inconsistent states and propose one storage design that prevents or recovers them. Explain why two unrelated file writes are insufficient.

**BW-22C, six points:** Trace a lost response, an identical retry, a changed-payload retry, and an expired receipt. Specify client behavior and retention assumptions for each. Include a compatibility rule for clients that do not support the extension.

## Independent design checkpoint

Before moving on, write the strongest sentence your proposed receipt allows the UI to say. Then list every prerequisite for that sentence: authenticated scope if required, immutable operation identity, fingerprint definition, effect/receipt atomicity, durability level, retention, and protocol support. If one prerequisite is absent, narrow the sentence. A receipt is valuable because it reduces uncertainty through evidence, not because the interface uses a reassuring word.

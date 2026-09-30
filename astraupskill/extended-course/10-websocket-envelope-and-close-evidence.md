# 10. WebSocket envelopes and close evidence

A valid connection does not make every subsequent frame valid. BuildWhiteboard parses a binary application envelope containing a message type, then branches into Yjs sync or awareness behavior. Understanding that parser helps distinguish malformed input, unavailable documents, and unexpected storage failures without treating every closed socket as the same incident.

Read the upgrade handler and message listener in [server/index.js](../../server/index.js). Use [the server tests](../../server/test/documents.test.js) as a source of bounded fixtures. This chapter specifies new prediction cases; it does not contact a running server.

## Upgrade and message validation are separate

During upgrade, the server checks origin, derives and validates the room id from the URL, and calls store.require. Only then does it hand the connection to WebSocketServer. An unknown or deleted document can therefore be rejected before a WebSocket session exists. That outcome is an HTTP rejection on the upgrade request, not an application close frame after successful join.

Once connected, each incoming message must be binary. A text message closes with code 1003 and a binary-required reason before the decoder path. For binary input, the handler calls store.require again. This repeated requirement matters when a document becomes unavailable after joining. A successful earlier upgrade is not permanent proof that later operations remain valid.

The outer envelope's first variable-length integer selects the message type. Type zero is sync, type one is awareness update, and type three requests awareness state. Unknown types throw a DocumentError and enter policy-style closure. Do not infer support for another library's message type merely because the dependency can decode it elsewhere.

## Sync has another subtype

For sync messages, the handler reads a subtype and a byte-array payload, then rejects trailing envelope data. A sync-step-one request generates sync-step-two data from the accepted server document and the supplied state vector. It does not pass through applyUpdate as a write.

Sync-step-two and update subtypes set acceptingUpdate true and call store.applyUpdate. A true result triggers broadcast of the update payload to room sockets. An unchanged result suppresses that broadcast branch. Unknown sync subtypes reject. This is a concrete distinction between a read-like synchronization exchange and a candidate write attempt.

The parser consumes the expected envelope before calling the store, so a valid update followed by extra trailing data rejects before normal acceptance. A test that only sends valid messages cannot establish strict framing. A malicious or buggy sender can exploit ambiguity when one parser accepts a prefix and ignores the rest; the existing sync branch explicitly checks for remaining content.

## Error classification depends on phase and type

The catch computes storageFailure as acceptingUpdate and error not being DocumentError. Such failures are logged and close with code 1011 and a persistence-failed reason. Other caught errors close with code 1008 and a generic invalid-or-unavailable reason. The flag therefore records that the handler was attempting an update, not an independent filesystem diagnosis.

An oversized resulting state is a DocumentError and follows the 1008 branch, even though it arose inside applyUpdate. A thrown unexpected persist error after acceptingUpdate is set follows 1011. A parser error before that flag is set follows 1008. A learner should classify by the actual expression rather than by an English guess about whether something feels like storage.

An unexpected error after persistence but before all broadcasts could also occur within the flagged region. The close code cannot prove that the file stayed unchanged. This connects directly to the acknowledgment capstone: a client needs stronger operation evidence to classify an uncertain write than a generic transport closure.

## Awareness query differs from awareness update

Type one parses its nested update, validates count and profile entries, rejects trailing data, applies ownership rules, then updates Awareness. Type three responds with all known awareness states. The visible type-three branch does not perform the same explicit trailing-data check as the sync and awareness-update branches. A proposed uniform-envelope validator would need to decide whether to tighten that behavior and test compatibility.

Do not overstate this observation as a demonstrated exploit. It is a parser consistency question grounded in the branch structure. A useful characterization sends a valid type-three request with additional bytes in an isolated fixture and records current handling. The result can guide a focused hardening proposal without changing the application during course authoring.

## Construct a parser ledger

For each fixture, record upgrade accepted or rejected, binary flag, outer type, subtype if applicable, payload parse result, trailing content, store call, and close category. Use one malformed dimension at a time. A frame with unknown type and malformed payload does not exercise payload parsing because the type branch rejects first.

Use small byte arrays and protocol encoders where possible. A test that manually builds every byte can be useful for malformed cases, but ordinary valid fixtures should share the actual encoding contract rather than guessing integer layouts. Conversely, a test that uses only a high-level provider may never generate the malformed boundary you want to characterize.

## Independent practice

**BW-10A, eight points:** Trace unknown room upgrade, text frame, sync-step-one, changed update, unchanged update, and unknown subtype. Separate HTTP upgrade outcomes from WebSocket close outcomes.

**BW-10B, six points:** Classify malformed envelope, oversized resulting state, unexpected persist failure, and a failure after possible acceptance. Explain why close code alone cannot establish rollback.

**BW-10C, six points:** Specify a trailing-data characterization for each supported outer type. Propose a uniform parsing policy and identify which current branch would require additional checking.

Review in [the protocol and test-scope guide](review-05-envelopes-budgets-and-tests.md). Continue to [resource budgets](11-resource-budgets-and-acceptance-cost.md).

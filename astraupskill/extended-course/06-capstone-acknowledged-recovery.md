# 06. Capstone: design acknowledged recovery

The opening course culminates in a proposed feature: show a user whether a specific local edit has been accepted by the server's persistence path, and recover honestly when the acknowledgment is lost. This feature is not present merely because the provider reports Live. Your task is to define a coherent protocol, demonstrate it in an isolated model or lab, and specify the integration evidence needed before application adoption.

Base the proposal on [the current acceptance path](../../server/store.js), [the server protocol adapter](../../server/index.js), and [the current client lifetime](../../client/src/App.tsx). Preserve document metadata conflicts and tombstones. Do not replace the collaboration protocol with whole-string last-writer-wins updates just to make acknowledgments easier to count.

## Define what is acknowledged

An acknowledgment needs an identity and a meaning. It could acknowledge an application-level attempt id after the server accepts the update, a server revision associated with accepted state, or another explicitly defined representation. A bare boolean saved is insufficient when multiple local edits are pending. The client must know which work the message covers and which newer work remains unacknowledged.

The existing metadata version is not an adequate substitute because content updates do not increment it. updatedAt is also insufficient as a unique receipt: clock resolution, equal timestamps, and concurrent operations complicate identity. A proposal can add a separate content acceptance sequence, but must decide its scope, persistence, restart behavior, and relationship to document deletion.

For a first model, use one document identity plus an attempt id and a monotonically assigned acceptance sequence. Treat these as invented protocol fields, clearly labeled proposed. The model should not imply that Yjs update bytes have a convenient one-to-one relationship with a user's conceptual keystroke. Batching, retries, and combined changes can alter that mapping.

## Distinguish four outcomes

An update may be rejected before storage, accepted with acknowledgment delivered, accepted with acknowledgment lost, or still pending with outcome unknown. The client should retain a local pending ledger until it has evidence sufficient to classify the attempt. A socket disconnection by itself cannot tell it whether the server crossed the persistence boundary.

If the acknowledgment is lost after acceptance, retry must not create a different logical operation or corrupt the text. A receipt lookup or replay response can help, but its retention period and storage boundary need definition. If receipts are in memory and the server restarts, the protocol must explain what uncertainty remains. Do not call such a model durable deduplication merely because duplicate ids are recognized during one process lifetime.

A rejected update should leave accepted server state unchanged under the chosen failure boundary. The sender may still hold speculative text. The recovery UI can offer export, retry after availability returns, or reconnect with a clear explanation. Automatically deleting local text to match the server would be a product decision with data-loss implications, not a neutral synchronization step.

## Preserve lifecycle and deletion

An acknowledgment for an old session must not mark a new session saved. Include document identity and session ownership in the client transition model. The same room name reopened after a connection restart still needs a deliberate rule for matching pending attempts. If ids remain nonreusable after deletion, the tombstone helps prevent stale updates from becoming content in another document.

Test deletion while an edit waits for acceptance and deletion after an edit is accepted but before acknowledgment delivery. The protocol should define whether the old receipt can still be queried and what the UI says about a deleted document. A successful prior edit does not imply the document remains active forever.

A proposed authorization feature adds another dimension: a collaborator can lose access while connected. Acknowledgment design must not bypass later access policy by letting an old session replay arbitrary work. This capstone can record that as a dependency rather than implement accounts. Its narrow result should remain honest about the unauthenticated current server.

## Build a deterministic laboratory

Use an owned temporary store or an in-memory protocol model. The opening educational model in this course can help with scheduling vocabulary, but real integration requires the actual store and WebSocket adapter. Inject controllable gates at before persistence, after persistence, and before acknowledgment delivery. Release them explicitly from the test rather than hoping a timeout reproduces the ordering.

Record local speculative text, accepted server text, stored bytes or record identity, acknowledgment ledger, and visible status. A complete scenario should explain every observation. For lost acknowledgment, the server can be ahead of the client's confirmed ledger without either side having malformed data. The recovery protocol's job is to resolve that difference without inventing another edit.

Use small distinct text tokens such as A and B. They make duplication or loss visible. A long document containing repeated prose can hide an extra insertion, and performance measurements are outside the first correctness slice. Once semantics are established, a later bounded load experiment can measure acceptance latency and queue depth separately.

## Review the storage extension

If receipts and content are persisted separately, a crash can leave one without the other. State the intended atomic boundary. A single record containing both may be simple for a local prototype, while a database transaction or append log may suit a larger design. The choice needs a recovery story, not just a schema diagram.

Log compaction introduces another lifetime: when can old attempts and updates be forgotten without changing retry meaning? A receipt retention policy and a client retry window must agree. An indefinitely offline client cannot be promised perfect retry classification if the server intentionally discards its receipt evidence. Define the expired-attempt outcome rather than silently treating it as new.

## Assessment

**BW-06A, ten points:** Write the acknowledgment contract, including identity, covered work, pending work, and restart behavior. Five points require a meaningful receipt; five require explicit limits and no misuse of metadata version.

**BW-06B, ten points:** Design deterministic schedules for rejection, successful delivery, lost acknowledgment, and deletion during uncertainty. Supply a ledger and a counterexample against a client that interprets every disconnect as rejected.

**BW-06C, ten points:** Specify an integration plan spanning real store, WebSocket adapter, and browser status. Include a storage/receipt atomicity decision, an expiry policy, and an honest account of authorization left outside scope.

A passing capstone earns at least twenty-two points and preserves local work in every stated failure scenario. Excellent work identifies a plausible protocol mutation and shows exactly which assertion fails. Keep your proposed implementation in an owned learning location; this course expansion does not modify the application. Compare your submission with [the separate capstone review](review-02-lifetimes-editor-and-capstone.md), then return to [the route](README.md) for later modules.

# 07. Use a phase model without mistaking it for the server

The [acceptance model](labs/acceptance-model.cjs) is a deliberately small executable teaching artifact. It models proposal, persistence, acknowledgment, disconnection, and deletion as separate events. It imports no application module, performs no filesystem or network operation, and does not implement Yjs. Its purpose is to make an ambiguity counterexample reproducible before building a real adapter experiment.

Run its bounded checks from this course directory:

```powershell
node --test labs/acceptance-model.test.cjs
```

This command verifies the educational model only. It does not rerun the application's tests, create a document, open a socket, or prove that a browser status follows the model. The [real store](../../server/store.js) remains the source for current acceptance ordering. The model's acknowledgment field is a proposed concept from the capstone, not an existing server response.

## What the model deliberately keeps

State contains accepted text, one pending attempt, a receipt, and a deleted flag. A proposal creates a pending attempt with id and candidate text. Persistence installs that candidate as accepted and marks the attempt persisted. Acknowledgment requires that persistence marker, records the id as receipt, and clears pending. Disconnection changes nothing because it supplies no evidence about whether storage accepted the attempt.

Those transitions let you compare two schedules with the same client-visible connection loss. In the first, proposal is rejected before persistence and accepted remains empty. In the second, persistence succeeds and the connection drops before acknowledgment, leaving accepted text present and receipt absent. A client that maps disconnect to rejected cannot represent the second schedule correctly.

The model allows only one pending attempt at a time. That is a pedagogical simplification, not the application's complete concurrency model. It stores a whole string rather than CRDT updates, so it cannot prove merge convergence, duplicate-update idempotence, or relative-position behavior. Each omitted mechanism is a reason to limit the claim, not a hidden implementation waiting inside the model.

## What its tests actually distinguish

The rejection test asserts accepted state and receipt remain unchanged and checks that the initial state was not mutated by proposal. The acknowledgment test refuses acknowledgment before persistence. The lost-acknowledgment test proves the model retains accepted text and an unresolved attempt after disconnection. The named-attempt test rejects a receipt for an unrelated id. The tombstone test refuses new proposals after deletion.

These tests are meaningful only because they oppose plausible wrong transitions. If ack were permitted before persist, the model could certify work that storage later rejects. If disconnect cleared accepted, it would erase evidence of accepted work. If ack ignored ids, an old response could settle unrelated pending work. If delete merely cleared pending without retaining identity state, an old document name could be reused accidentally.

A passing test does not establish that your proposed protocol is complete. For example, the model does not retain a history of receipts. A second acknowledgment after settlement has no pending attempt and rejects. A production retry endpoint might instead return the retained receipt. That difference should become an explicit extension exercise, not be concealed by calling the model exactly-once infrastructure.

## Work without modifying the supplied reference

Create your answer in a new file of your choosing beside the model, or copy the model to an owned practice directory. Do not overwrite the reference or application source to complete these exercises. Use a distinct module name and an independent test file so your answer can be compared with the original. No dependency installation is needed for Node's built-in test runner.

Begin by predicting every state object for propose A, persist A, disconnect A, ack A. Then run the relevant reference test. The receipt appears only at the last event, while accepted changes earlier. That separation should remain visible in your notebook even if your eventual UI uses simpler wording.

## Extend one omitted boundary

Choose durable receipt replay, multiple pending edits, or session ownership. For replay, define whether a repeated acknowledgment request returns the same receipt and how changed payload under an existing attempt id is handled. For multiple pending edits, decide which acknowledgment covers which edits and how accepted ordering is preserved. For session ownership, bind a response to the session that issued its attempt so a late result cannot settle a new room.

Each extension should include one counterexample against the old model or a naive alternative, a proposed transition rule, and an explicit non-guarantee. Avoid adding three features at once: when a test fails, you should know which new boundary it challenges. The goal is a small defensible state machine, not a general distributed framework.

## Transfer back to the application

Map each model event to a real source location or a proposed seam. Proposal corresponds to local editing intent, but the exact batching boundary requires design. Persistence corresponds to the store's successful persist call followed by accepted live installation. Acknowledgment needs new protocol behavior. Disconnection is a transport observation. Deletion corresponds to a stored tombstone plus the adapter's client closure.

The mapping exposes gaps honestly. A model event without a real source counterpart marks work still to implement. A source operation that spans several model events requires a more precise adapter test. Keep this map with the capstone submission so a reviewer can see what the model taught and what it did not execute.

**BW-07A, eight points:** Produce the four-event ledger and the two disconnect counterexamples. State why equal visible connection loss does not imply equal accepted state.

**BW-07B, six points:** Add one extension in a new answer module and a deterministic test that fails under a plausible wrong transition. Preserve the reference files.

**BW-07C, six points:** Map model events to current source and proposed seams. Identify three omitted guarantees, including at least one CRDT-specific property and one storage property.

Review with [the model assessment](review-03-model-evidence.md), then return to [the route](README.md).

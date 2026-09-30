# 20. List freshness and partial success

The document list is a view obtained through HTTP, while content arrives through the collaborative provider. A metadata mutation can succeed even if a later list refresh fails. This chapter studies that distinction in [App.tsx](../../client/src/App.tsx) and the current metadata representation in [store.js](../../server/store.js). The [separate review](review-07-client-boundaries.md) contains worked answers.

## Identify the independent state holders

The React client stores `documents`, `current`, `title`, and `text` separately. The list comes from `refreshDocuments`, which requests `/api/documents` and assigns the returned array. The current document object comes from create/open, rename, or recovery fetches. The title input is its own state so a proposed title can remain visible while the current server metadata is refreshed. Text is updated by observing the shared Y.Text.

This separation makes the UI responsive and preserves user input, but it creates multiple freshness domains. Updating the current document does not automatically update the list. A text update does not automatically replace the current metadata object. The server can calculate a new character count when asked, but the client does not continuously refetch metadata for every content change. Therefore, a number or timestamp shown from a metadata response should be interpreted as part of that response, not as a live subscription merely because the editor itself is collaborative.

The server list sorts active metadata by updatedAt descending and then ID. Content acceptance can change updatedAt without increasing metadata version. A list order can therefore change because of writing activity even when no title was renamed. This is another reason to avoid treating version as a global revision count covering every property displayed in the list.

## Work the rename success followed by refresh failure

The rename handler sets busy, clears the error, and sends a PATCH containing the proposed title and current metadata version. If the PATCH resolves, it stores the returned current document, replaces the title input with the returned title, sets the notice to Title saved, and awaits `refreshDocuments` inside the same try block.

Now suppose the PATCH succeeds but the list request fails. Control enters the catch branch. The client sets an error from the failure and attempts a GET for the current document. If that GET succeeds, it updates current metadata. The earlier success notice is not automatically undone by the catch. The result can communicate both a successful title mutation and a later failure. That is not necessarily contradictory at the operation level, but the UI messages can be confusing unless the user understands that two requests were involved.

The important debugging conclusion is that a caught error from the whole handler does not prove the mutation failed. The try block contains multiple asynchronous operations with different effects. Retrying the rename as though nothing happened can perform another metadata mutation, especially once the expected version has been refreshed. A future refactor could give mutation and view-refresh failures separate handling and messages. That is a proposed clarity improvement, not a claim that the current code rolls back the title.

## Deletion has the same shape with different consequences

After a successful DELETE, the client disconnects its provider, sets status Deleted, clears current, sets a deletion notice, and refreshes the list. A list failure can then enter the catch branch, which reports an error and tries to fetch the deleted document. That fetch ordinarily cannot restore an active document because the server tombstone makes require return not found. The deletion remains effective even though the overall handler encountered an error afterward.

The UI should not infer that a failed follow-up list request resurrects a document. Nor should a diagnostic say "delete rolled back" merely because an error banner appeared. The durable mutation and the view refresh must be reconstructed from separate evidence: the DELETE response, the subsequent GET behavior, the persisted tombstone when appropriate, and the list refresh outcome.

This case teaches a broader rule about orchestration: a sequence of successful and failed operations is not automatically a transaction. JavaScript try/catch groups control flow, not database atomicity. If a product requires all-or-nothing behavior, it must implement a transactional boundary at the appropriate authority. Refreshing a client view is usually not part of that transaction and should be represented as a recoverable presentation failure.

## Out-of-order list responses

`refreshDocuments` has no request-sequence guard or abort parameter of its own. If two refresh requests overlap, the later response to arrive can overwrite the documents state even if it was initiated earlier. This is a source-level possibility, not a claim that every manual click produces overlap. Some UI controls are disabled during particular states, but multiple callers invoke refresh across connection, mutation, deletion, and manual refresh paths.

Construct a deterministic trace: request A starts, then a rename succeeds, then request B starts. B returns a list with the new title and updates the UI. A later returns an older snapshot and overwrites the list. Whether a real backend can produce that exact ordering depends on when each snapshot is generated and how responses are delayed. A controlled deferred-response test can establish the client's behavior without relying on random network timing.

A proposed request sequence guard should decide whether newest-started or newest-authoritative response wins. Newest-started is a common client policy, but it does not magically prove the response contains the newest server state. A server-provided monotonic list revision could support a stronger comparison, but the current API does not provide that contract. Do not compare ISO timestamps from individual rows and assume they represent a complete collection revision, especially when deletion removes a row.

## Recovery without discarding a proposed title

The rename catch deliberately fetches latest metadata while preserving the proposed title for review. This is useful after a version conflict: the user can see or retain their intended title while the current version is updated. However, the catch handles all failures, because the request helper throws an Error carrying a message rather than a typed status structure. The client cannot reliably branch on HTTP status without extending that helper's contract.

A proposed typed error could include status and a stable server error code while retaining a human message. The UI could then distinguish a known conflict from authentication failure, validation failure, transport uncertainty, or a list-refresh failure. The design should not encourage unsafe automatic retries merely because a category exists. A transport failure after the server accepted a mutation still leaves an uncertain outcome unless the protocol offers a way to identify the original operation.

For a conflict-specific UX, present the latest server title, the user's proposed title, and the version against which a new attempt would apply. Do not silently overwrite the user's proposal with the server value. Conversely, do not silently resubmit it after refreshing version, because that can overwrite another user's intentional change without a fresh decision. The current code preserves the proposal but does not implement a complete comparison dialog.

## Exercises

**BW-20A, eight points:** Trace PATCH success followed by list-refresh failure. Record current metadata, title input, notice, error, and possible recovery GET separately. Explain why entering catch does not prove the rename failed and why retrying can have a new effect.

**BW-20B, six points:** Design a deferred-response test for an older list response arriving after a newer one. State the current expected behavior and a proposed newest-request guard. Identify one stronger freshness claim that the guard still cannot establish.

**BW-20C, six points:** Propose a mutation-result UI that distinguishes accepted mutation, failed view refresh, and uncertain transport outcome. Include the deletion case and explain why client try/catch is not a rollback boundary. Preserve the user's proposed title in the conflict route.

## Transfer and review criteria

Apply the same analysis to a shopping-cart update followed by a recommendation refresh or an issue edit followed by a dashboard reload. Identify the authoritative mutation, the derived view, and the user message for each. The pattern is common, but the consequences differ: an extra title version is inconvenient, while repeating a payment can be materially harmful. The design habit is the same: name the operations, preserve uncertainty honestly, and avoid deriving transactional guarantees from a shared catch block.

A strong answer uses a state timeline rather than a single success/failure label. It explains how a stale list can coexist with a correct current document and why refreshing metadata should not silently erase a user's proposed value. That level of precision turns a vague UI complaint into a testable recovery design.

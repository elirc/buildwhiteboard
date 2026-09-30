# Review 03. Assess a bounded model honestly

## BW-07A: one observation, two histories

Hint: compare accepted and receipt after each event rather than reading only pending.

After propose A, accepted is empty, receipt absent, and A is pending. After persist A, accepted contains cedar and pending records persisted true. Disconnect leaves that state unchanged. Ack A records receipt A and clears pending. This ledger distinguishes an accepted write from client confirmation of that write.

The rejected-before-storage schedule and accepted-before-disconnect schedule can both end with a lost connection, yet only the latter has accepted text. Award four points for the ledger and four for that counterexample. A claim that disconnection proves failure should be revised, not patched by adding a longer timeout.

## BW-07B: one extension needs one precise invariant

Hint: choose the smallest omission that matters for your proposed feature.

For receipt replay, a suitable extension stores a receipt indexed by attempt identity and returns it for identical retry. It should define changed-payload behavior rather than accidentally retaining or replacing data. A discriminator submits the same attempt twice and asserts stable receipt identity, then changes the payload and asserts the chosen explicit outcome.

For session ownership, store an issuing session identity and reject or ignore a completion belonging to another session. The counterexample switches session between persistence and acknowledgment. The accepted server event may remain real while the new client's visible state must not be settled by it.

For multiple pending edits, a correct answer must state whether acknowledgments cover individual attempts or a prefix. Test a later local edit arriving before an earlier acknowledgment. Award two points for a defined invariant, two for the counterexample, and two for preserving the reference while stating limits. Passing self-authored tests without an adversarial case earns incomplete credit.

## BW-07C: model evidence has an exact scope

The current application supplies a candidate/persistence/live/broadcast sequence, but no explicit per-edit acknowledgment protocol. The model's ack event is therefore a proposed seam. Its whole-string state does not establish Yjs convergence or update replay behavior. Its in-memory record does not establish disk durability, restart receipt retention, or multi-process ordering.

Award two points for source mapping, two for CRDT limits, and two for storage limits. A model can still be valuable with these omissions: it disproves the naive disconnect-means-rejected rule and forces a meaningful acceptance vocabulary. The correct response is to add targeted integration evidence, not to relabel the model as the server.

Return to [the course index](README.md). Keep the original prediction, the executed model result, and the proposed source integration as three separate artifacts.

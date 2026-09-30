# Review 02. Lifetimes, editor behavior, and acknowledged recovery

This guide reviews chapters four through six. Preserve your predictions and compare mechanisms rather than wording. A valid answer can choose a different capstone protocol if it states its identity, acceptance boundary, and limits clearly. It cannot claim that a proposed feature already exists in the application.

## BW-04A: old work loses observation ownership

Hint: follow active and sessionRef separately.

When cedar's effect cleans up, active becomes false and the controller aborts its request. If cedar still resolves, its active check prevents installation. Pine's session becomes the current owner. Cleanup clears the shared ref only if it still equals the old local session, so it cannot erase a newer session accidentally. Provider and document destruction release the resources owned by that effect.

Award three points for the late-result rejection, three for ref identity and resource ownership, and two for distinguishing cancellation from ownership. Abort can reduce work but does not prove that every completion is prevented. An explicit guard says which result is allowed to affect the view even when cancellation and completion race.

A same-id rejoin increments generation and creates another effect lifetime. An answer that only compares room strings misses that case. Use a session identity in your model so old and new connections to cedar remain distinguishable.

## BW-04B: clock checks precede ownership checks

Hint: write the exact Boolean expression as separate rows before simplifying it.

Older clocks are ignored. Equal-clock nonnull states are ignored. Equal-clock null states with known null state are ignored. Equal-clock null with known nonnull state is not ignored by that condition and proceeds to the ownership check. Newer states also reach ownership checking. This ordering permits ordinary stale relays without granting another socket control over genuinely new state.

Award one point for each of the five cases and one for preserving the check order. A blanket statement that all equal clocks are discarded loses the nonnull-to-null case. A blanket statement that all foreign ids reject loses the standard-provider echo case. The best answer includes both counterexamples.

## BW-04C: shape and socket ownership are limited guarantees

Hint: choose one unchanged relay and one strictly newer foreign update.

Establish id A on socket one. Relay the known state from socket two without advancing its clock and expect it to be ignored without transferring ownership or closing socket two. Then submit a genuinely new foreign state from socket two and expect the owner check to reject it. Observe both socket lifecycle and owner mapping where the fixture exposes that state.

Award two points for each fixture and two for the boundary statement. A valid name and color are not authenticated human identity. The model protects protocol state ownership on this server, not account impersonation or membership. An account-backed extension requires a different trusted identity source.

## BW-05A: a middle splice preserves the unchanged edges

Hint: first reserve the common prefix, then bound the suffix so it cannot overlap.

For insertion, removed can be zero while inserted contains the added middle. For deletion, inserted can be empty while removed spans the deleted middle. Replacement uses both. Identical text consumes the whole prefix and performs neither conditional text operation. Repeated characters require careful suffix bounds so the same positions are not counted at both ends.

Award five points for worked cases, one for the nonoverlap explanation, and two for representation limits. JavaScript indices here are UTF-16 code units. A pure string model can establish that applying the computed splice reproduces next; it cannot establish cursor, composition, or remote-selection behavior in the browser. Those need their own integration observations.

An especially useful independent fixture is previous aaaa and next aaa. A careless suffix algorithm can count more overlap than remains after prefix matching. Include both shortening and lengthening cases so the same bound is tested from different directions.

## BW-05B: dollar characters remain literal

Hint: compare the callback form with JavaScript's replacement-string interpretation.

For foo foo and replacement $&x, First yields $&x foo and All yields $&x $&x. Changing First to the direct replacement-string overload would interpret dollar-ampersand as the matched text and produce foox foo. The test must inspect literal text, not merely count that something changed.

Award two points per expected result and two for the mutation. The controls use a string search, and empty search is disabled in the UI. Do not describe this as a regular-expression editor or assume all behavior of a generic replace helper is reachable through the button.

## BW-05C: delayed file reads retain a target owner

Hint: pause file.text, change the session, then release the read.

The old target fails sessionRef identity after a room switch, so it does not apply its content to the new session. The same is true after a same-id rejoin that creates a new session object. A valid target must also be synchronized and connected before confirmation and replacement. Test a canceled confirmation separately from a stale target so you know which condition prevented the mutation.

Award two points for room switch, two for same-id rejoin, and two for distinguishing model and browser evidence. The model can demonstrate ownership logic; a browser fixture verifies the actual file input, promise boundary, confirmation behavior, and editor wiring. No single screenshot substitutes for that schedule.

## BW-06A: an acknowledgment names covered work

A strong proposed contract identifies document, attempt, and accepted server state or sequence. It explains whether one acknowledgment covers a batch or an individual application attempt and how newer local work remains pending. It defines what survives restart and what receipt retention means. It does not reuse metadata version without changing the underlying contract, because current content updates leave that field unchanged.

Award five points for meaningful identity and coverage, five for limits and restart semantics. An implementation may choose a content sequence, a retained operation receipt, or another defensible representation. A timestamp plus a green label is insufficient unless it has a precise comparison and persistence meaning supported by evidence.

## BW-06B: ambiguity is an outcome, not a bug label

Before storage rejection leaves the accepted state unchanged. Successful storage plus delivered receipt allows the client to mark covered work confirmed. Successful storage plus lost receipt leaves the client uncertain even though the server accepted the edit. Deletion can occur during that uncertainty and needs a defined response rather than an automatic retry into a new identity.

The key counterexample is a disconnect after persistence but before receipt delivery. A client that treats all disconnects as rejection will claim the edit was not saved even though it survives restart. A client that treats every sent message as saved fails the opposite schedule, where persistence rejects. Your ledger needs both cases to prevent a one-sided protocol.

Award four points for the outcome schedules, four for the counterexample pair, and two for preserving local speculative work. Do not silently delete the sender's text just because it is not yet acknowledged. Export or explicit recovery can be part of the product decision.

## BW-06C: integrate the authority, not only the model

The integration plan should use the actual store to establish acceptance order, the WebSocket adapter to deliver and lose acknowledgments under controlled conditions, and the browser to verify status ownership. If receipt and content persistence are separate, the plan must describe a crash state between them and how recovery resolves it. A receipt retention policy must agree with the allowed retry window.

Award four points for evidence layers, three for atomicity and expiry, and three for scope. The current server's origin checks do not authenticate users. A capstone can leave account authorization for later, but should not publish a completion claim that includes it. Likewise, a passing in-memory model does not establish power-loss durability.

## Assessment record

The opening route contains eighteen exercises totaling one hundred thirty points. Its capstone accounts for thirty of those points. Use a ledger with prediction, source observation, executed evidence if any, and limitation. A learner can complete the reading route without modifying the application; an implementation submission needs separate review and verification.

When you revise an answer, identify the mistaken assumption. Common examples are treating metadata version as text revision, interpreting Live as a receipt, assuming deleted means every internal object vanished, and rejecting every relayed presence id before checking clocks. Naming the assumption makes the lesson transferable to another collaborative system.

Return to [the course index](README.md). Later modules will deepen protocol parsing, persistence recovery, editor testing, operations, and authorization proposals while retaining the current/proposed distinction established here.

# Review 09. Operations and independent capstones

This guide covers chapters 25 through 30. Grade the named boundary and evidence, not the number of components in a proposal. A small coherent design earns more credit than an ambitious system that hides unresolved acceptance or ownership questions. None of the proposed queues, metrics, proxies, receipt extensions, or migration tools should be reported as implemented by the current application.

## BW-25A: budgets and workloads

Many small updates to a large document stress repeated candidate cloning and encoding even when individual messages are small. Many rooms stress aggregate stored state and connection count. A slow receiver stresses outbound buffering. Repeated unchanged updates can still consume validation and encoding work before the store recognizes no encoded change. Frequent metadata operations stress synchronous persistence and conditional version handling. The current body, payload, and state limits constrain individual representations, not every aggregate dimension.

Award four points for a workload table that names these distinct costs, two for separating current limits from proposed budgets, and two for explaining synchronous work. A request timeout does not interrupt arbitrary synchronous JavaScript or filesystem work already executing on the event loop. An answer that proposes a timeout as the sole CPU budget has not addressed the resource boundary.

## BW-25B: fair queue policy

A coherent proposal can use bounded per-room queues with round-robin selection among nonempty rooms and a global maximum. It must state assumptions such as finite admitted work per turn and a worker that continues making progress. Under those assumptions, a quiet room receives a turn despite a busy room's backlog. Preserve necessary ordering within a room and reject new admission when the relevant bound is reached.

Deletion can be ordered before or after already admitted updates, but execution must revalidate the document lifecycle. If deletion becomes authoritative first, later queued content must not resurrect the tombstone. Award two points for bounded fairness, two for a deterministic trace, and two for deletion and authority revalidation. A queue with no maximum merely moves overload into memory.

## BW-25C: slow consumers

A proposed outbound budget can trigger a controlled disconnect and require resynchronization rather than retaining unlimited data. Accepted content remains accepted even if a receiver disconnects. Presence may permit coalescing newer ephemeral state, but the design must respect awareness ownership and clock rules. Content cannot be dropped arbitrarily without a defined way for the receiver to recover missing state.

Award two points for the budget and recovery policy, two for separating presence from content, and two for preserving accepted-state semantics. Include reconnect pacing or another overload response so immediate retries do not amplify congestion. The current send helper alone does not establish this policy; the answer must label it as proposed.

## BW-26A: diagnostic event boundaries

Received means bytes or an envelope arrived at the named layer. Rejected means a specific validation or authority check denied acceptance. Persisted means the configured storage operation completed under its stated durability contract. Broadcast attempted means the server invoked its sending path. None of those alone means a browser applied the update or a user saw it. A proposed receipt event should identify the immutable operation and committed result.

Ordinary events should omit Markdown content and full collaborative update bytes. They can include bounded identifiers, phase, result category, and duration when justified. Award four points for precise emission boundaries, two for identity propagation, and two for payload minimization and delivery limits. An event name should not claim more than the code location can establish.

## BW-26B: similar symptoms, different effects

A failure before successful persistence can leave destination and accepted live state unchanged, as verified by the relevant fixture observations. A failure after persistence can leave an accepted stored effect even if the sender receives a failure close. The same close code is therefore insufficient to establish rollback. A complete ledger needs phase evidence, stored-state or receipt evidence, and the relationship between the attempted operation and those observations.

Award two points for the phase distinction, two for the needed evidence, and two for a cautious support conclusion. A suitable incomplete conclusion is that the connection failed during acceptance and the operation outcome remains unconfirmed pending stored-state or receipt inspection. Do not assign a filesystem root cause solely from the acceptance-path flag.

## BW-26C: metrics with populations

Content acceptance rate might count unique proposed operation identities if that protocol exists, or decoded update attempts if it does not. State the choice. Storage delay should identify whether it includes queueing, candidate construction, encoding, file write, and rename. Reconnect behavior can count connection lifetimes or reconnect attempts per client/session scope, but those are not automatically distinct users.

Award one point for each useful metric, two for explicit denominators and phase boundaries, and one for recognizing that HTTP metadata success does not measure WebSocket content acceptance. A dashboard can display an apparently healthy API while content acceptance fails. Unbounded identifier labels also deserve a cardinality and privacy review before becoming metrics dimensions.

## BW-27A: endpoint conventions

The client maps a ws synchronization scheme to http and a wss scheme to https through its leading-prefix replacement. It then uses the derived base for API requests. This convention does not directly represent unrelated API and synchronization hosts or arbitrary independent path prefixes. A frontend build-time value and server runtime setting have different lifecycles, so the deployed assets must be checked rather than assuming a later environment edit changes them.

Award three points for the URL trace, two for a topology limitation, and three for configuration lifecycle and evidence. A deployment plan should identify the actual generated client destination and the proxy route that receives it. A correct backend environment variable cannot fix a client bundle pointing elsewhere.

## BW-27B: Origin behavior

The predicate permits an absent Origin header or a value in the configured set. It is therefore not proof of user identity and does not authorize ownership of a document. HTTP and WebSocket entry paths each apply origin checks, so the acceptance plan needs separate observations for both. A non-browser client can omit Origin under the current policy.

Award two points for the exact predicate, two for the authentication distinction, and two for separate protocol checks. Do not describe CORS as a complete server access-control system. If a future deployment adds authentication at a proxy, the backend exposure and trust boundary still need explicit review.

## BW-27C: proxy and storage ownership

The review should confirm path normalization and prefix handling, long-lived upgrade support, connection timeout behavior, backend network exposure, and one authoritative writer for the file directory. Overlapping replicas or rollout processes can violate that last assumption. An apparently empty deployment first requires checking the resolved data directory and configuration, not immediately concluding that persistence erased records.

Award two points for routing/transport concerns, two for storage ownership and process overlap, and two for the missing-documents evidence plan. Preserve the suspected directory before maintenance. A healthy endpoint proves only the health route responded; it does not establish correct room routing or persistent data ownership.

## BW-28A: client outcome categories

The current traces should show rename success followed by refresh failure, older list completion overwriting a newer result, and an import captured in a session later replaced by another instance with the same room name. The outcome categories distinguish accepted mutation, rejected mutation, uncertain transport result, failed derived-view refresh, and obsolete local work. A generic error string loses whether retrying repeats an already accepted effect or merely refreshes a stale view.

Award four points for source-grounded traces, two for the categories, and two for the consequence of collapsing them. The answer must not claim that every transport failure is rejection. It should also preserve the current import guard rather than treating its refusal to mutate a replacement session as a bug to remove.

## BW-28B: deterministic schedules

The six schedules should explicitly order list A and B completions; accepted rename then failed refresh; stale-version rejection then metadata recovery; import in A then same-name session B; late A failure after B becomes active; and a lost rename response after a hypothetical server effect. Assertions should cover final data and feedback ownership, not only the absence of thrown errors.

Award three points for the schedules and three for exact identities and final assertions. Deferred events make the order reproducible. Sleeps alone do not demonstrate the intended race. In the lost-response case, an unknown outcome can be the correct final state under the current protocol.

## BW-28C: scope and preservation

Client ownership can prevent obsolete completions from overwriting current UI state and can separate mutation success from refresh failure. It cannot create authoritative per-operation acceptance evidence when the server protocol provides none. Preserve the metadata precondition, title draft, import target identity, and provider cleanup unless the proposal explicitly replaces an invariant with an equally clear contract.

Award two points for achievable client improvements, two for server-dependent guarantees, and two for preservation and bounded implementation scope. Parsing human error messages to infer status is fragile; a typed error contract or stable server code may be required for reliable categories. That coordinated change should be named rather than assumed.

## BW-29A: storage contract

The chosen extension should name one acceptance authority and one durable unit. For receipts, effect and matching result must commit coherently. For journals, an accepted record and its recovery ordering must be defined. Both preserve tombstones and avoid treating metadata version as a content sequence. A success response occurs only after the selected acceptance contract is satisfied.

Award three points for authority and durable unit, three for preserved invariants, and two for exclusions and client-visible success. A pure model is acceptable as educational work if it is labeled honestly. It cannot support a claim about real filesystem or database durability.

## BW-29B: failure phases

The matrix must distinguish pre-acceptance failure from accepted-but-unacknowledged outcomes. For receipts, a commit followed by lost response requires matching retry recovery. For journals, publication and reclamation have separate crash windows. A malformed recovery chain, such as an unexplained required sequence gap, should stop or invoke an explicit repair protocol rather than silently inventing missing state.

Award two points for phase-specific injection, two for the accepted/unacknowledged case, and two for a stop-recovery condition. A generic throwing stub is not evidence for every phase. The report should say which cases are modeled and which cross a real process or storage boundary.

## BW-29C: owned experiments

The harness should use a fresh owned directory or remain purely in memory. File cleanup verifies containment and ownership, never deleting the live application's data directory. Useful deliberate mistakes include moving persistence after live mutation, accepting a mismatched retry fingerprint, and reclaiming journal records beyond a checkpoint's coverage. Each should have a specific assertion that fails.

Award two points for ownership, two for the three counterexamples, and two for meaningful evidence limits. A test count without boundary descriptions is insufficient. Explicitly excluding power-loss behavior or multi-process coordination is appropriate when the harness does not exercise them.

## BW-30A: claim register

Each register entry names a source anchor, category, trigger, and limitation. Current behavior and proposals must be visibly distinct. A model assertion belongs to the model until an adapter or integration test connects it to the application. The register should include consequential facts whose change would alter more than one chapter, such as acceptance ordering or metadata version semantics.

Award four points for complete entries, two for category accuracy, and two for useful triggers and limitations. A list of file links without claims is not a register. A list of claims without change triggers is difficult to maintain because future reviewers cannot identify which edits require renewed evidence.

## BW-30B: change impact

Broadcast before persistence invalidates the accepted-before-observed contract and requires revisiting failure tests and client claims. A room-name-only import guard invalidates same-session ownership and should fail the same-name rejoin schedule. A new list sequence guard changes the stale-completion behavior; the course should explain the new policy and retain the older case only as clearly historical material if useful.

Award two points for each change and its associated evidence. The third change is an improvement, but it still requires documentation renewal. Correct maintenance includes removing obsolete defect descriptions, not merely adding warnings when behavior becomes worse.

## BW-30C: useful handoff

A strong handoff states final behavior or proposal status, exact scope, verification performed, limitations, and the next unresolved decision. It preserves learner answers by keeping solutions separate. If a receipt design lacks an authoritative storage choice, that decision is the continuation pointer; polishing a success message cannot substitute for it.

Award two points for scope and status, two for evidence and limits, and two for continuation and learner-work preservation. The handoff should help an engineer act without reconstructing the author's entire conversation. It should never mark a proposed feature implemented merely because the design document is complete.

## Final independent assessment

For a final defense, select one client race and one storage failure. Present the original timeline, the chosen invariant, the adverse schedule, and the evidence supporting the outcome. Then change a premise: replace the session object without changing its name, lose a response after acceptance, or allow a second process to write. Explain which conclusion changes and why. This is the course's central competency: the ability to reason from named identities and boundaries when superficial symptoms remain similar.

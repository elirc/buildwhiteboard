# 21. Durability contracts and crash windows

The current store writes a temporary file and renames it over the destination before mutating accepted live content. That ordering is meaningful, but it is not a complete specification of every possible machine failure. Read `persist` and `applyUpdate` in [store.js](../../server/store.js). This chapter develops a precise durability vocabulary and a proposed recovery investigation. It does not modify the storage implementation or promise platform behavior that the source does not establish. Attempt the exercises before the [separate review](review-08-durability-and-protocol-evolution.md).

## Separate process survival from machine survival

A process restart test can establish that a completed write is readable by a new process in the tested environment. It does not automatically establish what happens after sudden power loss, storage-controller failure, filesystem corruption, or a partially completed operating-system flush. The current persistence method calls synchronous file write and rename functions. It does not explicitly call a file synchronization operation or synchronize the containing directory.

This observation should produce a carefully scoped claim: the source has an explicit temporary-write and rename sequence, but it does not itself document or enforce an explicit power-loss durability protocol. Avoid turning that into the opposite universal claim that every accepted update will be lost on power failure. Actual behavior depends on operating-system and storage guarantees. The code review establishes the absence of a particular explicit mechanism, not the outcome of every physical failure.

The product contract should choose a failure model. A local development tool may reasonably promise recovery across ordinary process restarts while documenting stronger durability as future work. A service handling irreplaceable collaborative records may require a stronger contract backed by storage infrastructure and tested recovery procedures. The engineering mistake is leaving the word saved undefined while different people assume different failure models.

## Map the existing acceptance sequence

For a content update, the store clones accepted state into a candidate document, applies the incoming update, encodes and size-checks the candidate, and compares it with the previous encoded state. If it changed, it constructs a new record, persists it, applies the update to the live document, and assigns the new record. The adapter can then broadcast the update. Temporary candidate resources are destroyed in finally.

The persistence method constructs an owned destination from the validated document ID. It creates a uniquely named temporary file with exclusive creation, writes the JSON record, and renames the temporary path to the destination. Finally, if the temporary path remains, it removes that path. These operations reduce the chance of exposing a partially serialized destination during normal execution, but they do not create a multi-document transaction or a cross-process compare-and-swap.

Draw crash markers before temporary creation, during temporary writing, after temporary writing but before rename, after rename but before live application, and after live application but before broadcast. At each marker, separate three questions: what might be on disk, what the current process has exposed in memory, and what clients have observed. A crash destroys the process's memory, so recovery must rely on stored evidence rather than a remembered phase variable.

## The interesting post-rename window

Suppose rename completes and the process stops before applying the update to the live Y.Doc or broadcasting it. On a normal restart, the loader reads the new record and reconstructs its encoded state. A client may never have seen the update before disconnection, yet the stored document can contain it after reconnecting. This is an accepted-but-unobserved outcome, not evidence that the client necessarily receives an acknowledgement.

Now suppose the sender had already displayed the local edit before sending it. The UI can contain text that the server accepted, but the sender has no application-level receipt naming that specific edit. Conversely, before acceptance the same local display could exist without server persistence. These two histories can look similar from the browser after a transport failure. A stronger receipt protocol is one proposed way to distinguish them, but the current synchronization state label should not be stretched into that role.

The live-application step after persistence also deserves careful failure analysis. If an unexpected exception happened after the record was replaced, the stored state might already contain the candidate even though the handler reports or closes with a failure. The current code is designed to apply an update already validated on a candidate, which makes the ordinary path coherent. Still, a fault model must identify the committed boundary rather than assuming every exception implies no effect.

## Temporary files and recovery ownership

The loader scans filenames ending in `.json`. Its temporary persistence names end in `.tmp`, so a leftover temporary artifact is not loaded as an active document. This is useful separation, but it is not a complete cleanup or forensic policy. A future maintenance tool must decide whether a temporary file is abandoned, currently owned by a live writer, or relevant evidence after a failed operation.

Do not teach a blanket recursive deletion of the data directory as recovery. A safe investigation uses an explicitly owned copy or a fresh temporary directory, records hashes and filenames, and preserves the original evidence. If an operator chooses to remove stale temporary files, the policy should validate the exact directory, identify the naming convention, and avoid treating arbitrary matching files as proof of safe deletion. Age alone can be misleading if clocks differ or a write is unusually slow.

The current finally block removes its own temporary path when it remains. That is a much narrower ownership claim than a global cleanup sweep. It also means cleanup errors can affect the reported failure path. A learner should record the primary write/rename failure separately from cleanup behavior when designing diagnostics; otherwise the visible exception may obscure the event that first prevented acceptance.

## Proposed durable acceptance levels

Define three possible service promises in a design document. Level one says the update was accepted into the server process. Level two says the server completed its configured persistent storage operation and can recover the update after an ordinary process restart under the tested environment. Level three adds a specified machine-failure durability contract supported by the chosen storage system. These are teaching categories, not current API fields.

For each level, identify the point where a receipt may be emitted and the failures that remain outside scope. If using a database, name the transaction and commit guarantees rather than assuming the word database solves the problem. If using files, document required filesystem operations and platform assumptions. The proposal should also say whether remote replicas or backups are part of the promise; local persistence and disaster recovery are different objectives.

A receipt must not claim a stronger level than the server actually reached. Nor should a client assume the absence of a receipt proves rejection. Responses can be lost after commitment. Therefore, durability and retry design must be developed together: one defines when the effect becomes authoritative, and the other explains how a client discovers or safely repeats an uncertain operation.

## A bounded crash-window laboratory

Start with a pure state diagram rather than killing real processes. Represent temporary bytes, destination bytes, live state, and outbound observation as distinct cells. Advance one phase at a time, then erase the process-owned cells to simulate a restart. The recovery function reads only destination evidence allowed by your chosen model. Label this as a model of phase reasoning, not a filesystem proof.

Next write a test plan for a future owned-directory integration test. Each injected failure should have a named location, an expected destination state, an expected live-state result if the process survives, and a cleanup assertion limited to the owned directory. A test that replaces the persistence function with a throwing stub checks failure propagation before persistence; it does not cover the post-rename window. A separate process test checks restart behavior, while physical power-loss guarantees remain outside that scope.

## Exercises

**BW-21A, eight points:** Draw the five crash markers and record disk, memory, and client observations separately. Explain the post-rename/pre-broadcast case and why a missing response does not establish rejection.

**BW-21B, six points:** Write a proposed durability contract for a local team installation. Name the failure model, acceptance boundary, excluded failures, and evidence required before displaying a stronger saved message. Do not claim the current source explicitly synchronizes files or directories.

**BW-21C, six points:** Design an owned-directory recovery investigation for a leftover temporary file. Explain what the current loader does with it, what evidence must be preserved, and why a global cleanup command would exceed the experiment's ownership.

## Exit standard

Your submission should contain no unqualified sentence saying that rename guarantees every form of durability or that any thrown error guarantees rollback. Instead, it should map a concrete operation to a named failure model and distinguish accepted state from observed state. That precision is the foundation for the next chapter's receipt protocol.

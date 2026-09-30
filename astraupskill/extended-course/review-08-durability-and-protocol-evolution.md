# Review 08. Durability and protocol evolution

These answers review chapters 21 through 24. Every receipt, journal, migration command, generation reset, and compaction mechanism discussed in those chapters is a proposal. The current code provides a format-one full-state record, conditional metadata operations, permanent tombstones, and a temporary-write/rename persistence sequence. Keep that distinction visible while grading.

## BW-21A: crash markers

Before temporary creation, the old destination remains authoritative and no new live effect has been applied. During temporary writing, a partial temporary artifact may exist, while the old destination remains the intended active record. After the temporary write and before rename, a complete candidate may exist at the temporary path, but publication has not occurred. After rename and before live application or broadcast, the destination can contain the new accepted state while clients have not observed the update. After live application but before broadcast, the current process also contains it, but a crash still removes that memory.

These are conceptual phase expectations under the specified ordinary-process model; physical storage failures require a separate durability contract. On restart, only persisted evidence can establish the accepted state. A missing client response does not prove rejection because the response may have been lost after the storage boundary. Award four points for the phases, two for separating disk/memory/client evidence, and two for the uncertain-response conclusion.

## BW-21B: scoped durability promise

A coherent local-team contract might promise recovery of completed persistent operations across an ordinary process restart in the supported deployment environment. It should explicitly exclude stronger machine-failure guarantees unless the storage design and validation support them. The acceptance boundary should be named, and the UI should not claim per-operation confirmation without a protocol that identifies the operation.

The current source does not explicitly call file or directory synchronization. That limits what can be established from source alone; it does not prove universal loss under power failure. Award two points for the failure model, two for the boundary and UI wording, and two for evidence requirements and exclusions. Reject both extremes: an unconditional durability promise and an unsupported claim that the design never persists anything reliably.

## BW-21C: temporary-file investigation

The loader considers filenames ending in `.json`, while persistence temporary files end in `.tmp`. A leftover temporary file is not automatically loaded as an active record. Preserve its path, hash, and relationship to any destination record in an explicitly owned copy. Determine whether a writer could still own it before proposing cleanup. The exercise should not remove the live data directory or sweep unrelated temporary files.

Award two points for loader behavior, two for evidence preservation, and two for ownership-limited handling. A timestamp can support investigation but does not alone prove abandonment. The current finally block has narrow ownership of its own generated temporary path; a global cleanup tool would need a separately justified policy.

## BW-22A: receipt identity

The proposed envelope can contain protocol version, document identity and generation, operation ID, and exact update bytes. Its fingerprint covers the declared canonical envelope components. Lookup is scoped through the proposed authorization boundary rather than trusting the operation ID as a credential. A matching identity and fingerprint can recover a retained result; the same identity with a different fingerprint must produce a defined conflict.

Visible final text is insufficient because different collaborative updates can share visible output while retaining different structural information or effects. Award three points for the envelope and fingerprint, two for scope, two for the mismatch rule, and one for the text-equivalence limitation. A digest name without a canonical input definition is incomplete.

## BW-22B: atomicity matrix

Neither effect nor receipt committed represents an unaccepted operation. Both committed represents a recoverable accepted operation. Effect committed without receipt creates uncertain recovery and possible repetition of associated effects. Receipt committed without effect falsely reports success. A transaction containing both facts, or a recovery protocol that resolves intermediate states from a durable log, can address the split.

Two unrelated file writes do not establish atomicity across both facts. Embedding bounded receipt information in the same record can simplify coordination, but still requires the chosen storage durability contract and concurrency policy. Award two points for the matrix, two for a coherent atomicity mechanism, and two for recognizing the file-write limitation.

## BW-22C: retries and expiry

After a lost response, the client retains the original immutable envelope and retries or queries with the same identity. An identical retry can recover the matching retained result. A changed-payload retry under the same ID must not be reported as acceptance of the changed content. It requires a protocol conflict or a new deliberate operation. After receipt expiry, the service needs an explicit supported retry policy; it cannot assume the old operation never happened.

Clients without the extension must use a clearly identified weaker mode or fail negotiation according to the proposal. Their UI cannot continue claiming per-operation receipts that are unavailable. Award two points for lost-response recovery, two for mismatch and expiry, and two for compatibility and honest UI behavior. A blanket phrase such as exactly once earns no credit without these mechanisms and limits.

## BW-23A: representation and history

A format-two proposal can add a generation field and an acceptance baseline while preserving the existing document identity, lifecycle, and appropriate metadata. Format identifies storage representation; metadata version remains a conditional metadata concurrency value. A baseline assigned to an imported latest snapshot is not a reconstructed count of all historical edits. Unknown historical actors or events must remain unknown rather than being attributed to the migration operator.

A tombstone remains deleted even if its encoded text is empty, while an active empty document remains usable. Award two points for the distinct version concepts, two for the baseline semantics, two for honest missing-history treatment, and two for lifecycle preservation.

## BW-23B: dry-run evidence

The manifest should identify source path and hash, parse/validation status, transformation version, proposed destination, target hash if generated, invariant results, and unresolved issues. Valid active, empty active, and tombstone records can have defined transformations. Unsupported format, invalid JSON, and filename/ID mismatch should be reported without guessing a repair. Destination collisions should stop the affected transformation rather than silently selecting the last record.

Visible-text equality cannot prove preservation of CRDT lineage or all collaborative state. Award two points for the manifest, two for the six-case handling and collisions, and two for evidence preservation and semantic limits. A dry run that replaces its inputs has violated its own contract.

## BW-23C: cutover and rollback

The plan must fence writers or use an explicitly consistent snapshot mechanism while selecting migration inputs. It validates outputs before making them authoritative and defines which application versions may write afterward. Restoring the old directory after accepting new-format writes can discard those writes, so rollback must account for them through a read-only period, compatible strategy, or documented reverse/recovery path.

Award two points for the writer fence, two for validation and version compatibility, and two for post-cutover writes. A backup is necessary evidence for some recovery plans, but its existence alone does not make rollback lossless.

## BW-24A: recovery chain

Recovery loads a checkpoint through sequence N and applies the required records after N under the declared ordering and duplicate policy. The manifest associates checkpoint identity, covered sequence, continuation segments, and integrity evidence. State and sequence must come from a consistent authority; unrelated reads of a mutable state and counter can mislabel the snapshot.

The proposal must define whether a truncated final record can be ignored as uncommitted and how that determination is justified. A gap in required accepted sequences should not silently be skipped. Award three points for the equation and manifest, two for consistent capture, and three for explicit truncation/gap handling. The review accepts different framing schemes if their recovery rules are complete.

## BW-24B: checkpoint race

A checkpoint through 100 does not authorize deletion of updates 101 and 102. Cleanup follows the covered sequence and other retention obligations, not the time the checkpoint file finished. Before publication, recovery continues from the previous authoritative chain. After publication but before cleanup, extra history can remain safely. Cleanup before a valid new recovery chain is authoritative can destroy accepted work.

Award two points for the sequence boundary, two for the three crash phases, and two for retention-aware reclamation. A checkpoint whose content and sequence disagree is invalid even if replay happens to tolerate some duplicate Yjs updates; associated receipts or audit effects may not share that tolerance.

## BW-24C: lineage and retention

Lineage-preserving compaction retains the collaborative state information required for existing clients to continue synchronizing under the same identity. A text rebuild starts a new collaborative lineage and should be modeled as an explicit generation transition if used. Old-generation updates must be rejected or handled by a defined migration protocol; they cannot be blindly applied because the visible room name is unchanged.

Recovery, retry, audit, and backup retention serve different purposes. A checkpoint can eliminate some replay needs without eliminating receipt lookup, historical evidence, or disaster-recovery requirements. Award three points for lineage and client behavior, and three for the retention distinctions. The essential test is whether the proposal can name every consumer of data before reclaiming it.

## Design defense

Ask a peer to choose a failure immediately after one successful step in your design. Explain what the next process can recover without relying on memory from the failed process. Then ask the peer to change only the client observation: perhaps the response arrived, perhaps it did not. A durable protocol should distinguish authority from observation and support an honest answer in both histories. If the answer depends on an unrecorded fact, revise the design before adding more features.

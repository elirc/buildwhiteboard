# 24. Compaction, checkpoints, and history semantics

The current store persists an encoded full Yjs state in each document record. It does not implement an append-only operation journal or a checkpoint compactor. This chapter explores a proposed journal design to make the tradeoffs concrete. Use [store.js](../../server/store.js) to anchor comparisons and [index.js](../../server/index.js) to locate acceptance and broadcast boundaries. The [separate review](review-08-durability-and-protocol-evolution.md) checks the reasoning.

## Why consider a journal

Every changed update currently clones and encodes state and writes a complete JSON record. That keeps recovery simple: load the latest record and reconstruct one document. As state grows, full-state work can become expensive. A proposed journal could append accepted updates and occasionally write a checkpoint, reducing repeated full-record work at the cost of more complex recovery and maintenance.

Do not assume a journal is automatically faster or safer. It adds record framing, ordering, corruption handling, checkpoint coordination, retention, and replay cost. An append operation still needs a durability contract. A service with small local documents may benefit more from the current simplicity than from a complex storage subsystem. The purpose of the exercise is to compare explicit costs, not to reward the architecture with the most components.

A journal also changes what historical information exists. The current latest-state record is not an audit log of every user action. A new journal might preserve accepted update envelopes, but those envelopes still need not correspond one-to-one with human edits. If an audit requirement concerns actors, reasons, or approvals, the protocol must record those facts at acceptance; a byte log cannot infer them later.

## Define the recovery equation

Let a checkpoint represent accepted state through sequence N. Recovery loads that checkpoint and replays journal records with sequence greater than N in the specified order. The sequence belongs to the proposed acceptance authority, not the existing metadata version. It must have a clear uniqueness and ordering rule under the chosen single-owner or transactional design.

The equation appears simple, but every term needs evidence. How does recovery know the checkpoint is complete? How does it know which journal segment continues it? What happens if a record is truncated? Can a record appear twice? Is a gap permitted? Which checks distinguish an incomplete final append from corruption in the middle? The answers must be specified before any cleanup removes older recovery material.

For a teaching design, use a manifest naming checkpoint identity, covered sequence, journal segment identities, and content hashes or checksums appropriate to the integrity goal. A checksum can detect accidental corruption but is not necessarily an authenticity mechanism. If malicious tampering is in scope, define a stronger trust model. Do not use the same word integrity for both without explaining which threat the mechanism addresses.

## Work a checkpoint race

Suppose a compactor reads state through sequence 100 while the server accepts updates 101 and 102. The compactor writes a checkpoint for 100. If cleanup deletes the entire journal because a checkpoint now exists, updates 101 and 102 can disappear from recovery. The correct cleanup boundary is the checkpoint's covered sequence, not the wall-clock time when its file finished writing.

Now suppose the compactor writes a checkpoint whose content includes update 101 but labels it through 100. Replaying 101 may be harmless for a pure idempotent Yjs update, but associated receipt or audit effects may not be. The design should not rely on accidental tolerance when it can record a precise boundary. Conversely, labeling a checkpoint through 101 when its content only includes 100 can skip an accepted update entirely. This is the more obviously destructive mismatch.

The compactor needs a consistent snapshot and an authoritative covered sequence associated with that snapshot. In a single-owner design, the owner can provide that pair. In a transactional design, a snapshot isolation or equivalent mechanism may provide it. Reading a mutable document and a counter in unrelated operations can produce a mismatched pair. The proposal must identify how they are captured together.

## Publish a checkpoint before reclaiming history

A safe conceptual sequence is to construct the new checkpoint in an owned temporary location, validate it, publish a manifest or pointer that makes it authoritative, and only then reclaim records no longer needed under the retention policy. Each phase has a crash outcome. Before publication, recovery should continue using the old authoritative checkpoint and journal. After publication but before cleanup, extra old material is wasteful but recoverable. Cleanup before publication risks losing the only valid recovery chain.

This is a design pattern, not an assertion that a particular pair of file operations is atomically durable on every platform. The publication mechanism needs the same storage contract discussed in the durability chapter. If multiple files form the checkpoint, a manifest can identify a complete set, but the manifest's own durability and replacement behavior must be specified.

Reclamation must also account for readers and replicas. A long-running recovery reader may still need an old segment, and a lagging replica may need updates that the primary no longer requires. A retention policy can use leases, reference tracking, or a minimum acknowledged sequence, but each mechanism has failure cases. The local application currently has no such replication protocol, so these are future design requirements rather than hidden existing guarantees.

## Compaction is not arbitrary text replacement

For a CRDT, rebuilding a new document from the same visible string can discard structural history and identities relevant to synchronizing with existing clients. Therefore, a compactor must define whether it preserves the collaborative state lineage or intentionally starts a new generation requiring clients to resynchronize under a new identity. Visible-text equality is not enough to claim transparent compaction.

A proposed generation reset can be valid if it is explicit. The service might create a new generation from a stable text snapshot, reject old-generation updates, and require all clients to reconnect to the new lineage. That is a disruptive lifecycle operation with authorization, migration, and recovery implications. It should not happen silently as an optimization inside a storage write.

The current permanent tombstone policy already avoids reusing a deleted document ID. If a future compaction scheme introduces generations without deleting the document, define how room IDs, client caches, receipt scopes, and persisted metadata refer to the generation. The same human-facing room name can remain, but protocol identities must prevent stale clients from injecting incompatible updates into the new state.

## Separate retention objectives

Recovery retention asks what data is needed to reconstruct accepted state. Retry retention asks what receipts are needed to answer uncertain clients. Audit retention asks what historical evidence must remain available. Backup retention asks what recovery points exist after a broader failure. These windows can differ. Deleting journal segments because a checkpoint can reconstruct current text may violate an audit requirement even when ordinary restart still works.

Write a retention table with owner, purpose, expiration rule, and effect of expiry. If a receipt refers to a journal entry that will be reclaimed, decide whether the retained receipt is self-contained enough to answer future queries. If an audit record includes sensitive content, decide whether the retention policy minimizes it while preserving required evidence. The course does not impose a legal retention rule; it requires an explicit engineering contract appropriate to the stated application.

## Exercises

**BW-24A, eight points:** Specify the recovery equation and checkpoint manifest for a proposed journal. Explain how the checkpoint state and covered sequence are captured consistently. Include one truncated-record case and one sequence-gap case.

**BW-24B, six points:** Trace the sequence-100 checkpoint race with accepted updates 101 and 102. Identify safe and unsafe cleanup boundaries and the crash behavior before publication, after publication, and during reclamation.

**BW-24C, six points:** Compare lineage-preserving compaction with a new-generation text rebuild. State what existing clients must do, how old updates are handled, and why recovery, retry, audit, and backup retention cannot be collapsed into one window.

## Review checkpoint

A successful design names exactly what can be removed and why every required recovery path still exists afterward. It also resists the seductive but incorrect shortcut of calling equal visible strings equivalent collaborative states. The durable system is the combination of state, identity, ordering, and recovery metadata; optimizing one component cannot silently discard the others.

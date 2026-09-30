# 23. Storage format migration without evidence loss

The constructor in [store.js](../../server/store.js) accepts records with format equal to one and rejects incompatible or malformed stored documents. It also checks the filename against the record ID, metadata shape, timestamps, Base64 encoding, decoded state size, and Yjs update validity. This chapter uses that strict loader as the starting point for a proposed format migration workflow. The workflow is educational design work; the application does not currently ship a migration command. Consult the [review](review-08-durability-and-protocol-evolution.md) after attempting the exercises.

## Format is different from metadata version

The `format` field identifies the representation expected by the loader. The `version` field participates in conditional metadata changes. They have different purposes. Renaming a document increments metadata version while leaving format unchanged. A migration might change format without representing a user rename. Reusing one field for both concepts would make concurrency checks and compatibility decisions ambiguous.

Suppose a future record adds a required acceptance sequence and a generation identifier. An old loader expecting format one should not silently interpret the new shape under assumptions it no longer understands. Conversely, a new loader must decide whether it can read old records directly, migrate them, or reject them with a clear instruction. The decision belongs to a compatibility policy, not an incidental default value inserted while parsing.

The current strict rejection has an operational consequence: one invalid record can prevent the store from loading, and the catch destroys the documents already loaded into memory. The error says files were not replaced. That preserves stored evidence while refusing to operate on an incomplete collection. A proposed migration tool should retain this evidence-preserving attitude even if it offers more detailed per-file diagnostics.

## Inventory before transformation

Begin a migration plan with a read-only inventory of an explicitly named source directory. Record each relevant filename, content hash, format, document ID when parseable, and validation status. Do not print document text into routine logs. A count of valid and invalid records is useful, but the exact paths and hashes are necessary to explain which inputs produced an output later.

The inventory should distinguish invalid JSON, identity mismatch, unsupported format, invalid metadata, invalid Base64, oversized decoded state, and invalid collaborative update. These categories point to different remedies. Treating every failure as an old format can destroy corrupted or malicious input by "repairing" it into something unrelated to the original intent. A migration is a defined transformation between supported representations, not permission to guess missing business facts.

For records the tool cannot interpret, preserve the original and stop or quarantine according to an explicit policy. Quarantine should mean moving or copying into a controlled evidence area only when authorized and designed, not silently discarding the record. For this course, plan transformations against fresh owned copies rather than modifying the application's data directory. No exercise requires touching a live document store.

## Deterministic transformation

A migration should produce the same logical output from the same valid input and declared migration parameters. If a new field needs a timestamp, distinguish the original document timestamp from the migration execution timestamp. Do not overwrite createdAt with the migration time simply because that value is convenient. If a new generation ID must be assigned, record its mapping so rerunning the migration does not create a different identity each time.

Consider a new acceptance sequence. The old format contains only a latest full state, not a historical sequence of every accepted update. A migration cannot reconstruct that missing history honestly. It can assign a documented baseline sequence such as zero for the imported snapshot, then begin counting future accepted operations. The UI and receipt protocol must understand that this baseline is not evidence that the document has never been edited.

Likewise, adding an author field does not reveal the historical author of existing content. The correct representation may be unknown or imported, with provenance pointing to the old record. Inventing an account based on the current operator would make the migration appear more complete while corrupting its meaning. Good migrations preserve uncertainty where the source lacks information.

## Validate outputs independently

Do not validate migrated records only by checking that the migration function returned without throwing. Run the target-format parser or loader against the output in an isolated directory. Compare stable facts that should survive: document ID, title, deletion status, metadata version according to the policy, timestamps where preserved, and reconstructed visible text. Also compare collaborative state semantics where required; visible text alone may not establish preservation of all CRDT information.

A round trip can be useful if both old and new formats have well-defined conversions, but many migrations are intentionally one-way. In that case, preserve source backups and define explicit invariants instead of manufacturing a lossy reverse conversion to claim success. A byte hash will usually change after serialization, so distinguish byte preservation from semantic preservation. Both may be relevant, but they answer different questions.

For a tombstone, the important invariant is continued deletion and ID reservation under the chosen policy. A migration that reconstructs an empty active document because the stored Yjs state is empty has confused content with lifecycle. Deleted records have metadata meaning independent of text content. Test an active empty document and a deleted empty document separately so the migration cannot collapse them into one case.

## Cutover and rollback are operational protocols

A successful offline transformation does not complete a deployment. The service must stop or otherwise fence writers while selecting the authoritative input snapshot and switching to the new format. If writes continue during migration, the transformed output can omit accepted updates or conflict with newer records. A proposal should name the cutover owner and the exact point after which the new format becomes authoritative.

Rollback also needs a policy for writes accepted after cutover. Restoring the pre-migration backup may discard those writes. Therefore, "we have a backup" is not enough to claim lossless rollback. Options include a read-only validation period, a compatible dual-read strategy, or an explicit reverse transformation for new writes, each with costs and failure modes. Choose a narrow workflow appropriate to the service rather than promising zero downtime by default.

If a rollout supports mixed application versions, define which versions can read and write each format. An older process writing format one after a newer process writes format two could erase new fields or violate invariants. The earlier multiple-writer chapter applies here: deployment compatibility is part of storage authority. A directory shared by old and new writers is not safe merely because each process can parse its own records.

## A migration dry-run package

Design a package containing synthetic records for an active document, an active empty document, a tombstone, an unsupported future format, invalid JSON, and a filename/ID mismatch. The dry run should produce a manifest of planned actions and validation results without replacing inputs. A separate explicit apply step can operate on an owned destination only after the plan is understood. In this course, author the manifest schema and expected results; do not run a real migration against application data.

The manifest should include source hash, target hash when generated, transformation version, invariant checks, and unresolved issues. It should not include full document content unless the controlled fixture specifically requires it. If two source records map to the same destination, fail rather than letting iteration order choose a winner. Identity collisions deserve a domain decision, not a last-write-wins accident during maintenance.

## Exercises

**BW-23A, eight points:** Design a format-two record adding a generation and acceptance baseline. Explain how it differs from metadata version, what historical facts cannot be reconstructed, and how a tombstone remains distinct from an empty active document.

**BW-23B, six points:** Specify the dry-run manifest and expected results for the six synthetic records. Include collision handling and evidence preservation. Identify one invariant that visible-text equality alone cannot prove.

**BW-23C, six points:** Write a cutover and rollback plan with an explicit writer fence. Explain what happens to writes accepted after cutover and why restoring the old directory is not automatically lossless rollback.

## Exit evidence

A sound migration proposal is reproducible, preserves provenance, and refuses to invent missing history. Its strongest artifact is not a script that rewrites many files quickly; it is a transformation contract whose outputs can be traced back to exact inputs and whose deployment boundary prevents accepted work from disappearing between formats.

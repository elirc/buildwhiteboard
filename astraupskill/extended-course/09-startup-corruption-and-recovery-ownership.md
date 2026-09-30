# 09. Startup corruption and recovery ownership

Persistence is not complete when a write succeeds once. A later process must load the record, validate its identity, reconstruct collaborative state, and decide what to do when one file is damaged. BuildWhiteboard's [DocumentStore constructor](../../server/store.js) rejects invalid stored records and refuses to replace files during load failure. This chapter uses that boundary to design a recovery workflow that preserves evidence.

## Startup enumerates stored records

The constructor resolves its directory, creates it if needed, and scans filenames ending in .json. Each selected file is read and JSON-parsed. It validates record.id and requires the filename to equal that id plus .json. It also requires format one and rejects an identity already loaded into entries.

Those checks prevent accepting an arbitrary filename as the authority for a different embedded document id. They also make the record format explicit. A future format migration needs a controlled path; silently treating every unknown format as current could misinterpret content. Files with other extensions are not selected by this scan, which includes the temporary .tmp names used by persist.

A leftover temporary file therefore does not automatically become a loaded document. That is useful, but it is not a recovery algorithm that decides whether the temporary contains a newer accepted state. A recovery tool must inspect and classify such artifacts under an explicit policy rather than blindly renaming every leftover file over its destination.

## Metadata validation is concrete and limited

Title is checked with validateTitle, version must be a positive safe integer, and deleted must be boolean. Timestamps must be strings whose Date.parse values are finite. The constructor does not enforce createdAt before updatedAt or require one canonical timestamp spelling. Its title validation calls the trimming validator but does not assign the returned trimmed title back into the record during loading.

These details distinguish validation from normalization. A hand-edited stored title with surrounding spaces can pass the nonempty/length check while retaining its original spelling in record. A future repair tool should not silently claim it preserved bytes if it normalizes them. State whether the goal is strict validation, canonical rewrite, or user-approved recovery.

The encoded update must match the base64 shape regular expression. Decoded bytes must fit maxStateBytes. The constructor creates a Y.Doc and applies the update, destroying that new doc if application fails. Syntax-valid JSON alone is therefore far from enough to load a record; encoded collaborative state has its own parser and size boundary.

## One bad file stops this store startup

If an error occurs while loading any selected record, the constructor destroys documents already loaded, clears entries through destroy, and throws a wrapped error explaining that stored documents could not be loaded and files were not replaced. It does not continue with a partially available set or overwrite the damaged record with an empty document.

This is an availability tradeoff worth understanding. Refusing partial startup preserves a clear failure signal and avoids silently hiding one document. A product might later choose quarantine-and-continue, but that changes the contract and requires a user-visible indication of unavailable records. A server that simply skips errors could look healthy while omitting important data from the list.

The error wrapper includes a cause. Operational tooling can preserve the original diagnostic for investigation while controlling what is exposed to users. Do not copy arbitrary stored content into logs just to explain a parse failure. File identity, failure category, and a protected artifact location can often provide enough initial evidence.

## Design a recovery artifact before a repair

A safe learning experiment creates a fresh temporary directory with a synthetic valid record, captures its exact bytes, introduces a controlled corruption in the copy, and attempts loading that fixture. It then asserts startup fails and the bytes remain unchanged. The application data directory is not a practice destination.

A proposed recovery tool should default to producing a separate recovered copy and a report. It should record source hash, selected recovery rule, rejected assumptions, and the new artifact's identity. If it normalizes metadata, the report should list those transformations. If collaborative state cannot be decoded, inventing an empty document is data loss, not recovery, unless the user explicitly chooses that outcome.

Never infer permission to overwrite an original from the fact that a repair candidate loads successfully. Loading establishes structural acceptance under the current constructor, not that all intended content survived. Compare available text, metadata, and history evidence before deciding whether to replace anything.

## Restart evidence has layers

A test that constructs another DocumentStore in the same process can show serialization and loading compatibility. A test that launches the production entrypoint in another process adds evidence about real startup wiring, environment configuration, and process lifetime. The existing server suite includes a separate-process startup case; this course does not rerun it merely by citing it.

Neither test automatically establishes power-loss durability. A graceful close, a killed process, and a sudden storage failure are different conditions. The current persistence method writes and renames but does not explicitly fsync. A durability proposal needs a defined failure model and appropriate platform evidence. Use precise language such as accepted state survives this tested restart schedule.

The store's destroy method releases Y.Doc resources and clears memory. It does not delete stored records. Confusing teardown with deletion can lead to a dangerous test helper that removes real data as part of ordinary shutdown. Keep resource lifecycle and data lifecycle separate, as the first chapter did for presence and content.

## Incident: the server will not start after manual editing

A maintainer edits a JSON record's id but leaves the filename unchanged. Startup rejects identity/format consistency. The first investigation step is to preserve the edited file and compare it with a known valid copy, not rename it immediately until the server starts. The embedded id may have been changed accidentally, or the filename may be wrong; the constructor cannot decide intended identity for the operator.

A useful recovery note identifies which invariant failed, what independent evidence supports the chosen identity, and where the recovered copy is stored. If no independent evidence exists, record the uncertainty. A tool that confidently guesses can create a different document under a familiar name while losing the relationship to old clients.

**BW-09A, eight points:** Build a startup-validation table for malformed JSON, filename/id disagreement, bad version, invalid timestamp, malformed base64, oversized decoded state, and invalid Yjs bytes. Identify the first relevant boundary and retained file behavior.

**BW-09B, six points:** Design an owned corruption fixture with before/after hashes and guaranteed cleanup limited to the fresh directory. Explain why successful loading of a repaired copy is necessary but insufficient evidence of content recovery.

**BW-09C, six points:** Compare same-process reload, separate-process startup, crash recovery, and power-loss durability. Write a bounded claim for each proposed test rather than calling them all restart-safe.

Use [the separate review](review-04-protocol-and-restart.md), then return to [the course route](README.md) for further resource and protocol modules.

# 23. Storage format migration (design)

**Motivating facts.** Every record has `format: 1`, and the loader refuses anything else and stops startup (`server/store.js:34`). `version` is the metadata version, unrelated to the file format. There is no migration code.

## Suppose format 2 adds a field

For example a `generation` number for id reuse, or receipts from chapter 22. A safe migration:

1. **Inventory** every `.json` with its hash, and refuse to start if any record already fails today's validation (fix those first; chapter 09).
2. **Transform deterministically** into a new directory, never in place. Same input → byte-identical output.
3. **Validate independently**: load the new directory with a format-2 loader; compare `metadata()` and text for every document against the old load; tombstones stay tombstones.
4. **Cut over with a fence**: stop writers, migrate, start the new server on the new directory. Rollback = start the old server on the untouched old directory — but any writes accepted after cut-over are not in it.

Decide whether the loader should accept **both** formats for one release. Accepting both is easier to deploy; accepting only one keeps the loader simple.

## Exercises

**BW-23A — record design.** *Goal:* write the format-2 record and the transformation for one format-1 record.
*Check:* `format` becomes 2, `version` is unchanged, and you list which new fields cannot be reconstructed from history (for example the time a past edit was accepted).

**BW-23B — dry run.** *Goal:* specify the dry-run report for six synthetic records: normal, tombstone, empty text, maximum-size state, title with surrounding spaces (accepted on load, chapter 09), and one corrupt file.
*Check:* the corrupt file stops the migration with its name; nothing is written to the source directory. Compare with [review-08](review-08-durability-and-protocol-evolution.md).

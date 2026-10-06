# 24. Compaction and history (design)

**Motivating facts.** Each accepted update rewrites the **whole** encoded state (`server/store.js:96`, `:100-102`). There is no update log and no history: the file is always one snapshot. That is simple and crash-safe (one rename), but write cost grows with document size (chapter 11).

## An append-log alternative

Store `snapshot + [update 1, update 2, …]`; append each accepted update, and periodically **compact** by writing a new snapshot that covers updates up to N.

Recovery rule: `state = snapshot(N) + every update with sequence > N`.

## The checkpoint race

A checkpoint captures state at sequence 100. Updates 101 and 102 are accepted while it is being written.

- Safe: publish the checkpoint as "covers ≤ 100", then delete log entries ≤ 100.
- Unsafe: delete "everything before now" — 101 and 102 are lost.
- Crash before publishing the checkpoint: the old snapshot + full log still recovers.
- Crash after publishing, before deleting: both exist; recovery prefers the newer snapshot and skips covered updates.

Yjs merges duplicate updates, so replaying an already-covered update is harmless — which is why this design is easier with a CRDT than with plain text.

## Exercises

**BW-24A — recovery equation.** *Goal:* write the manifest for a checkpoint (what it covers, how it is published atomically) and the recovery procedure.
*Check:* the manifest is published with the same temp-file + rename technique as `persist` (`server/store.js:108-115`), and recovery never depends on a log entry that cleanup could have deleted.

**BW-24B — trace the race.** *Goal:* trace the 100/101/102 schedule with a crash at each step.
*Check:* no schedule loses 101 or 102. Compare with [review-08](review-08-durability-and-protocol-evolution.md).

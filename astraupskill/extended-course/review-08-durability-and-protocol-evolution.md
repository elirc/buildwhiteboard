# Review 08 — chapters 21-24

## BW-21A

The table in chapter 21, with line anchors: 1 before `server/store.js:102`; 2 inside `persist` between `writeFileSync` (`:112`) and `renameSync` (`:113`); 3 after `:113` but before `:103`; 4 after `:103`, before `server/index.js:218-219`; 5 after the broadcast loop.

## BW-21B rubric

Names the failure model ("process crash on a healthy OS"), defines "saved" as "the rename completed", explicitly excludes power loss and multiple processes, and does not display "Saved" anywhere without an acknowledgment.

## BW-22A

| Effect | Receipt | Retry sees | Problem |
| --- | --- | --- | --- |
| committed | committed | stored response | — |
| absent | absent | normal processing | — |
| committed | absent | 409 / 404 | false failure |
| absent | committed | stored success | false success |

Writing both in the same `persist` call makes the two bad rows impossible.

## BW-22B rubric

Lost response + identical retry → stored response. Second identical retry → same. Same id, different body → 422 with an explanation. After expiry → the server says the receipt expired; the client re-reads state rather than assuming. Content updates keep using Yjs idempotence.

## BW-23A rubric

`format: 2`, `version` unchanged, new fields with defaults, and a list of facts the migration cannot invent (acceptance times, per-edit authors).

## BW-23B rubric

Six records, deterministic outputs, the corrupt file named in the report and halting the run, tombstone preserved, surrounding-space title preserved byte-for-byte unless the report lists a normalisation, source directory untouched.

## BW-24A / BW-24B rubric

Checkpoint manifest `{ coversThrough: N, snapshotFile }` published by temp + rename; log entries ≤ N deleted only after the manifest is published; recovery = newest published snapshot + entries > N. In the 100/101/102 schedule, no step deletes 101 or 102.

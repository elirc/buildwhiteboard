# Review 05 — chapters 10-12

## BW-10A

| Input | Outcome |
| --- | --- |
| upgrade to a deleted id | `HTTP/1.1 404 Rejected`; no WebSocket |
| text frame | close 1003 |
| sync step 1 | step 2 reply; socket stays open; nothing written |
| changing update | persisted, then broadcast to all sockets in the room |
| non-changing update | `applyUpdate` returns `false`; no write, no broadcast |
| type 0, subtype 9 | close 1008 |

## BW-10B

A good comment: "Type 3 (`server/index.js:268-279`) does not reject trailing bytes, unlike type 0 (`:206`) and type 1 (`:226`, `:256`). Suggest `if (decoding.hasContent(decoder)) throw new DocumentError(400, 'Unexpected message data.');` and a test that sends `[3, 0]` and expects close 1008. Low risk — the branch only reads awareness — but it makes the parser's rules uniform." It should not claim a vulnerability.

## BW-11A

The four unbounded quantities named in chapter 11: number of documents, sockets per room, total connections, and per-peer send buffer. Messages per second is a fifth.

## BW-11B rubric

Fresh `DATA_DIR`; at least three state sizes × two peer counts; warm-up runs discarded; correctness asserted after each run (final text on every peer and in the file); median plus a tail percentile only with enough samples; Node version and machine recorded; conclusion limited to "on this machine".

## BW-12A

If a buggy server dropped B's insert for everyone, both peers would show `'A'`. The equality assertion passes; the `length === 2` condition never becomes true, so `until` fails at its 5 s deadline.

## BW-12B

Expected failures are listed in the chapter. The general lesson: a mutation that a test should catch but doesn't is a gap in the suite; a mutation that hangs instead of failing points at a missing timeout.

# Review 02 — chapters 04-06

## BW-04A

1. `join('cedar')`: effect C starts, `POST` in flight.
2. `join('pine')`: React runs C's cleanup — `active = false`, abort, `sessionRef` untouched (C never set it), nothing to destroy. Effect P starts.
3. C's `POST` resolves anyway (abort lost the race). `if (!active) return;` (`client/src/App.tsx:110`) stops it before any `setCurrent` or provider creation.
4. P completes and installs its session.

On `:179`: because React runs C's cleanup before P's effect and P installs only after its own `await`, an unconditional `sessionRef.current = null` would not break this schedule. The comparison is defensive: if a cleanup ever ran after a newer session installed, clearing unconditionally would leave `sessionRef` null and `edit` (`:201`) would ignore every keystroke.

## BW-04B

Moving the ownership check first: Bob's provider relays Alice's presence with Alice's clock. The server already knows that clock, but the ownership check runs first, sees Alice's id owned by Alice's socket, and closes Bob with 1008. Every multi-user room breaks on the first presence relay.

## BW-05A

`'abcabc'` → `'abc'`: prefix 3 (`abc`), suffix 0 (bounded by `next.length - prefix = 0`), so delete 3 at index 3. The prefix loop is greedy, which is why the deletion lands at the end.

## BW-05B

The string form expands `$&` to the match, so the result is unchanged text `Alpha Alpha` and the `toHaveValue('$& Alpha')` assertion fails. A test with an ordinary replacement like `Beta` would not notice the regression.

## BW-06A rubric

1. Identifier per batch of local edits (client-chosen id, or the server's state vector after acceptance).
2. Ack sent only after `persist` returns.
3. Client keeps every unacknowledged batch; a disconnect does not mark it failed.
4. Restart: the server either persists receipts with the content (one write) or the client re-establishes coverage by comparing state vectors after reconnect.
5. Rejection (1008 on 400/413) is final; 1011 is "unknown, may retry".
6. Deletion (4004) during pending work: pending batches are offered for export, never resent.
7. Does not use `version` or `updatedAt`.

## BW-06B

Required tests in the extended model: two pending batches acked independently; an ack for batch 2 does not settle batch 1; `disconnect` leaves both pending; `delete` clears pending and blocks new proposals. Counterexample to include: a client rule "disconnect ⇒ rejected" fails the lost-acknowledgment schedule.

# 15. Revocation during collaboration (design)

**Motivating fact.** Today the only way the server ends a live session for policy reasons is deletion: the HTTP `DELETE` handler closes the room's sockets with 4004 (`server/index.js:155-157`), and each later message would fail `store.require` anyway (`:200`). Once chapter 14 adds membership, removing a member must have an equally clear boundary.

## The question

When B's access is removed, which of B's updates are accepted?

- **Before the revocation commits:** accepted and stay — they are other people's document now too.
- **In flight** (sent, not yet processed): decide. Re-checking membership at the top of every message (next to `store.require(id)`) gives a crisp rule: anything processed after the commit is rejected.
- **After:** rejected, socket closed with a distinct code (for example 4003), so the client can say "access removed" instead of "document deleted" (the client today only special-cases 4004, `client/src/App.tsx:140-149`).

B's browser may still hold unsent or rejected local text. Offer an export of it; do not silently discard it and do not resend it.

## Options for enforcement

| Approach | Cost | Failure mode |
| --- | --- | --- |
| check membership on every message | one lookup per message | none beyond lookup latency |
| cache per socket, invalidate on change | fast | a missed invalidation leaves access open |
| time-limited lease | simple | access lingers until the lease expires |

## Exercises

**BW-15A — revocation boundary.** *Goal:* write the rule and trace an edit before, during, and after it.
*Check:* the rule names a single commit point; the trace separates "accepted on server" from "still visible in B's textarea"; the client close-code handling is specified. Compare with [review-06](review-06-command-ownership-and-multiple-writers.md).

**BW-15B — client states.** *Goal:* design the client's states for deleted (4004), revoked, downgraded to reader, and transient disconnect.
*Check:* each state has a distinct trigger, message, and editability; a late event from an old session cannot change the new session's state (reuse the `active` guard from chapter 04).

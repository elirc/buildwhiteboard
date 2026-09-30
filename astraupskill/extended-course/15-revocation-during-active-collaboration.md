# 15. Revocation during active collaboration

Granting access at connection time is only one moment in a collaboration session. A document can be deleted, a member removed, a role downgraded, or a session invalidated while a socket remains open. This chapter designs those transitions as an extension to the membership proposal. The current server implements deletion closure, but not authenticated membership revocation.

Use [the current room and socket lifecycle](../../server/index.js) and [client connection-close handling](../../client/src/App.tsx) as integration anchors. The objective is a deterministic policy for what happens to already-connected users, queued work, and accepted edits when permission changes.

## Define the revocation boundary

Choose when revocation becomes authoritative. A simple policy might say that once the membership update commits, later content acceptance must reject that actor. That still leaves requests already being accepted and broadcasts already sent. A stronger or different policy might coordinate revocation with a per-document queue so its position determines which operations precede it.

Write a timeline with edit A waiting, revocation R committing, and edit B arriving afterward. Specify whether A is accepted based on when it passed authorization, when it enters the acceptance queue, or when persistence occurs. Each choice has implementation costs and user-visible consequences. Avoid phrases such as immediate revocation without defining the ordering event.

A server can close sockets after updating membership, but closure delivery is not instantaneous and an in-flight message can race it. The acceptance path still needs an authoritative check or a serialized policy state. Socket closure is feedback and resource cleanup; it should not be the sole security mechanism if messages can be processed before the close completes.

## Accepted work and speculative work differ

Revocation should not automatically erase edits already accepted under valid permission unless the product explicitly supports moderation or rollback. A collaborator may retain a local speculative edit that the server refuses after revocation. The UI should explain that loss of access changed acceptance, while preserving an export or copy path only if product policy permits it.

Do not promise that revocation removes every copy of previously disclosed content from the former member's device. They may already have received text or exported it. The access policy can stop future disclosure and mutation through this service, but retrospective control over all copies is a different and often impossible guarantee. State the actual boundary in the design brief.

Presence cleanup also matters. Removing a member's edit permission may leave read permission and presence enabled, while removing all access may require closing the socket and removing their awareness state. A single revoked flag may be too coarse for role downgrade. Define allowed transitions between reader, editor, and no access.

## Client errors need an identity-aware state

The current client specially handles deletion code 4004 and otherwise follows provider status/reconnect behavior. A proposed revocation signal should not be silently interpreted as a transient network error that retries forever. It needs a terminal or permission-refresh state tied to the current session.

An old revocation event from a previous connection must not disable a new authorized session accidentally. The active flag and session ownership patterns from chapter four provide a useful starting point. The event should carry or be associated with enough context to identify the connection and document whose permissions changed.

The UI also needs to distinguish downgrade from deletion. Deleted means the document identity is tombstoned under the current store policy. Revoked means the document may remain active for other people. Conflating them can lead to misleading recovery actions, such as suggesting a new id when the right step is requesting access.

## Deterministic revocation experiments

Use a synthetic policy store and explicit gates. Pause an update before its final authorization/acceptance boundary, commit revocation, then release the update. Assert the result according to the chosen policy. Repeat with an update already accepted before revocation to show that accepted state remains coherent.

Then test two sockets for the same user and one for another user. Revoking the first user should affect every relevant connection without closing the unrelated authorized collaborator. Test a role downgrade separately so a policy implementation cannot pass by disconnecting everyone for every change.

Record policy version, actor, document, queued attempt, accepted state, and client status. Do not use wall-clock sleeps as the definition of which event won. Timing delays can help await observable effects, but the causal gate should make the intended order explicit.

## Cache invalidation is part of enforcement

If membership is cached at connection time, revocation must invalidate or refresh that cache. A periodic refresh creates a bounded delay only if its timing and failure policy are actually enforced. If a refresh fails, decide whether to fail closed, retain a short lease, or close the connection. The decision depends on product requirements, but it must not be an accidental default.

A lease-based proposal can attach an expiry to permission evidence and require renewal before accepting further work. That is not implemented by the current store. The exercise should compare its availability and enforcement tradeoffs with checking authoritative policy on every accepted operation or serializing permission changes into the document's operation stream.

## Independent practice

**BW-15A, eight points:** Specify the exact revocation boundary and trace edits before, waiting at, and after it. Separate accepted text from local speculative text.

**BW-15B, six points:** Design client states for reader downgrade, full revocation, deletion, and transient disconnect. Include a late event from an old session.

**BW-15C, six points:** Compare per-operation checks, invalidated connection cache, and expiring permission lease. Provide one failure schedule for each and a deterministic test plan for your choice.

Review with [the ownership guide](review-06-command-ownership-and-multiple-writers.md), then continue to [multiple server processes](16-multiple-writers-and-file-authority.md).

# Review 06. Command retries, membership, and multiple writers

## BW-13A: create-or-open still validates input

Absent valid id persists and creates; accepted retry returns existing metadata without renaming; changed valid title is ignored for an active existing record; invalid title rejects before that lookup branch; tombstoned id conflicts. Award four points for branch outcomes and four for title/persistence observations. Idempotent effect does not require identical status on the first and later calls.

## BW-13B: recovery evidence differs by command

Create retry can open the active identity with 200 after an original 201 was lost. Rename retry with the old version conflicts even if the current title matches the proposal. Delete retry reaches require and sees 404 after tombstoning. None is a retained original-operation receipt. Award three points for outcomes and three for the remaining uncertainty.

## BW-13C: new intent allocates once

Allocate a document id once per logical new-document attempt and retain it through retries. Join existing uses the selected existing identity. A future authorization layer must protect the existing-id open branch and derive new ownership from the trusted actor. Award three points for attempt lifetime and three for policy integration.

## BW-14A: cover every resource path

A complete matrix distinguishes metadata reads/writes, content join/update, presence, deletion, and membership administration. Two-user symmetry catches accidental global access; grant-positive cases catch reject-everyone implementations. Award four points for action coverage and four for discriminating fixtures.

## BW-14B: disclosure includes more than status

If nonmembers should see 404, lists, bodies, Location headers, and upgrade responses must not reveal hidden titles or content contrary to policy. Synthetic markers make leakage observable. Award three points for the chosen policy and three for cross-protocol observations. This is proposed behavior, not the current unauthenticated server.

## BW-14C: a principal is an input to policy, not proof of authentication

A synthetic principal fixture tests policy composition under supplied identity. Real credential/session verification needs separate evidence. Derive owner and actor from trusted context, then enforce permissions before disclosure or mutation through the authoritative service path. Award three points for composition and three for evidence limits.

## BW-15A: define the ordering event

A correct proposal chooses when revocation takes effect relative to queued acceptance and tests that schedule explicitly. Accepted prior work remains accepted unless a separate moderation contract says otherwise. Local speculative work can remain unaccepted after access loss. Award four points for the boundary and four for state distinctions.

## BW-15B: permission changes are not every disconnect

Reader downgrade, full revocation, deletion, and transient transport loss need different actions. An old-session event must not disable a new authorized session. Award three points for state distinctions and three for ownership. Reconnect forever is not an adequate response to a known terminal permission change.

## BW-15C: caches need expiry or invalidation evidence

Per-operation checks incur authoritative lookup cost; connection caches need reliable invalidation; leases need enforced expiry and a renewal-failure policy. Any chosen design requires deterministic tests around the boundary. Award three points for tradeoffs and three for failure schedules. Do not call eventual refresh immediate revocation without a bounded contract.

## BW-16A: shared storage paths do not merge memory

Two processes can accept expected version one against separate maps and both write version two. A stale content record can also overwrite a tombstone if the proposed storage mechanism lacks lifecycle predicates. Award four points for each schedule and source assumption. Synchronous methods only constrain their own process execution.

## BW-16B: choose authority before components

Assign acceptance, durable state, peer fan-out, and failover to a coherent strategy. A single owner, transactionally coordinated repository, or append log can be explored, but each needs an explicit split-brain or stale-reader story. Award four points for ownership and two for a documented unsupported mode. Listing technologies without a failure schedule is incomplete.

## BW-16C: independent actors must cross the claimed boundary

Use independent maps/processes or real storage connections, coordinate their initial observations, then release competing operations. Assert metadata winner, accepted content retention, and nonresurrection after deletion. Award three points for actual actor independence and three for state evidence. A shared object or preprogrammed conflict response does not establish cross-process correctness.

These twelve exercises add two hundred forty points. Return to [the route](README.md) with one chosen architecture and a precise list of current versus proposed guarantees.

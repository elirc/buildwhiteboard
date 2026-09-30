# 16. Multiple writers and file authority

The current DocumentStore keeps an in-memory map and writes JSON files in one directory. Running two independent server processes against that same directory does not make them a coordinated collaboration cluster. This chapter designs a multi-process extension by first constructing counterexamples against the naive shared-directory approach.

Read [store.js](../../server/store.js), especially constructor, rename, applyUpdate, and persist. The synchronous methods avoid interleaving inside one process during their immediate execution, but another process has its own memory and scheduling. A file path shared by both processes is storage access, not an automatic lock or compare-and-swap protocol.

## Two maps can start from the same version

Processes A and B load metadata version one. A renames to Roadmap with expected one, writes version two, and updates its memory. B still holds version one. B can accept Questions with expected one against its own map and write another version-two record. The final file reflects whichever replacement wins, while each process may believe its own result is authoritative.

The existing metadata version check therefore supplies one-process behavior, not a cross-process guarantee. A load balancer could send successive requests to different maps and expose inconsistent titles or versions. A retry may read a different process's stale state even without a new user edit.

A file lock proposal must specify its scope and refresh behavior. Acquiring a lock only around renameSync is insufficient if the candidate was constructed from stale memory before the lock. The process needs to read or validate authoritative state under the same protected operation, and readers need a coherent cache policy afterward.

## Content merging does not repair lost durable snapshots automatically

Yjs can merge concurrent updates when those updates reach the same document state. But two processes that independently clone stale live documents and overwrite whole-state JSON snapshots may fail to persist the union. The fact that each incoming update is valid does not ensure both updates are represented in the final destination file.

A multi-process design must route updates to an authoritative document owner, merge through shared durable storage, or otherwise coordinate accepted state. It must also deliver accepted updates to peers connected to other processes. A shared database without a cross-process broadcast mechanism can store correct content while leaving remote clients stale; a broker without durable acceptance can broadcast work that later disappears.

Separate three responsibilities: acceptance order, durable representation, and fan-out. One component can own more than one, but the design should say which. This prevents vague diagrams where arrows labeled sync hide both persistence and delivery assumptions.

## Choose one authoritative strategy

A single-owner-per-document design routes all operations for a document to one active owner and replicates accepted updates. It needs ownership transfer, failure detection, and protection against two simultaneous owners. A transactional database design can store operation records or snapshots with conditional metadata, but still needs a way to notify connected peers. An append-log design can preserve update history and derive snapshots, with compaction and replay policies.

These are alternatives for a learning proposal, not installed features. Choose one and write the smallest two-process schedule it must handle. Do not combine database, broker, leases, and distributed locks merely to make the architecture sound advanced. Every added component creates another failure boundary and evidence requirement.

For a first capstone, a transactional store plus an explicit single-process collaboration owner may be a reasonable intermediate step. It improves restart storage while retaining a documented deployment limit. A honest single-owner deployment can be preferable to an unverified multi-writer claim.

## Metadata and content need a shared lifecycle

Deletion must prevent future updates across every process, not only the process that wrote the tombstone. Rename must preserve content and vice versa. If one process writes a content snapshot from a stale record after another process deletes it, a naive replacement can accidentally restore deleted false in the file. That is a concrete lifecycle race the repository contract must prevent.

A proposed stored document generation and lifecycle version can help reject stale operations. The acceptance predicate should include the relevant active generation or tombstone state. A stale content update must not resurrect an identity simply because its CRDT payload is valid. Content convergence and lifecycle authority remain different contracts.

Receipt storage from the acknowledgment capstone also joins this boundary. A process must not acknowledge an update that another writer immediately overwrites without retaining its effect under the chosen guarantee. State whether acknowledgment means local acceptance, replicated acceptance, or durable commit in the authoritative store.

## Evidence for a two-process proposal

Use two independent processes or truly independent adapter connections where the mechanism requires them. Coordinate both to observe the same starting version, then release competing operations. Assert one-winner metadata behavior, union of accepted content updates under the selected policy, tombstone persistence, and consistent reads after both actors settle.

A test using two references to the same DocumentStore object does not reproduce independent maps. A test stubbing one update as conflict does not prove the storage predicate. The fixture must cross the actual authority boundary being claimed. Keep synthetic documents small and use a fresh owned storage location.

## Independent practice

**BW-16A, eight points:** Draw the two-process stale-version rename schedule and a content-after-delete resurrection schedule for the naive shared-directory design. Identify which current source assumptions stop being valid.

**BW-16B, six points:** Choose one authority strategy and assign acceptance, durability, fan-out, and ownership recovery to named components. State one deliberately unsupported deployment mode.

**BW-16C, six points:** Design a deterministic two-actor test plan that cannot pass merely because both actors share one in-memory map. Include metadata, content, and deletion assertions.

Use [the separate review](review-06-command-ownership-and-multiple-writers.md), then return to [the course route](README.md) for further recovery and capstone work.

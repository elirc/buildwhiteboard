# 29. Independent storage acceptance capstone

The storage capstone asks you to defend an acceptance boundary under controlled failures. The current implementation in [store.js](../../server/store.js) validates a candidate, persists it, and only then mutates accepted live state. The adapter in [index.js](../../server/index.js) broadcasts changed accepted updates. Your task is to design a focused test harness and proposed extension without changing production data or claiming broader durability than the evidence supports. Read the [review](review-09-operations-and-independent-capstones.md) after drafting the evidence package.

## Choose one extension

Select either an operation-receipt prototype or a checkpoint-journal prototype. Do not implement both in the first iteration. The receipt prototype focuses on immutable operation identity, matching retries, mismatched payloads, and effect/receipt atomicity. The journal prototype focuses on recovery from a checkpoint plus accepted records, publication ordering, and safe reclamation. Both must preserve document identity, tombstones, and the distinction between metadata version and content acceptance.

Write a one-page contract before choosing storage libraries. Identify the authority that serializes acceptance, the durable unit, the failure model, and the client-visible result. If your prototype is a pure in-memory model, say so prominently and do not use it to claim filesystem durability. If it uses files in an owned temporary directory, define the exact cleanup ownership and the platform assumptions that remain outside the test.

The application source is your behavioral reference, not permission to modify its data directory. A capstone artifact should be independently reviewable and removable. It must not require changing the current server's configuration, deleting records, installing dependencies, or editing learner answers elsewhere in the repository. A small prototype with explicit limits is more valuable than a sprawling replacement whose safety and evidence are unclear.

## Preserve the existing invariants

List the current invariants you will preserve: invalid IDs are rejected; deleted IDs do not become active again; metadata changes require the expected positive version; rejected content does not mutate accepted live state; accepted content is persisted before the adapter broadcasts it; candidate resources are destroyed; and normal recovery refuses malformed stored records instead of silently replacing them.

Some invariants may need refinement in a new design. For example, a journal can preserve accepted state through a different durable representation than the current full snapshot. That is acceptable if the contract states how recovery reconstructs the same authority. What is not acceptable is silently weakening the ordering so clients observe content before the prototype has reached its declared acceptance boundary.

Separate current-source invariants from proposed additions. Receipt uniqueness is a proposed addition. A monotonic journal sequence is a proposed addition. Authentication is outside the current server and may be represented by a fixed synthetic actor in the model, but that fixture must not be described as a tested login system. The review should be able to identify which guarantees were inherited, added, or deliberately left out.

## Build the failure matrix

For the receipt option, inject failure before candidate validation, after validation but before commit, after effect/receipt commit but before response, and during recovery lookup. Include matching retry, mismatched retry, expired receipt, deleted document, and a second writer attempting the same operation identity. The expected result must distinguish rejected, accepted, acknowledged, and unknown.

For the journal option, inject failure during record append, after append but before acknowledgement, during checkpoint construction, after checkpoint publication but before cleanup, and during cleanup. Include a truncated tail, a gap, a duplicate record, an inconsistent checkpoint sequence, and an old-generation update. State whether each case is recoverable, rejected, or requires operator intervention under your chosen format.

An injected exception should be attached to a named phase. A single generic failing-storage stub cannot cover all these windows. Likewise, a successful restart test after a clean shutdown does not establish crash recovery from a partially published checkpoint. The matrix should identify precisely which experiments are model checks and which require a real process or filesystem boundary.

## Ownership-safe harness design

If the harness creates files, use a uniquely created directory under a declared temporary parent and retain the exact resolved path. Cleanup must verify that the path remains within that parent, is not the parent itself, and matches the harness's ownership record. Never derive recursive deletion from an unchecked user-supplied string or from the application's configured data directory.

Keep source fixtures immutable and write transformed outputs elsewhere. Record hashes before and after when preservation matters. If a test deliberately corrupts a record, corrupt only the owned copy and retain a readable description of the intended corruption. The harness should not need access to real collaborative content; synthetic documents are enough to test identity, version, and recovery rules.

On failure, decide whether to retain the owned directory for diagnosis or clean it automatically. Either policy can be valid, but report it. A failing cleanup should not hide the primary assertion failure. The test output should identify the owned path without dumping document payloads. This gives a reviewer enough information to investigate safely and avoids treating maintenance convenience as permission to erase evidence.

## Evidence beyond a green test count

Report the number of checks, but also report the boundaries they cover. A pure transition test can prove that a model rejects a mismatched fingerprint. It cannot prove a database uniqueness constraint under two independent transactions. A single-process file test can prove that its observed record survives a restart in that environment. It cannot prove coordinated access by multiple server processes unless those processes are actually part of the experiment.

For each important claim, provide a counterexample the test would catch. If the persistence call moved after live mutation, which assertion fails? If a same-ID/different-payload retry returned the previous success, which assertion fails? If cleanup deleted records beyond the checkpoint sequence, which recovery case exposes the loss? This mutation-oriented reasoning makes the evidence more meaningful without requiring a broad mutation-testing framework.

Also provide a limitation that the test intentionally does not address. This is not a weakness to conceal. It tells the next engineer where further work is needed. The capstone is successful when its claims are both useful and bounded, not when every possible failure is declared solved.

## Exercises

**BW-29A, eight points:** Choose one extension and write its acceptance contract, preserved invariants, and explicit exclusions. Identify the authoritative durable unit and the point at which a client may receive success.

**BW-29B, six points:** Create the phase-specific failure matrix and expected outcomes. Include one accepted-but-unacknowledged case and one case that must stop recovery rather than guessing a repair.

**BW-29C, six points:** Specify the owned-directory harness or pure-model boundary and the evidence report. Name three deliberate implementation mistakes your assertions would detect and one material guarantee they would not establish.

## Capstone assessment

Award thirty points for a coherent acceptance contract, thirty for phase-specific evidence, twenty for identity and lifecycle preservation, and twenty for safe experimental ownership and honest limitations. A prototype that writes into the live application directory fails the ownership criterion regardless of its feature completeness. A prototype that reports uncertainty correctly after a lost response can earn full correctness credit; false certainty is not a feature.

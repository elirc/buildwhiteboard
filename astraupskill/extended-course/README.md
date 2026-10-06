# BuildWhiteboard extended course

Thirty short chapters that take one boundary of this app at a time and go deeper than the [core course](../README.md). Nine review files hold the answers. One runnable lab, `labs/acceptance-model.cjs`, needs nothing installed.

## Two kinds of chapter

- **Current code** (01-05, 07-13, 17-20): every claim is about code in this repo and carries a `file:line` anchor. Exercises have a Check you can confirm by reading the cited lines, running a command, or running the server tests.
- **Design** (06, 14-16, 21-30): the feature does not exist. The chapter states the code fact that motivates it, asks for a design, and gives the rubric in the review file. Nothing in these chapters describes current behavior unless it has a `file:line` anchor.

Chapters are deliberately short. The core course already explains the basics (two channels, persist-before-publish, tombstones, presence ownership); these chapters do not repeat them.

## Route

| # | Chapter | Kind | Answers |
| --- | --- | --- | --- |
| 01 | [Content, metadata, and presence](01-separate-content-metadata-and-presence.md) | current | [review-01](review-01-storage-and-metadata.md) |
| 02 | [Persist before live state](02-persist-before-live-state.md) | current | review-01 |
| 03 | [Metadata conflicts and tombstones](03-metadata-conflicts-and-tombstones.md) | current | review-01 |
| 04 | [Room lifetimes and presence echoes](04-room-lifetimes-and-presence.md) | current | [review-02](review-02-lifetimes-editor-and-capstone.md) |
| 05 | [Editor transformations](05-editor-transformations-and-observation.md) | current | review-02 |
| 06 | [Capstone: acknowledged recovery](06-capstone-acknowledged-recovery.md) | design | review-02 |
| 07 | [Phase model lab](07-phase-model-and-falsifiable-claims.md) | current (lab) | [review-03](review-03-model-evidence.md) |
| 08 | [HTTP envelopes and error origins](08-http-envelopes-and-error-origins.md) | current | [review-04](review-04-protocol-and-restart.md) |
| 09 | [Startup corruption](09-startup-corruption-and-recovery-ownership.md) | current | review-04 |
| 10 | [WebSocket envelopes and close codes](10-websocket-envelope-and-close-evidence.md) | current | [review-05](review-05-envelopes-budgets-and-tests.md) |
| 11 | [Resource budgets](11-resource-budgets-and-acceptance-cost.md) | current | review-05 |
| 12 | [Tests as bounded evidence](12-tests-as-bounded-evidence.md) | current | review-05 |
| 13 | [Create-or-open and retry](13-create-or-open-and-command-retry.md) | current | [review-06](review-06-command-ownership-and-multiple-writers.md) |
| 14 | [Document membership](14-proposed-document-membership-boundary.md) | design | review-06 |
| 15 | [Revocation during collaboration](15-revocation-during-active-collaboration.md) | design | review-06 |
| 16 | [Multiple server processes](16-multiple-writers-and-file-authority.md) | design | review-06 |
| 17 | [Delayed imports](17-delayed-imports-and-session-identity.md) | current | [review-07](review-07-client-boundaries.md) |
| 18 | [Unicode and text transformations](18-unicode-selections-and-text-transformations.md) | current | review-07 |
| 19 | [Preview, copy, download](19-preview-copy-download-and-content-trust.md) | current | review-07 |
| 20 | [List freshness and partial success](20-list-freshness-and-partial-success.md) | current | review-07 |
| 21 | [Crash windows](21-durability-contracts-and-crash-windows.md) | design | [review-08](review-08-durability-and-protocol-evolution.md) |
| 22 | [Receipts and retry](22-proposed-receipts-and-retry-fingerprints.md) | design | review-08 |
| 23 | [Storage format migration](23-storage-format-migration-without-evidence-loss.md) | design | review-08 |
| 24 | [Compaction and history](24-compaction-checkpoints-and-history-semantics.md) | design | review-08 |
| 25 | [Backpressure](25-backpressure-and-fair-acceptance.md) | design | [review-09](review-09-operations-and-independent-capstones.md) |
| 26 | [Diagnostics](26-diagnostics-that-preserve-causality.md) | design | review-09 |
| 27 | [Deployment and proxies](27-deployment-origins-and-proxy-boundaries.md) | design | review-09 |
| 28 | [Client race capstone](28-independent-client-race-capstone.md) | design | review-09 |
| 29 | [Storage acceptance capstone](29-independent-storage-acceptance-capstone.md) | design | review-09 |
| 30 | [Maintainer handoff](30-maintainer-handoff-and-evidence-renewal.md) | design | review-09 |

## Ground rules

- Attempt an exercise before opening its review.
- Experiments that write documents use a fresh temporary `DATA_DIR`, never `server/data`.
- Exercises marked "needs install" require `npm ci --prefix server`; the rest need only Node.
- Put your own code (models, tests) in new files; do not overwrite `labs/acceptance-model.cjs`.

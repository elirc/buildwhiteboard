# Verification record and practical limits

The project was repaired and tested in an isolated copy before delivery. The original startup command failed immediately because CommonJS `require` was used in an ES-module package. The implementation now uses the installed protocol APIs, and the production entrypoint is exercised by a separate-process test. Original document data and generated dependency/build directories are excluded from the delivery manifest.

The environment used Node 22.16.0, npm 10.9.2, the three checked-in dependency lockfiles, and Playwright's matching Chromium 148.0.7778.96. Locked installs succeeded for root, client, and server. Verification passed **17 backend tests** using real HTTP, WebSocket providers, Yjs documents, temporary filesystem storage, injected persistence failures, an actual failed rename, and separate-process startup.

Backend coverage includes metadata create/read/list, validation, UTF-8 chunk boundaries, competing rename versions, stale deletion, persisted tombstones, room isolation, bidirectional and concurrent content convergence, server recreation, presence cleanup, active deletion, failed-write preservation, update limits, corruption rejection, and temporary-file cleanup. The first presence integration attempt failed because ordinary relayed awareness updates were treated as new ownership claims; the corrected behavior passes with standard clients.

Verification also passed **eight Chromium browser scenarios**, for **25 distinct tests total**. They cover two-client editing and preview, presence/tools/sanitization, a narrow viewport, rename/reload and cancelled deletion, confirmed deletion across tabs, room isolation with literal replacement text, stale title conflicts, and confirmed import with toolbar formatting. Lint, TypeScript checking, and the production build passed.

Visual review found clipped text labels caused by old icon-width toolbar CSS. The layout was corrected, the production build rerun, and the two affected desktop/narrow browser scenarios rerun successfully. The narrow test now checks that toolbar labels fit their buttons and the page does not overflow horizontally. These two reruns are additional verification of existing cases, not two new distinct tests. The final screenshots were inspected:

- [Desktop workspace](images/desktop.png)
- [Narrow workspace](images/narrow.png)

The delivery logs (project delivery ID `092c5e5b7052`) were kept in a folder on the machine that did the repair; they are not part of this repo.

This remains a local shared lab. It has no authenticated ownership, membership revocation, database, multi-process coordination, durable per-edit acknowledgment, complete IME/remote-cursor binding, tombstone retention policy, or document-history UI. Browser origin checks and user-controlled display names are not authentication. Live reports protocol synchronization and does not prove every local edit reached disk.

Persistence uses synchronous whole-record writes and filesystem rename replacement. Tests cover ordinary local failures and restart behavior, not power-loss durability or every network filesystem. The sender may retain unaccepted local edits after a write failure and retry through reconnection. Tombstones prevent ID reuse but retain lifecycle metadata. Docker scaffolding was not executed because the daemon was unavailable. Keep these boundaries explicit when presenting the project or implementing the next CRUD web-service exercises.

## Documentation refresh (2026-10-06)

Checked from a fresh clone on Node 22.16.0 with **no dependencies installed** (installs were out of scope for this pass):

- Counted tests in source: 17 `test(` cases in `server/test/documents.test.js`, 8 in `tests/collaboration.spec.ts` — the counts above still hold. The server and browser suites were **not** re-run.
- `node --test astraupskill/extended-course/labs/acceptance-model.test.cjs` → `# pass 5`, `# fail 0`.
- Exercises 2 and 3 in [05-PRACTICE](05-PRACTICE.md) were run verbatim and produce the outputs given in their Checks.
- Exercises 4 and 6 add server tests; they were written against the current source but not executed, because they need `npm ci --prefix server`.
- Every `file:line` citation in this course was checked to exist with a script; key ones were read against the source.

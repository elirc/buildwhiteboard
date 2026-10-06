# 12. Tests as bounded evidence

A test name is a claim. Read each test for what is real, what is substituted, and what is asserted.

## Ledger of representative tests (`server/test/documents.test.js`)

| Test | Real | Substituted | Key assertions | Limit |
| --- | --- | --- | --- | --- |
| `simultaneous Yjs inserts converge…` (`:98-102`) | HTTP, `ws`, two `WebsocketProvider`s, store, files | none | both texts equal **and** sorted chars are `['A','B']` | two clients, one char each |
| `failed persistence prevents update broadcast…` (`:119-125`) | everything except `persist` | `app.store.persist` throws | 1011; peer text `''`; server text `''`; file bytes unchanged | injected failure, not a real disk error |
| `real rename failure leaves disk record intact…` (`:133-139`) | real `renameSync` failure (a directory sits at the target path) | none | 500; original bytes intact; no `.tmp` left; version still 1 | one OS failure mode |
| `production entrypoint loads accepted state…` (`:144-156`) | separate `node index.js` process with `PORT=0` | none | title and `characters: 10` read back over HTTP | graceful shutdown, not a crash |

## Fixture discipline

`fixture` (`:20-45`) creates a fresh `mkdtemp` directory, closes every client and server in `finally`, and before `rmSync` asserts the directory is a `whiteboard-test-*` folder under the OS temp root. `until` (`:16-19`) polls every 15 ms with a 5 s deadline, so assertions about "eventually" have a bound.

Browser tests (`tests/collaboration.spec.ts`) use unique room ids (`Date.now()`), run with `workers: 1`, and get their own ports and data directory from `playwright.config.ts` (`reuseExistingServer: false`).

## What a green run does not show

Agreement-only assertions can pass when content is lost on both sides; that is why the convergence test also checks the sorted characters. No test covers multiple processes, power loss, load, or authentication.

## Exercises

**BW-12A — find the independent assertion.** *Goal:* explain why `assert.deepEqual([...a.text.toString()].sort(), ['A','B'])` (`:101`) is needed in addition to `a.text.toString() === b.text.toString()`.
*Check:* you describe a broken server that drops one insert for both clients (both texts `'A'`): the equality holds, but the `a.text.length === 2` condition inside `until` never becomes true (the test fails at the 5 s deadline), and the sorted-characters assertion would fail too.

**BW-12B — mutation sweep (needs install).** *Goal:* see which test catches which bug. In a scratch copy, make each change below alone and run `npm.cmd run test:server`.
*Check:* (1) delete the broadcast loop `for (const peer of room.sockets) send(peer, message);` (`server/index.js:219`) → `two real WebSocket clients sync bidirectionally…` fails after `until`'s 5 s deadline; (2) change `json(response, result.created ? 201 : 200, …)` to always 201 → `create returns a readable Location…` fails on the repeated-create status; (3) remove `checkVersion(entry.record, version)` from `rename` → `competing metadata updates have one winner…` fails.

Avoid mutations that make a test wait on an event that never comes without an `until` deadline (for example removing the 4004 close): `node --test` has no default per-test timeout, so the run hangs instead of failing.

# 12. Tests as bounded evidence

A test name is a claim that must be supported by its fixture, boundary, and assertions. BuildWhiteboard offers useful examples across store, HTTP, real WebSocket providers, browser interaction, and separate-process startup. This chapter teaches how to read those tests as evidence without rerunning every suite or assuming one layer proves all others.

Open [server/test/documents.test.js](../../server/test/documents.test.js), [tests/collaboration.spec.ts](../../tests/collaboration.spec.ts), [playwright.config.ts](../../playwright.config.ts), and [package.json](../../package.json). Write an evidence ledger with scenario, real components, substitutes, observations, cleanup, and limitation.

## The server fixture owns a temporary directory

The fixture creates a fresh directory under the operating-system temporary root with a whiteboard-test prefix. It starts createCollaborationServer using that directory and port zero, allowing the operating system to choose an ephemeral port. It tracks created apps and clients so finally can close them before deletion.

Before recursive cleanup, it resolves the temporary root and directory, computes the relative path, and asserts it is a nonempty contained path with the expected prefix. This is an ordinary ownership guard for its fresh fixture, not a hostile-filesystem security sandbox. The useful teaching point is that destructive cleanup targets a known owned directory, rather than a configurable application data path.

The fixture uses real HTTP requests and real WebsocketProvider instances with a WebSocket polyfill. Broadcast-channel behavior is disabled, so the peer synchronization observations follow the server path. A test that accidentally allowed a browser-local channel could show clients converging while bypassing the server behavior it intended to verify.

## Convergence assertions need content evidence

The simultaneous-insert test creates two clients, inserts A and B, waits until lengths and content agree, then checks that the sorted characters are A and B. This verifies agreement and preservation of both supplied edits under that schedule. Checking only equality would also pass if both clients lost the same edit or both became empty.

The test does not claim one universal order for concurrent inserts. It checks a property appropriate to the scenario. A future test requiring a particular order should identify the protocol rule and stable identities that determine it rather than assuming whichever result appeared once is canonical.

Room isolation is another independent assertion. Two clients in notes exchange edits while a client in separate remains empty. A convergence test confined to one room cannot establish isolation, because a broken server broadcasting to every room might still make the intended peers agree.

## Failure injection and real adapter failure complement each other

The failed-persistence test replaces app.store.persist with a function that throws. It observes close code 1011, unchanged peer text, unchanged live server text, and unchanged saved bytes. That isolates the acceptance-order contract around persistence. It does not exercise a particular filesystem errno or platform rename behavior.

The real rename-failure test manipulates the owned fixture directory so the destination cannot be replaced as expected, preserves a backup, and checks that saved bytes and live metadata remain intact while temporary files are cleaned. That reaches the actual filesystem adapter. It still does not simulate power loss or every disk failure.

A robust evidence report keeps both entries. Replacing one with a broader phrase such as storage tested loses the information needed to understand which boundary failed during a regression. A source change to persist may require the adapter test, while a source change to applyUpdate ordering may first be caught by the injected seam.

## Browser tests verify wiring and interaction

The browser suite exercises rendered editing, presence, formatting, literal replacement, deletion confirmation, room switching, metadata conflict review, and import. These tests can establish that user actions reach the intended component path and that visible feedback matches controlled outcomes. They do not automatically establish accessibility for every assistive technology or correctness under every network condition.

Playwright configuration starts separate API and client processes on loopback addresses. reuseExistingServer is false, so it refuses to silently attach to an unrelated server. It uses one worker and disables full parallelism. Those choices help isolate a small integration environment, but they do not turn the suite into a load test.

The default data directory is .test-data unless an environment override is supplied. That is a configured test location, not a freshly generated directory for every test by this configuration alone. Before executing a suite, inspect its fixture cleanup and intended data ownership. Never assume a directory named test can be deleted indiscriminately without checking its resolved target and contents.

## A command's exit status is not the whole receipt

The root verify script chains server tests, lint, build, and browser tests. A failure in an early stage can prevent later stages from running. A report should name the stage reached, test counts where available, exit status, and output artifact. A successful documentation link scan should be recorded separately from runtime behavior.

This course's own acceptance-model checks are narrower still: they run Node's built-in test runner against a pure educational model with no application imports or I/O. Their five passes establish model transitions only. They should never be added to an application test count without a clear category label.

## Independent practice

**BW-12A, eight points:** Select three existing tests at different boundaries and fill the evidence ledger. Include real collaborators, substitutes, assertions, and cleanup scope.

**BW-12B, six points:** Propose a mutation that passes agreement-only convergence checks but fails content-preservation or room-isolation assertions. Explain why your added assertion is independent.

**BW-12C, six points:** Write a run-report template for the verify chain and a separate entry for the educational model. Distinguish not run, failed before execution, skipped, and passed cases without inventing counts.

Review in [the separate guide](review-05-envelopes-budgets-and-tests.md), then return to [the route](README.md) for later independent feature work.

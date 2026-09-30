# Review 05. Envelopes, budgets, and test claims

## BW-10A: upgrade rejection is not a close frame

Unknown or deleted room fails before upgrade through store.require. A connected text frame closes 1003. Sync-step-one responds from accepted state without applying a write. Changed updates reach persistence and broadcast; unchanged updates return false and skip that branch. Unknown subtype rejects through the caught policy path. Award four points for phase distinctions and four for outcomes.

Use spaces when writing close-code labels in your own report, and name the component that emits them. An HTTP status observed during handshake and a WebSocket close code observed afterward are different protocol artifacts.

## BW-10B: the flag identifies attempted update scope

Malformed parsing before acceptingUpdate follows the 1008 branch. Oversized state is a DocumentError and also follows 1008. Unexpected persistence failure during the flagged update path follows 1011 and logging. A failure after possible acceptance can still close without proving the file was unchanged. Award three points for classification and three for uncertainty.

The client needs acceptance evidence beyond closure if it must distinguish committed-but-unconfirmed from rejected. A generic reconnect message cannot supply that evidence by itself.

## BW-10C: trailing-data policy is branch-specific

Sync and awareness-update branches explicitly reject leftover data. The visible awareness-query branch lacks the same check. A characterization fixture should isolate that difference before a proposed uniform-envelope policy is implemented. Award three points for current behavior and three for a bounded proposal, without claiming an unobserved exploit.

## BW-11A: limits have units

HTTP body is received bytes; WebSocket maxPayload is frame/message payload handling; store budget is encoded resulting state; import budget is source file bytes; title validation uses trimmed JavaScript string length. None alone bounds total documents, update rate, peer count, or all CPU work. Award five points for units and three for non-guarantees.

A chart comparing these values should label units and representations. A smaller raw file does not necessarily imply proportionally smaller collaborative state after a long edit history.

## BW-11B: one character can cause whole-state work

The current method clones accepted state into a candidate, applies the update, encodes and compares state, serializes and replaces the file, applies to live state, then broadcasts. A proposed log or async repository must preserve rejection-before-live acceptance, recovery, metadata interaction, and ordering across operations. Award three points for the cost path and three for invariants.

Do not count an optimization as successful if it omits persistence or loses a peer update. Timing and correctness observations belong in the same experiment ledger.

## BW-11C: separate workloads

Use distinct cases for encoded-state size, peers per room, and awareness churn. Hold unrelated variables stable and keep synthetic fixtures bounded. Assert convergence, content preservation, and room isolation alongside timing. A local run does not establish production capacity on other hardware or under hostile traffic. Award three points for design and three for honest limits.

## BW-12A: evidence names its substitutes

A store-only case observes method results and files. An injected persist failure uses a substitute at the storage seam while retaining real update orchestration. A real-provider case includes encoding, sockets, and server handling. A browser case adds component wiring and visible interaction. Award four points for three coherent rows and four for assertions/cleanup scope.

The fresh server fixture directory and the Playwright configured data directory have different ownership mechanisms. Read them rather than treating every test path as disposable by name alone.

## BW-12B: agreement can hide shared loss

A mutation that broadcasts an empty or partial shared result can make peers agree while losing an edit. Checking both supplied tokens catches that. A mutation broadcasting every accepted update to all rooms can preserve intended-room convergence while leaking content; a separate-room unchanged assertion catches it. Award three points per counterexample and independent assertion.

These are test-design proposals, not changes made to the application. Use owned copies for future mutation experiments and retain the original source.

## BW-12C: report stages honestly

Record intended command, working directory, dependency state, stage reached, discovered/passed/failed/skipped counts, exit status, and artifact. If server tests stop the chained script, later lint/build/browser stages are not run, not passed. The educational model has its own five-test receipt and proves no application I/O. Award three points for stage distinctions and three for separate scope.

These nine exercises add one hundred eighty possible points. Return to [the course route](README.md) with a protocol ledger, a budget table, and an evidence report another engineer can audit.

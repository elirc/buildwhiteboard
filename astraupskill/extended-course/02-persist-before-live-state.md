# 02. Persist before live state and broadcast

`DocumentStore.applyUpdate` (`server/store.js:90-107`) is the single place content is accepted. The core course shows the code; this chapter is about the outcomes.

## The five outcomes

| Incoming update | Ends at | Persisted | Live doc changed | Broadcast | Sender's socket |
| --- | --- | --- | --- | --- | --- |
| Not a valid Yjs update | `:95` → 400 | no | no | no | closed 1008 |
| Valid, resulting state > `maxStateBytes` | `:97` → 413 | no | no | no | closed 1008 (it is a `DocumentError`) |
| Valid, changes nothing | `:99` → `false` | no | no | no (`server/index.js:217`) | stays open |
| Valid, `persist` throws | `:102` | no | no | no | closed 1011, error logged (`server/index.js:282-287`) |
| Valid and saved | `:102-105` → `true` | yes | yes | yes, to every socket in the room including the sender (`server/index.js:218-219`) | stays open |

The sender's browser applied the edit before sending it, so in the 400/413/1011 rows the sender still *shows* text that the server and peers do not have.

## What atomic rename does and does not give

`persist` (`server/store.js:108-115`) writes `.<id>-<uuid>.tmp` with `flag: 'wx'` and `renameSync`s it over `<id>.json`, deleting the temp file in `finally`. Readers never see a half-written record, and startup ignores `.tmp` files because it only reads names ending in `.json` (`server/store.js:31`). There is no `fsync` of the file or directory, and nothing coordinates two processes writing the same directory.

## Why "just make it async" breaks the contract

Today the whole acceptance runs synchronously inside one message handler, so two updates for the same document cannot interleave. If `persist` became `await fs.promises.writeFile(...)`, two updates could both clone the same live state, and the slower write could land last with a snapshot that lacks the faster one's edit. Any async rewrite needs a per-document queue (or a repository that serialises writes).

## Exercises

**BW-02A — outcome ledger.** *Goal:* internalise the table above without looking. Cover it, then fill it in from the source.
*Check:* only the "valid and saved" row has yes in the broadcast column; the 413 row closes 1008, not 1011. Both facts are at `server/index.js:217` and `:282`.

**BW-02B — the existing failure test (needs install).** *Goal:* read a good failure test. In `server/test/documents.test.js:119-125`, list the four observations it makes after the injected failure.
*Check:* the four are: close code 1011, peer `b` text still `''`, server live text still `''`, and the file bytes equal to `before`. Run `npm.cmd run test:server` and see the test pass; then move `this.persist(record)` below `Y.applyUpdate(entry.doc, update)` in a scratch copy and confirm it fails on the live-text assertion.

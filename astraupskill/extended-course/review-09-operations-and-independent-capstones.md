# Review 09 — chapters 25-30

## BW-25A rubric

| Workload | Current limit | Unbounded |
| --- | --- | --- |
| large doc, two editors | 8 MiB state | CPU per edit (whole-state re-encode) |
| small doc, fifty editors | none per room | broadcast fan-out |
| one fast typist | 1 MiB per message | messages per second |
| one slow reader | none | `bufferedAmount` |
| presence churn | 10 entries per message | awareness messages per second |

## BW-25B rubric

Close a socket whose `bufferedAmount` exceeds a stated threshold with a distinct code; the client reconnects and sync step 1/2 restores missed content; presence updates may be dropped or coalesced, content updates must not be.

## BW-26A rubric

Evidence: the record's `updatedAt` and hash compared with the time of the 1011, and (once added) a phase field in the log. Support reply: "Your edit may or may not have been saved; please reopen the document to see the current state" — never "your edit was lost" without evidence.

## BW-26B rubric

Each metric has numerator, denominator, and an emission line, for example: acceptance rate = `applyUpdate` returned `true` / update messages received (`server/index.js:215-217`); write latency measured around `persist` (`server/store.js:102`); reconnect rate = connections for a doc id within N seconds of a close / closes.

## BW-27A

API base `https://docs.example.com/api/documents`; socket `wss://docs.example.com/notes`. Different hosts for API and socket would need a second environment variable.

## BW-27B rubric

All six checklist items from the chapter, each tied to a source line or config file.

## BW-28A / BW-28B rubric

Outcome map with no "unknown → failed" rows; deterministic test ordering; existing guarantees listed and re-tested; `npm.cmd run verify` green.

## BW-29A / BW-29B rubric

Contract states the durable unit and the acknowledgment point; failure matrix has an "accepted, not acknowledged" row and a "stop, do not guess" row; all 17 existing tests still pass; each new test fails on revert.

## BW-30A rubric

Ten rows; current-behaviour rows have live `file:line` anchors; proposals labelled and in future tense.

## BW-30B

Change 1 breaks persist-before-broadcast; `failed persistence prevents update broadcast…` fails because peer `b` receives the text. Change 2 breaks chapter 17's guarantee; no current test catches it — add one. Change 3 closes chapter 20's ordering gap.

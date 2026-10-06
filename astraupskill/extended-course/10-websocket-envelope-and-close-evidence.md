# 10. WebSocket envelopes and close codes

## Upgrade vs message

The upgrade (`server/index.js:173-187`) checks origin, takes the **whole** path after `/` as the id, validates it, and calls `store.require`. Failures are a raw HTTP response (`HTTP/1.1 <status> Rejected`) — no WebSocket ever exists. After the upgrade, every message is checked again (`store.require(id)` at `:200`), so a document deleted mid-session rejects the next message.

## Message parser (`server/index.js:193-288`)

| Input | Path | Result |
| --- | --- | --- |
| text frame | `:194-196` | close **1003** "Binary messages required" |
| type 0, subtype step 1 | `:208-214` | reply with step 2 from the stored doc; no write |
| type 0, subtype step 2 or update | `:215-220` | `acceptingUpdate = true`; `applyUpdate`; broadcast if it returned `true` |
| type 0, other subtype | `:221` | 1008 |
| type 0 with trailing bytes | `:206-207` | 1008 |
| type 1 (awareness), > 10 entries or trailing bytes | `:226-227`, `:256-257` | 1008 |
| type 1, bad profile or foreign owner | `:233-253` | 1008 |
| type 3 (awareness query) | `:268-279` | reply with all states; **no trailing-bytes check** |
| any other type | `:280` | 1008 |

## Close-code rule (`:281-287`)

`storageFailure = acceptingUpdate && !(error instanceof DocumentError)`. True → log and close **1011** "Document persistence failed". Otherwise **1008** "Invalid or unavailable document" — including the 400 and 413 thrown inside `applyUpdate`, because those are `DocumentError`s. The specific error message is not sent.

1011 means "something unexpected was thrown while accepting an update". It does not prove the file is unchanged: an exception thrown after `persist` succeeded (for example in `Y.applyUpdate(entry.doc, update)`) would also produce 1011.

## Exercises

**BW-10A — classify six inputs.** *Goal:* predict the outcome for: upgrade to a deleted id, a text frame, a step 1, a changing update, a non-changing update, and type 0 subtype 9.
*Check:* 404 on upgrade (no socket); 1003; step 2 reply, socket open; broadcast to all; nothing sent, socket open; 1008. Each matches a row above.

**BW-10B — consistency finding.** *Goal:* write a short review comment about the type-3 branch.
*Check:* your comment cites `server/index.js:268-279`, notes that sync (`:206`) and awareness (`:226`, `:256`) reject trailing bytes but type 3 does not, proposes adding `if (decoding.hasContent(decoder)) throw new DocumentError(400, …)`, and proposes the test (a type-3 envelope with one extra byte → expect close 1008). It does not claim an exploit.

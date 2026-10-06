# Review 01 — chapters 01-03

## BW-01A

| Step | Title | Version | Text | Presence | File rewritten |
| --- | --- | --- | --- | --- | --- |
| start | Planning | 1 | `''` | A, B | — |
| A types "x" | Planning | 1 | `x` | A, B | yes (`applyUpdate` → `persist`) |
| B renames to "Roadmap" (v1) | Roadmap | 2 | `x` | A, B | yes (`rename` → `persist`) |
| A disconnects | Roadmap | 2 | `x` | B | no |

Neither `version` (metadata only) nor an awareness client id (per connection, not persisted) can serve as an edit receipt.

## BW-01B

| Event | Response | Title | File | `rooms` entry |
| --- | --- | --- | --- | --- |
| first create | 201 + `Location` | requested or id | written | none until a socket joins |
| repeated create | 200 | stored title | not written | unchanged |
| last socket leaves | — | unchanged | not written | removed, awareness destroyed |
| delete | 204; sockets closed 4004 | unchanged in file | rewritten with `deleted: true`, empty state | removed when the closed sockets' handlers run |

## BW-02A

See the table at the top of chapter 02. Common mistakes: putting 413 under 1011 (it is a `DocumentError`, so 1008); saying an unchanged update is broadcast (it is not; `server/index.js:217`).

## BW-02B

The four observations are what make the test meaningful: checking only that the socket closed would pass even if the server had applied the edit to its live doc and broadcast it.

## BW-03A

| Request | Status | Title | Version | File |
| --- | --- | --- | --- | --- |
| `version: "1"` | 400 | unchanged | unchanged | unchanged |
| `version: 0` | 400 | unchanged | unchanged | unchanged |
| stale version | 409 | unchanged | unchanged | unchanged |
| current version, same title | 200 | same | +1 | rewritten |

The last row matters for retry design: re-sending a successful rename with its old version gets 409 even though the title already matches.

## BW-03B

The test proves the server side of the "offline client" story: the tombstone blocks the reconnect at the upgrade. The client side (`client/src/App.tsx:140-149`) recognises only 4004 and then disables editing and refreshes the list.

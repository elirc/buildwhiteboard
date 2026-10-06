# 04. Room lifetimes and presence echoes

Two different "is this still the right owner?" checks: one in the client (which session may update the screen) and one in the server (which socket may change a presence entry).

## Client: the room effect owns its session

The effect at `client/src/App.tsx:98-183` runs whenever `room` or `generation` changes:

1. creates an `AbortController`, an `active` flag, and a local `session` variable;
2. `POST /api/documents { id: room }`; after the await, returns early if `!active` (`:110`);
3. builds `Y.Doc` + `WebsocketProvider(..., { connect: false, disableBc: true })`, attaches listeners, sets presence, then `provider.connect()` (`:120-163`);
4. cleanup (`:176-182`) sets `active = false`, aborts the fetch, clears `sessionRef` **only if it still points at this session**, and destroys provider and doc.

`join` bumps `generation` as well as `room` (`:196-198`), so re-joining the same id is a fresh session.

Why both abort *and* `active`: the abort can lose the race (the response may already be resolved), and the provider/observer callbacks are not fetches at all. The `active` flag guards everything this session installs. The `sessionRef.current === session` check makes a cleanup clear only its own session. With React's ordering (old cleanup before the new effect, new session installed only after its `await`) an unconditional clear would happen to work today; the comparison keeps it correct if teardown is ever deferred.

## Server: presence ownership with echo tolerance

For each awareness entry (`server/index.js:228-254`):

| Known clock | Incoming | Known state | Result |
| --- | --- | --- | --- |
| none | any | — | ownership check |
| larger | smaller clock | any | skipped |
| equal | non-null | any | skipped (echo) |
| equal | null | null | skipped |
| equal | null | non-null | **ownership check** (a removal) |
| smaller | larger clock | any | ownership check |

After the loop, accepted entries update `controlledIds`/`room.owners` (`:258-266`) and the update is applied. On close, the socket's owned entries are removed and an empty room is destroyed (`:290-299`).

Ownership means "this socket introduced this client id". Names are free text (≤ 50 chars) and colours any `#rrggbb` — not identity.

## Exercises

**BW-04A — the late response.** *Goal:* explain why a slow `POST` for room `cedar` cannot install itself after the user switched to `pine`.
*Check:* your trace names `client/src/App.tsx:110` (`if (!active) return;`) as the line that stops cedar, and explains that cedar's cleanup ran when `room` changed. It also explains why `:179` compares before clearing: `sessionRef` is shared by every session, so a cleanup must only clear the value it set.

**BW-04B — echo vs takeover.** *Goal:* fill in the table above without looking, then explain why moving the ownership check above the clock check breaks ordinary clients.
*Check:* your table matches; your explanation says standard providers relay others' presence with the same clock, so an early ownership check would close innocent sockets with 1008. The real test that would catch that regression is `presence is removed after a client disconnects` (`server/test/documents.test.js:108-112`), which needs Bob's presence to reach Alice.

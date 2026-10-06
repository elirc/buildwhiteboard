# Collaborative documents: CRUD metadata meets real-time editing

This course reads the actual code in this repo: a Node HTTP + WebSocket server (`server/index.js`, 354 lines), a file-backed document store (`server/store.js`, 117 lines), and one React component (`client/src/App.tsx`, 488 lines). Each document has two kinds of state with two different consistency rules:

- **metadata** (title, version, deleted flag) changes through HTTP commands guarded by an expected version → a stale write gets 409;
- **content** (Markdown text) changes through Yjs updates over a WebSocket → concurrent edits merge.

Presence (who is here) is a third, temporary kind that is never stored.

## How the repo got here

According to the delivery record (the repo history starts after the repair), the original server used CommonJS `require` inside a `"type": "module"` package and imported a `y-websocket` server helper that the installed package no longer exports, so `node server/index.js` failed at startup. The client had one fixed room. The current code replaces both: explicit ESM imports of `y-protocols`/`lib0`, room selection, metadata CRUD with versions, persistence before broadcast, and the tests described in [04](04-TESTING-AND-DEBUGGING.md).

## Glossary

| Term | Meaning | Where |
| --- | --- | --- |
| metadata version | integer guarding rename and delete; mismatch → 409 | `checkVersion`, `server/store.js:19-22` |
| tombstone | a stored record with `deleted: true` that reserves the id forever | `delete`, `server/store.js:83-89` |
| candidate document | a scratch `Y.Doc` used to validate an update before it touches live state | `applyUpdate`, `server/store.js:90-107` |
| room | per-document object holding sockets, awareness, and presence owners | `roomFor`, `server/index.js:83-100` |
| envelope | first varuint of a WebSocket message: 0 = sync, 1 = awareness, 3 = awareness query | `server/index.js:203`, `:222`, `:268` |
| sync step 1 / step 2 | "here is my state vector" / "here is what you are missing" | `server/index.js:208-221` |
| awareness | per-connection presence (name, colour), removed on disconnect | `server/index.js:222-267`, `:290-299` |
| `DocumentError` | error carrying an HTTP status; anything else is treated as unexpected | `server/store.js:6-8` |
| shared text | the one Y.Text both sides bind to: `getText('markdown-content')` | `server/store.js:52`, `client/src/App.tsx:121` |

## Start locally

Node 22.16.0 and npm 10.9.2 were used for the recorded verification. No `.env` file is needed: the server defaults to `127.0.0.1:1234` and the client to `ws://127.0.0.1:1234`. The `.env.example` files are references only; Node does not load them.

```powershell
npm.cmd run install:all        # npm ci in client, server and the root
npm.cmd run dev:server
```

In a second terminal run `npm.cmd run dev:client` and open `http://127.0.0.1:5173`. Documents are stored in `server/data/` unless `DATA_DIR` is set. Use a separate `DATA_DIR` for experiments. The Docker files are unverified scaffolding.

Open two tabs, join the same room id (for example `learning-notes`), wait for **Live**, and type in either tab.

## Route

| Chapter | You will |
| --- | --- |
| [01-CODEBASE-MAP](01-CODEBASE-MAP.md) | follow one HTTP command and one content edit through the code |
| [02-CONCEPTS](02-CONCEPTS.md) | separate versioned metadata, CRDT content, presence, and "Live" |
| [03-WORKED-CHANGE](03-WORKED-CHANGE.md) | read the persist-before-publish and presence-echo fixes |
| [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) | learn what the 17 server tests and 8 browser tests prove |
| [05-PRACTICE](05-PRACTICE.md) | exercises, easy → hard, each with a Check |
| [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) | solutions and a review rubric |
| [07-TRACE-LAB](07-TRACE-LAB.md) | drive the running app and the HTTP API by hand |
| [VERIFICATION](VERIFICATION.md) | what was executed, when, and what was not |
| [extended-course/](extended-course/README.md) | 30 short chapters that go deeper on each boundary |

## Limits (stated once)

This is a single-process local lab: no authentication or document membership, origin checks only, synchronous whole-file writes with no fsync, no multi-process coordination, no per-edit save receipt, no full IME/remote-cursor handling, no tombstone cleanup.

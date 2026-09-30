# Collaborative documents: CRUD metadata meets real-time editing

This course uses the actual React, TypeScript, Node, WebSocket, and Yjs implementation in this folder. You will manage document identity and titles through HTTP while editing document content through a collaborative protocol. These are two different consistency problems, and the project makes that distinction visible instead of calling every update a generic save.

The starting source did not match its README and tests. The server used CommonJS `require` inside an ES-module package and imported a server helper path that the installed client library no longer exposed. The React app had a single fixed room, while the tests expected room selection, presence, tools, and document management. The delivered work implements those paths and adds explicit metadata CRUD, persistence, validation, and failure tests.

## Prerequisites and glossary

**Prerequisites:** React hooks with TypeScript; HTTP verbs and what a 409 means; Node ESM and how a WebSocket differs from a request. The `grokbuildmultitenantproject` course here is a natural predecessor for version conflicts.

| term | meaning | where in this project |
| --- | --- | --- |
| metadata version | the integer guarding title and delete; a mismatch is a 409 | `checkVersion` in `server/store.js` |
| conditional rename | a title change applied only when the caller's version matches | `rename(id, title, version)` in `server/store.js` |
| tombstone | the deleted-but-reserved record stopping an old client from recreating an ID | the `deleted: true` record from `delete(id, version)` in `server/store.js` |
| room | the per-document object holding sockets, the Yjs doc and awareness | `roomFor(id)` in `server/index.js` |
| Yjs update | a binary patch of content, merged rather than replaced | `applyUpdate(id, update)` in `server/store.js` |
| sync step 1 / state vector | the joining client's summary of what it already has | `sync.writeSyncStep1` in `server/index.js` |
| sync step 2 | the server's reply carrying what that client is missing | `sync.writeSyncStep2` in `server/index.js` |
| durable acceptance | content is persisted before broadcast, so Live is not a receipt | the `if (store.applyUpdate(id, payload))` guard in `server/index.js` |
| awareness / presence | temporary per-client state, never persisted, gone on disconnect | `awarenessProtocol.Awareness` and `removeAwarenessStates` in `server/index.js` |
| envelope | the framing tagging a message as sync (type 0) or presence (type 1) | `envelope(type, write)` in `server/index.js` |
| DocumentError | an error carrying a status, so validation closes 1008 and storage 1011 | `DocumentError` in `server/store.js` |
| shared text | the one named Yjs type the editor binds to | `doc.getText('markdown-content')` in `server/store.js` |

## Start locally

**Before anything else:** copy `.env.example` where the README says and set the two URLs; every "cannot connect" report in this course comes from skipping it. The `docker-compose.yml` and `Dockerfile.*` at the root are unverified scaffolding (Docker was not run in the recorded verification); start with Node locally, not with Docker.

Use a Node version compatible with the checked-in lockfiles. Delivery verification used Node 22.16.0 and npm 10.9.2. From the project root:

```powershell
npm.cmd run install:all        # = npm ci in client, server and the root
npm.cmd run dev:server
```

In a second terminal, run `npm.cmd run dev:client` and open `http://127.0.0.1:5173`. The server defaults to loopback port 1234 and stores document records in `server/data`. To use a separate learning directory, set `DATA_DIR` in the server terminal before starting it. The sample environment file is a reference; Node's entrypoint does not automatically load it.

Create or join a room using a short ID such as `learning-notes`. The UI creates a new document if that ID is unused, or opens the existing document. Open a second tab and join the same room. Type in either editor and observe the other tab. Rename the title, cancel a deletion, then use a disposable room to try confirmed deletion. A deleted ID stays reserved so an old reconnecting client cannot recreate it with stale content.

Run `npm.cmd run test:server` for backend cases. Run `npx.cmd playwright install chromium` once for the matching browser, then `npm.cmd run verify` for backend tests, lint, TypeScript/build, and browser tests. Browser tests use separate ports and a test data directory; see the [verification guide](VERIFICATION.md) for evidence and boundaries.

## Learning sequence

Read the [code map](01-CODEBASE-MAP.md), [concepts](02-CONCEPTS.md), and [worked changes](03-WORKED-CHANGE.md). Follow [testing and debugging](04-TESTING-AND-DEBUGGING.md) and the [trace lab](07-TRACE-LAB.md). Attempt the [practice ladder](05-PRACTICE.md), then use [solution guidance](06-SOLUTIONS-AND-REVIEW.md) to review your reasoning.

Your review should explain why metadata versions differ from Yjs updates, why persistence happens before broadcasting accepted content, why presence is temporary, and why a Live connection is not a receipt proving every local keystroke reached disk. This remains a local shared lab with no authenticated ownership or multi-process storage coordination. The next exercises turn those explicit boundaries into a mid-level CRUD web-service design.


## Extended collaboration course

Continue with the [extended BuildWhiteboard course](extended-course/README.md): source-grounded traces, independent exercises, recovery incidents, and separate review guides.

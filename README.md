# Collaborative Markdown Editor

A local React/TypeScript and Node/Yjs learning app with real-time Markdown editing, document metadata CRUD, file persistence, presence, import/export, formatting, and sanitized preview. Start the detailed [CRUD upskilling course](astraupskill/README.md) for source explanations, worked changes, tests, and exercises toward a mid-level web service.

## Install, run, verify

Delivery verification used Node 22.16.0 and npm 10.9.2. Use the checked-in lockfiles:

```powershell
npm.cmd ci
npm.cmd ci --prefix client
npm.cmd ci --prefix server
npm.cmd run dev:server
```

In another terminal, run `npm.cmd run dev:client`, then open `http://127.0.0.1:5173`. The server defaults to `127.0.0.1:1234`. It stores records in `server/data` unless `DATA_DIR` is set. For an isolated learning dataset, set that environment variable before starting the server. Relative paths resolve from the server process's working directory; npm's server script runs inside `server`.

```powershell
npm.cmd run test:server
npx.cmd playwright install chromium
npm.cmd run verify
```

Verification combines backend tests, lint, TypeScript/build, and browser scenarios. Browser tests use loopback ports 24123/25173 by default and `.test-data` instead of normal document storage. Override `WHITEBOARD_API_PORT`, `WHITEBOARD_CLIENT_PORT`, or `WHITEBOARD_E2E_DATA_DIR` as needed. They refuse to reuse an unrelated running server.

## Document workflow

Join a room ID containing 1–64 letters, numbers, underscores, or hyphens. Joining creates a new document or opens the existing one. Two clients in the same room exchange Yjs updates. A document title is separate metadata and can be renamed with an expected version. Conflicting metadata edits return 409 and preserve the proposed title for review.

Deletion requires confirmation and the expected metadata version. It persists a tombstone, closes connected room clients, hides the document, and reserves the ID against reuse. Use a new ID for a new document. There is no restore feature.

## HTTP API

| Method and route | Behavior |
|---|---|
| `GET /health` | Process health response |
| `GET /api/documents` | Active document metadata list |
| `POST /api/documents` | `{id,title?}` creates or opens; 201 or 200 |
| `GET /api/documents/:id` | Metadata for one active document |
| `PATCH /api/documents/:id` | `{title,version}` optimistic rename |
| `DELETE /api/documents/:id` | `{version}` persists deletion; 204 |

Create returns a readable Location. Invalid input returns 400, missing/deleted documents 404, metadata conflicts or reuse of deleted IDs 409, oversized JSON 413, unsupported content type 415, and unexpected storage failures 500. WebSocket rooms use `ws://127.0.0.1:1234/:id` and must already exist.

## Configuration and boundaries

`HOST`, `PORT`, `DATA_DIR`, and comma-separated `ALLOWED_ORIGINS` configure the server. `VITE_SYNC_URL` configures the client and its derived HTTP API URL. The root `.env.example` is a reference; the Node entrypoint does not load it automatically. A client environment example is provided in `client/.env.example` for Vite.

The server validates candidate collaborative state and persists it before live mutation and broadcast. Whole-record writes use temporary sibling files and rename replacement. Corrupt startup stops without replacing rejected records. Presence is temporary and display names are user-controlled. Live means protocol synchronization, not a per-edit durable receipt.

This is a shared local lab with no authenticated document ownership. Origin checks are not authentication. Storage is synchronous and single-process; there is no distributed lock, database transaction, power-loss guarantee, full cursor/IME binding, or tombstone cleanup policy. See [verification](astraupskill/VERIFICATION.md) and [practice](astraupskill/05-PRACTICE.md) before extending it.

Docker scaffolding remains available through `docker compose up --build`, with the client exposed on port 8080. **The Docker files are unverified scaffolding**: Docker execution was not verified in this environment, so start locally with Node first. Local Node and Chromium checks provide the recorded runtime evidence.

# Collaborative editor client

The client is the React/TypeScript UI for the project's document service. Read the [root setup](../README.md) and [source-based course](../astraupskill/README.md) first.

`src/App.tsx` owns room selection, metadata commands, the current Yjs/provider session, a controlled textarea, presence, Markdown tools, and sanitized preview. One input path updates Y.Text; its observer updates React for local and remote changes. Cleanup destroys the previous provider/document and aborts an unfinished room request.

From the project root, use `npm.cmd run dev:client`, `npm.cmd run lint`, and `npm.cmd run build`. `VITE_SYNC_URL` defaults to `ws://127.0.0.1:1234`; the HTTP API base is derived by replacing `ws` with `http`. Copy this directory's `.env.example` to `.env.local` only if you need a different local endpoint, then restart Vite. The backend must allow the browser's origin.

Metadata rename/delete use an expected version. Conflicts preserve the proposed title for review. Editing is disabled while a room synchronizes or a metadata command runs. A deleted room disconnects and cannot be recreated with its old ID. The Live status is not a per-edit disk acknowledgment.

Browser verification is defined in `../tests/collaboration.spec.ts` and started from the root. It exercises two-client synchronization, preview sanitization, room switching, metadata conflicts, deletion, import/formatting, and a narrow viewport. The current textarea implementation does not claim complete IME or remote-cursor preservation; those are explicit course exercises.

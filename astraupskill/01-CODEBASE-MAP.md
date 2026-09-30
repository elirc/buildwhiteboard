# Trace HTTP commands and WebSocket content separately

[server/index.js](../server/index.js) exports `createCollaborationServer` for tests and starts the production server only when run as the entrypoint. That separation lets tests use ephemeral ports and temporary directories without importing a module that unexpectedly binds port 1234. The factory owns the HTTP server, WebSocket server, document store, active rooms, and shutdown procedure.

The HTTP adapter handles health, document listing, create-or-open, get-by-ID, rename, and deletion. It bounds JSON request bodies, validates fields, checks configured browser origins, and maps known `DocumentError` outcomes to response status. Unexpected storage errors become a generic 500 response while the server logger receives the diagnostic. Origin checks are a browser access policy, not authentication; non-browser clients can still reach this local service.

[server/store.js](../server/store.js) owns persistent document records and live Yjs documents. Each file contains format version, safe ID, title, metadata version, timestamps, deleted flag, and a base64-encoded Yjs state update. Startup validates records and refuses corrupt data without replacing it. `create`, `rename`, `delete`, and `applyUpdate` persist a candidate before publishing it into live state. Temporary sibling files are renamed over their destinations after serialization succeeds.

`applyUpdate` first clones the current collaborative state into a candidate `Y.Doc`, applies the incoming update there, and checks encoded size. Only after persistence succeeds does it apply the update to the live document. The server then broadcasts the accepted update. The sender already has its local edit; this ordering protects the server and other clients from accepting a write that the server could not save.

The WebSocket adapter reads Yjs sync messages through the installed `y-protocols` and `lib0` APIs. Sync step 1 exchanges state vectors; step 2 and update messages carry missing document changes. Rooms are selected by validated path IDs and must already exist. Awareness messages represent temporary presence. Ownership tracking distinguishes new client state from harmless relayed echoes produced by standard providers.

[client/src/App.tsx](../client/src/App.tsx) manages HTTP metadata, room selection, a Yjs session, provider lifecycle, and React display state. One controlled textarea handler computes a prefix/suffix replacement and performs a Yjs transaction. A Y.Text observer updates React state for both local and remote changes. There is no competing native input listener or timer that suppresses a user's next input event.

Room cleanup aborts an unfinished metadata request and destroys the previous provider/document. The generation value supports rejoining the same room deliberately. Metadata actions use the current expected version; conflicts refresh the version while preserving the proposed title for review. Confirmed deletion disconnects clients and disables editing. [client/src/index.css](../client/src/index.css) supplies the existing responsive workspace styles plus command/status feedback.

[server/test/documents.test.js](../server/test/documents.test.js) exercises real HTTP, real WebSocket providers, Yjs convergence, files, failure injection, and separate-process startup. [tests/collaboration.spec.ts](../tests/collaboration.spec.ts) exercises the actual browser interface. [playwright.config.ts](../playwright.config.ts) starts isolated loopback services and refuses to reuse an unrelated running server.

## Formatting

The client (`client/src/App.tsx`) and `server/index.js` are formatted with Prettier at 100 columns (fix pass); the delivered files had several 500-900 character lines in the JSX. If you reformat again, keep 100 columns so diffs stay reviewable.


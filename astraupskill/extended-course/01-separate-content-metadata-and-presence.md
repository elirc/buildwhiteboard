# 01. Separate content, metadata, and presence

BuildWhiteboard looks like one editing surface, but its state follows three different protocols. Markdown content is collaborative Yjs state. Document title and deletion use HTTP commands with a metadata version. Presence uses awareness messages associated with connected clients. A sound investigation begins by separating these lifetimes before reasoning about a button labeled Live.

Read [server/store.js](../../server/store.js), [server/index.js](../../server/index.js), and [client/src/App.tsx](../../client/src/App.tsx). Keep a worksheet with one row per state category. Record its identity, owner, transport, persistence boundary, and cleanup rule. A screen containing all three categories does not make them one transaction.

## A document id joins the paths

The document id is validated as one to sixty-four characters: the first is a letter or number, and subsequent characters may also include underscore or hyphen. The store uses the validated id to name a JSON record. The HTTP routes identify the same document through their path, and the WebSocket upgrade uses the path after its leading slash as a room id.

The id is a locator, not a secret or a permission. The inspected server checks allowed browser origins but permits requests with no Origin header. It has no authenticated user membership model in these paths. A caller knowing an id is not required to prove document ownership. An authorization course extension must acknowledge that starting point rather than treating an opaque-looking name as protection.

The client remembers a valid room id in localStorage. That remembered value is a convenience for reopening a room, not the document contents themselves. Failure to read browser storage falls back to welcome. Failure to write it does not stop the current session. Distinguish browser preference persistence from server document persistence in your worksheet.

## Metadata has a conditional command model

A record contains id, title, version, createdAt, updatedAt, deleted, and encoded Yjs update. Rename requires the expected metadata version and increments it on acceptance. Delete also checks and increments the metadata version. Content updates change encoded state and updatedAt but do not increment that version in the inspected applyUpdate method.

This means version three is not necessarily the third accepted text edit. Treating it as a universal content revision would give false acknowledgment semantics. The character count is derived from the live Y.Text named markdown-content when metadata is produced. It is another observation, not an independently stored editing sequence.

Create is also special: creating an already-active id returns the existing document with created false. It does not rename that document using the supplied title. The HTTP adapter chooses 201 for a new record and 200 for an existing one. A repeated Join operation can therefore be a create-or-open command without silently resetting the title.

## Content uses update reconciliation

The client owns a Y.Doc and a WebsocketProvider for its current room. Local textarea changes are translated into Y.Text operations inside a transaction. Observing that Y.Text updates React display for local and remote changes. The server does not receive an ordinary whole-string PUT for every keystroke; it receives protocol messages carrying collaborative updates.

The server validates and applies an incoming update to a candidate document before publishing acceptance to live state. The later chapters examine that order. For now, notice that client content can already include an edit while server acceptance is still pending or fails. A visible local character is not evidence that the server stored it. This distinction is common to optimistic interfaces, even when the merge protocol handles concurrent editing well.

The client marks Live after provider synchronization. Its own UI explicitly says Live is not a per-edit disk-save receipt. Preserve that wording in your mental model. A sync event can establish something useful about connection state while remaining insufficient to acknowledge a later local edit's persistence.

## Presence expires with connection lifecycle

The server's room object has sockets, an Awareness instance, and an owners map. Presence includes display name and color. The server validates profile shape and tracks which socket controls a client id for genuinely new state. On close it removes controlled awareness states; when a room has no sockets, it destroys the awareness instance and removes the room entry.

This lifecycle is different from document deletion. An empty room can disappear from the active rooms map while its document remains stored. A disconnected person can disappear while their accepted text remains. Conversely, deleting a document persists a tombstone and closes connected clients. Conflating these events produces poor recovery designs, such as deleting content when the last collaborator leaves.

## Work a three-column timeline

Two people open room cedar. They see title Planning, metadata version one, empty text, and two presence entries. One edits the text; the other renames the title using version one. Then the first disconnects. Predict which categories change at each step. The rename can advance metadata version to two; the content update can change text and updatedAt without advancing that version; disconnect removes presence without deleting the document.

Do not assume exact timestamps or text order from this verbal schedule. Use symbolic times and distinguish causal order from concurrent events. The purpose is to identify authorities, not to infer a total chronology from a user interface.

**BW-01A, eight points:** Produce the state-category worksheet and the three-column timeline. Explain why document version and presence client id cannot serve as a universal durable edit receipt.

**BW-01B, six points:** Compare first create, repeated create, last-client disconnect, and deletion. Record HTTP or lifecycle outcome, retained title, stored record, and room map behavior.

**BW-01C, six points:** Explain the exact guarantee supported by Live and list the additional evidence a per-edit saved indicator would require. Keep the proposed acknowledgment protocol separate from current behavior.

Attempt the worksheet before reading [review one](review-01-storage-and-metadata.md). Continue with [acceptance ordering](02-persist-before-live-state.md).

# Trace lab: two clients, one document, and explicit conflicts

Start the backend and frontend using the [course setup](README.md). Choose a separate learning data directory for the server. Open two browser tabs and join the same unused room ID, such as `trace-notes-01`. Wait for Live in both tabs before editing. Change the display names to Alice and Bob and confirm that each tab shows both presence entries.

In Alice's editor, enter a heading and a short list. Bob should see both source and preview. Append a sentence in Bob's editor and observe Alice. The transport is WebSocket sync, while the preview is React rendering of local Y.Text state. Use developer tools to distinguish the HTTP document-create request from the binary WebSocket frames. Do not expect every frame to be a complete JSON document.

Rename the document to `Review notes` in Alice's tab. Bob still holds the metadata version from its earlier read. Enter a different title in Bob's tab and save it. The server should return a conflict rather than overwriting Alice's title. The UI preserves Bob's proposed title, reports the conflict, and refreshes the expected version. Review the current document list before deliberately retrying or choosing another title.

The same flow can be observed with PowerShell and a disposable ID:

```powershell
$base = 'http://127.0.0.1:1234'
$doc = Invoke-RestMethod "$base/api/documents" -Method Post -ContentType 'application/json' -Body '{"id":"trace-api-01","title":"First"}'
$renamed = Invoke-RestMethod "$base/api/documents/trace-api-01" -Method Patch -ContentType 'application/json' -Body '{"title":"Updated","version":1}'
$renamed.version     # 2
# Same request again: version 1 is now stale. PowerShell throws; the body says
# "Document metadata changed. Refresh and retry." and the status is 409.
try { Invoke-RestMethod "$base/api/documents/trace-api-01" -Method Patch -ContentType 'application/json' -Body '{"title":"Again","version":1}' } catch { $_.Exception.Response.StatusCode.value__ }
Invoke-RestMethod "$base/api/documents/trace-api-01"   # title Updated, version 2
```

Expected along the way: the first POST returns 201 with `version: 1` (a second POST with the same id returns 200 and keeps the title "First"); the stale PATCH prints `409`. Send the same POST with an extra field (`{"id":"x","oops":1}`) and you get 400 "Unexpected request fields." — the allowed-key check at `server/index.js:46-52`.

Use a fresh ID if it already exists or was deleted. Create-or-open does not rename an existing record, and deleted IDs are reserved. For deletion, use the current returned metadata version and only a disposable document. In the browser, first cancel the confirmation and verify the room remains live. Then confirm deletion: the other tab should show Deleted and disable editing. Rejoining the old ID should fail rather than restoring old content.

Try search/replace with a replacement containing `$&`. The First action should insert those characters literally, not interpret them as a regular-expression replacement token. Import a small Markdown file only after confirmation, then use Bold on selected text and inspect the sanitized preview. Download the result and compare it with the editor's source.

For restart evidence, wait until another client has received an edit, stop your own server, restart it with the same learning directory, and reopen the document. The automated suite also verifies accepted state through a separate Node process. Do not kill unrelated processes or use real document files for corruption experiments.

Finish by writing two sentences: what **Live** proves (the provider is connected and has completed a sync, `client/src/App.tsx:137-139`) and what it does not (that any particular later keystroke was written to disk). Then read the test `failed persistence prevents update broadcast and live server mutation` and say which tab in your experiment would have shown the unsaved text if the write had failed.

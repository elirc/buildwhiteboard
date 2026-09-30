# 17. Delayed imports and session identity

An import looks like a local operation: choose a file, read its text, replace the editor. In a collaborative client it crosses an asynchronous boundary while the room, connection, and document may change. This chapter uses the actual `importFile` function in [App.tsx](../../client/src/App.tsx) to distinguish a resource name from the identity of the resource instance receiving delayed work. Complete the prediction exercises before opening the [separate review](review-07-client-boundaries.md).

## Establish the current contract

The handler first requires a file, a current session, and an editable UI. Editable means status is Live and the client is not busy. It then rejects files whose declared size exceeds 256 times 1024 bytes. The accepted file is read with `file.text()`. Before that await, the function captures `sessionRef.current` in `target`. After the read resolves, it compares the current session reference with that exact object, checks the target provider's synchronized and connected flags, and asks the user to confirm replacement. Only then does it call `replaceText(target, content)`.

These checks perform different jobs. The initial editable check avoids starting an import from an obviously unavailable UI. The later reference check prevents an old asynchronous read from writing into a different session. The provider checks reject a target that lost its usable connection while the file was being read. Confirmation gives the user a final choice about replacing the document. None is a substitute for the others. A confirmation dialog cannot establish that the session still represents the operation originally requested unless the surrounding code establishes that association.

The check uses object identity rather than the room string. That matters when the user joins the same room again. The room effect depends on both room and generation, and joining increments generation. A fresh session for the same room is a different object with a different document/provider lifetime. The old file read should not inherit authority merely because its destination label happens to match. This is an example of a generation boundary expressed through object identity instead of an explicit integer token.

## Trace a same-name replacement

Write a timeline with three columns: selected room name, current session object, pending file read. At time one, the user is in room `notes`, session A. They select a Markdown file; the handler captures A and starts reading. At time two, the user joins `notes` again. The effect cleanup destroys A's provider and document, and a later successful connection installs session B. At time three, the file read for the original selection completes.

A destination check that compared only the room name would appear to pass. The actual check compares B with A and fails. No confirmation is requested through that conditional expression, and the replacement does not run. This prevents a late action from being silently transferred to a new session. It does not mean the original file was invalid. The operation lost its original execution context. A future UI might explain that cancellation, but the current code simply leaves the new session unchanged and clears the file input when execution reaches the final reset.

Now change the timeline: the connection becomes temporarily unavailable without creating a new session object. Reference identity still matches, but `synced` or `wsconnected` can fail the later checks. Again, no replacement is performed. This second example shows why an identity guard alone is insufficient. A resource may still be the same instance while its capability to perform the action has changed.

## The missing content-version decision

The current guard protects session identity, not the exact content seen when import began. Suppose a file read starts in session A, a collaborator edits the shared text, and the read then resolves while A remains synchronized and connected. The guard passes. Confirmation can approve replacing the now-current shared text with the imported file. `replaceText` reads the current Y.Text at the moment it runs and computes a replacement against that state.

This is not automatically a defect. Import may intentionally mean replace the current document, regardless of intervening edits. But the product decision must be explicit. A stricter proposed import flow could capture a content observation, detect changes before confirmation, and tell the user that collaborators have edited since selection. It would still need a policy for edits arriving after that warning. A warning is not a lock, and a local comparison is not a server-enforced conditional write.

For a collaborative editor, an exclusive import policy would require more than a disabled button in one browser. Other clients can still submit updates. Alternatives include an explicit document-level maintenance operation enforced by the server, an import preview that users merge manually, or importing into a new document. Each solves a different problem. Do not introduce a metadata version precondition and assume it protects text: the current store's content updates do not increment metadata version.

## File bytes, text, and eventual acceptance

The file size check measures bytes in the selected file. The string returned by `file.text()` is JavaScript text. The server's encoded Yjs state has its own size limit, and the WebSocket server has a payload limit. These are separate representations with separate costs. Passing the browser's import limit does not prove that the resulting collaborative update fits every server constraint, especially when the existing document already contains substantial CRDT history.

Similarly, selecting a file with an accepted extension is a browser convenience, not a trustworthy content classification. The hidden input's accept attribute lists Markdown and text choices, but the import handler treats the returned text as document content. The Markdown preview and raw export then apply their respective behavior. A proposed validation rule should state whether it checks encoding, textual size, content policy, or resulting server state. Calling all of these checks file validation hides important differences.

The code resets the input value after the asynchronous path so the user can select the same file again. The oversize branch returns earlier, so learners should avoid describing the reset as a universal finally block. If a future design needs guaranteed cleanup across every branch, that is a proposed change with its own test cases. Do not rewrite the application during this reading exercise.

## A deterministic import laboratory

Create a paper or isolated model with a deferred file reader. Its inputs are the captured target, the current target at resolution, connection flags, and confirmation result. Its output is whether replacement is invoked and which target receives it. This model can test the decision boundary without reading real files or opening a WebSocket.

Use six cases: unchanged connected target with approval; unchanged target with rejection; different target with approval available; same room name but different target object; unchanged target disconnected before resolution; and unchanged target with remote text changed. The final case must remain eligible under the current identity policy. A model that rejects it has silently added a content-version rule absent from the source.

Record limitations beside the results. The model does not prove browser file decoding, provider flag timing, destruction behavior, or server acceptance. Its purpose is to make the guard's logical choices explicit. A later integration test can control a delayed file read and session replacement in the browser, but the observation should still be whether the wrong session was mutated, not merely whether an error message appeared.

## Exercises

**BW-17A, eight points:** Draw the same-room rejoin timeline using distinct session objects. Explain which actual checks reject the old import and identify one check that would fail to protect the boundary if used alone. Include what happens when content changes but session identity remains stable.

**BW-17B, six points:** Design the six-case deferred-reader model described above. For each case, name the expected replacement decision and one observation the model cannot justify. Do not claim that a passing model proves server durability.

**BW-17C, six points:** Propose an import preview policy for a team that wants to protect intervening collaborator edits. Specify the observation captured at selection, the warning condition, the action after warning, and the remaining race. Explain why metadata version alone is unsuitable in the current system.

## Transfer task and exit evidence

Apply the identity principle to a delayed image upload, a search result, or a background formatter. Name the owner instance, the asynchronous boundary, the validity condition on completion, and the effect if ownership changed. Avoid a blanket rule that every late result should be discarded: some operations intentionally outlive their initiating view and need a separate durable owner. The Whiteboard import is tied to the current session, so discarding an obsolete result is coherent.

A complete submission contains the six-case table, the same-name timeline, and a proposed policy clearly labeled as future behavior. The most valuable conclusion is not that references are always better than IDs. It is that a stable resource ID and a particular session lifetime answer different questions, and asynchronous code must check the one relevant to its authority to act.

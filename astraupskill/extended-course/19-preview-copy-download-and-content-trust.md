# 19. Preview, copy, download, and content trust

A document travels through several output paths in BuildWhiteboard. The preview renders Markdown, Copy writes the raw string to the clipboard, and Download creates a Markdown file from that string. These paths share content but do not share identical transformations or guarantees. Read the corresponding handlers and ReactMarkdown configuration in [App.tsx](../../client/src/App.tsx), then attempt the exercises before the [separate review](review-07-client-boundaries.md).

## Follow the representation through each path

The preview receives `text` as Markdown and configures remark-gfm, rehype-sanitize, and skipHtml. The source therefore shows an explicit rendering boundary with sanitization-related configuration and raw HTML skipping. It does not show a universal content-safety policy for every destination where a user may later paste or open the document. A safe statement is that these options govern this preview's rendering pipeline. A broader claim needs evidence about the downstream consumer and its configuration.

Copy calls `navigator.clipboard.writeText(text)`. It attempts to place the raw Markdown string on the clipboard. On success it sets a notice; on failure it sets an error suggesting manual selection and copying. It does not copy the preview's rendered HTML, and it does not transform the text through the preview sanitizer. A learner who expects copied content to have raw HTML removed has confused the rendered representation with the underlying document.

Download creates a Blob with a Markdown media type and UTF-8 charset, creates an object URL, assigns it to an anchor, names the file using the current room ID plus `.md`, clicks the anchor, and revokes the object URL. This is a browser download request for the current string. It is not a server snapshot fetch and does not include a persistence receipt. The room name is constrained elsewhere by the client and server identifier policies, but the file's content remains the raw document text.

## A misleading incident statement

Consider a report: "The preview removed an HTML tag, but the downloaded file still contains the tag, so sanitization failed." The evidence does not support that conclusion by itself. The preview and download intentionally consume the same source through different paths. The preview's rendering policy can suppress or sanitize markup while the raw Markdown file preserves it. To investigate, first identify the promised behavior for each output, then compare the observed result to that promise.

A different report might say: "A downstream Markdown application interpreted the exported file differently." That is plausible because Markdown extensions and renderer policies vary. It is a portability issue requiring a destination-specific test, not proof that the local preview and raw export should be byte-identical in appearance. A future export feature could offer a sanitized HTML artifact with its own explicit contract, but that would be an additional representation and should not silently replace raw Markdown export.

The distinction also protects user expectations. A writing tool often needs to preserve literal code samples, including strings that resemble HTML or scripts. Removing those strings from the stored document merely because the preview should not execute them would destroy legitimate content. Rendering safety and content preservation are compatible when the boundary is explicit.

## Export timing and local state

The handlers read the React text value from their render context. They do not ask the server for a new accepted snapshot before exporting. In the current UI, Copy and Download are not disabled by the same editable guard used for editing, importing, and formatting. This allows exporting the currently displayed text even when the client is unavailable or reconnecting. That can be useful for recovery, but the exported text's status should be described honestly.

Suppose a local edit has appeared in the UI, then the connection fails before the user has clear evidence of server acceptance. Download can preserve that local view. It does not establish that collaborators or the server possess the same text. Conversely, if the UI has not yet reflected a remote update, exporting the current string cannot include a change the browser has not observed. A proposed "export accepted server revision" action would need a server-side read contract and an association between the returned representation and its acceptance identity.

There is a useful product distinction between an emergency local export and a certified server snapshot. The first maximizes a user's ability to recover visible work. The second prioritizes a verifiable shared state. Combining them under one unqualified label can mislead users during incidents. A future design can provide both, with descriptions that identify the authority and freshness of each artifact.

## Clipboard permissions and honest feedback

Clipboard writes can fail for browser or environment reasons. The handler catches failure and gives a manual fallback. A unit model can verify that a rejected promise selects the error path, but it cannot prove a browser's permission policy or operating-system clipboard behavior. A browser integration test should observe an allowed clipboard operation in a controlled environment, while a separate rejected-stub case can verify the fallback message.

The success notice is also scoped: it means the clipboard promise fulfilled. It is not evidence that a user pasted the content, that the destination accepted it, or that the document was saved on the server. This may seem obvious, yet incident reports frequently conflate successful local actions with durable system outcomes. The discipline is to tie each message to the exact operation that completed.

A proposed accessibility enhancement might associate export status with a specific control or preserve a concise history of notices. That is outside current behavior. Before designing it, observe how the existing status and alert roles communicate success and failure. Automated DOM assertions can establish the presence of those roles; a claim about actual assistive-technology announcement timing needs a more specific test or manual evidence.

## An output-contract laboratory

Build a table with four rows: source text, preview, clipboard, downloaded Markdown. Use a synthetic document containing a heading, a fenced code block, a table, a literal HTML-looking string, and a link. For each row, state whether it is raw text, rendered output, or a browser-managed artifact. Then state the transformation owner and the claim you can verify from source alone.

Do not execute untrusted content as part of this exercise. The sample can be inert text, and the course requires no live deployment. The important reasoning is about representation boundaries. If a future integration test inspects the preview DOM, use a controlled fixture and assert the specific intended structure or absence. Avoid the vague assertion that the page "looks safe"; it lacks a measurable contract and can miss hidden attributes or external resource behavior.

For download testing, separate filename, content, and server-state claims. A test that intercepts a browser download and reads its bytes can verify the selected artifact. It does not verify that the server persisted those bytes. A test that restarts the server and retrieves the document can verify a different boundary. Combining both in one scenario is possible, but report each observation independently.

## Exercises

**BW-19A, eight points:** Trace an HTML-looking string through preview, Copy, and Download. Explain why preserving it in a raw Markdown file does not by itself contradict the preview configuration. Name one downstream behavior that remains unknown without testing that destination.

**BW-19B, six points:** Design separate contracts for emergency local export and accepted server export. For each, state the authority, freshness limitation, success message, and minimum evidence needed. Explain which contract the current download handler most closely resembles.

**BW-19C, six points:** Draft a bounded output test plan with one preview assertion, one clipboard failure assertion, and one download-content assertion. For each, list a tempting broader claim the assertion does not support. Include an accessibility observation without claiming universal screen-reader coverage.

## Exit evidence

The completed work should make it impossible to confuse stored content with rendered content or local export with server acceptance. A reviewer should be able to point to each UI message and identify the operation that justifies it. That clarity is valuable beyond Markdown: CSV exports, image previews, report downloads, and rich-text editors all require the same separation between source data, transformed views, and the guarantees of the transport used to deliver them.

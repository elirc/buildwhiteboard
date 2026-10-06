# 19. Preview, copy, download, and content trust

Three outputs, all reading the React `text` state in `client/src/App.tsx` — the local view of the Y.Text, which may include edits the server has not accepted.

| Output | Code | Enabled when | Trust boundary |
| --- | --- | --- | --- |
| Preview | `ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} skipHtml` (`:450-452`) | always | raw HTML in the Markdown is skipped; the generated HTML is sanitized |
| Copy | `navigator.clipboard.writeText(text)` (`:257-264`) | always (not gated by `editable`) | raw Markdown; on failure an error tells the user to copy manually |
| Download | `Blob([text])` saved as `${room}.md` (`:265-272`) | always | raw Markdown, written by the browser |

## Facts to keep straight

- A `<script>` or `<img onerror>` typed into the editor does not run in the preview, but it is still in the Markdown you copy or download. Whoever renders that file later needs their own sanitisation.
- Copy and Download work while the status is "Reconnecting" or after a failed write. That makes them a useful emergency export — and also means the file may contain text the server never accepted. The app does not say which.
- The download filename is the room id, which `validId` (`:21`) keeps to safe characters.
- The browser test `supports presence, toolbar formatting, search replace, and sanitized preview` (`tests/collaboration.spec.ts:59`) is the only automated check of the preview.

## Exercises

**BW-19A — follow one payload.** *Goal:* trace `<img src=x onerror=alert(1)>` through preview, Copy, and Download.
*Check:* preview renders no `img` element (raw HTML is skipped, `:450`); Copy and Download contain the exact string. Confirm the preview half in the running app with DevTools → Elements on the preview pane.

**BW-19B — honest export labels (design).** *Goal:* write the button labels and success messages for "local copy (may include unsaved edits)" vs a future "server copy" export.
*Check:* the local export's message never says "saved"; the server export names its source (a `GET` of accepted state, which today's API does not offer — the record's `update` field is never returned, `server/store.js:50-53`). Compare with [review-07](review-07-client-boundaries.md).

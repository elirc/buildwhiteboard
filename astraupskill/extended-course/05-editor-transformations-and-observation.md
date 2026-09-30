# 05. Editor transformations and observation boundaries

The textarea displays a plain string, but the shared document is Y.Text. Bridging those representations requires an explicit transformation. BuildWhiteboard computes a common prefix and suffix so it can replace only the changed middle. This chapter examines that algorithm, literal replacement behavior, and asynchronous file import without pretending the simple editor provides a complete rich-text binding.

Read replaceText, edit, importFile, and the find/replace controls in [App.tsx](../../client/src/App.tsx). The [browser tests](../../tests/collaboration.spec.ts) provide named examples for room switching, literal replacement dollars, and import confirmation. Their presence is evidence of intended scenarios, not a claim that this course reran them.

## Derive the changed interval

Let the previous string be red blue and the next string be red green blue. The common prefix reaches red followed by a space. The common suffix is blue. The middle insertion is green followed by a space, and no previous middle needs deletion. The method applies deletion and insertion inside one Y.Doc transaction with origin editor-input.

Now replace blue with gold. The common prefix reaches red followed by a space, and the common suffix may be empty. The method removes the old middle and inserts the new middle. The suffix loop is bounded so it cannot overlap the prefix in either string. That guard matters when one string is a prefix of the other or when repeated characters create apparently large matches at both ends.

For identical strings, the prefix consumes the whole value, removed is zero, and inserted is empty. The transaction still runs around the conditional operations, but there is no text deletion or insertion in those branches. Do not infer a server write merely from calling replaceText; the later protocol and store also distinguish unchanged state.

## Indices are representation-specific

JavaScript string length and indexing operate in UTF-16 code units. A displayed symbol can occupy more than one code unit, and a user-perceived grapheme can contain several code points. The current prefix/suffix algorithm compares string positions; it does not implement grapheme-aware cursor preservation or input-method composition policy.

That limitation should shape the next exercise. Test emoji, combining marks, selections, and composition events at the browser boundary before claiming a production editor contract. A pure string splice model can show that one string transforms into another, but it cannot prove that a user's selection remains sensible when a remote edit arrives. Cursor behavior involves the textarea, rendering, event order, and collaborative position representation.

A proposed editor binding could use Yjs relative positions or another maintained integration. The proposal must state what it preserves and how it maps local selections after remote changes. Merely storing selectionStart as a number can become stale after another client inserts text before that position.

## Replacement text must remain literal

The First button calls text.replace(search, () => replacement). Supplying a callback means the returned replacement string is used literally rather than interpreting replacement patterns such as dollar-ampersand. The All button uses split(search).join(replacement), which likewise treats the replacement as text. Search itself is a string in these controls, not a regular expression assembled from user input.

Use text foo foo, search foo, and replacement $&x. First should produce $&x foo; All should produce $&x $&x. A refactor to text.replace(search, replacement) would instead interpret dollar-ampersand as the matched substring for the first replacement. Ordinary alphabetic replacement fixtures would miss that change, so the dollar example is a strong regression discriminator.

The buttons are disabled when search is empty. A pure model that accepts an empty search still has JavaScript's own behavior, but that does not demonstrate the UI can invoke it through an enabled button. Keep helper behavior and reachable user interaction separate when choosing tests.

## Import captures the target session

importFile checks file presence, an active session, editability, and a size limit of 256 kibibytes before reading. It captures the current session as target, then awaits file.text. After that asynchronous boundary, it verifies sessionRef still equals target, the provider is synchronized and connected, and the user confirms replacement before applying the text.

The identity recheck prevents a slow file read begun in cedar from replacing pine after a room switch. Checking only the current room string would be weaker when a user rejoins the same id with a new provider and document. The captured object identifies the actual session whose lifetime owned the import.

Confirmation also occurs after the read and readiness checks in this implementation. A test should control the file-read promise so it can switch sessions while the read is pending. A screenshot taken after a normal small import cannot reveal this race. The input is reset afterward so the same file can be chosen again, but the main correctness assertion is which document received the replacement.

## Rendering is a separate trust boundary

The preview uses ReactMarkdown with remarkGfm, rehypeSanitize, and skipHtml. These choices are relevant to rendering untrusted document text. They do not make the raw Markdown harmless in every future export or integration. A consumer that later injects exported HTML through a different path needs its own boundary review.

For the current browser fixture, verify both editor text and rendered preview. A sanitization assertion should inspect meaningful behavior such as no executed handler or no unsafe element in the rendered DOM under a controlled payload. A text equality assertion alone does not prove preview safety, while a safe preview does not prove that collaborative state preserved all intended literal text.

**BW-05A, eight points:** Work prefix, suffix, removed interval, and inserted interval for insertion, deletion, replacement, identical text, and a repeated-character case. State the indexing unit and the behavior your pure model cannot establish.

**BW-05B, six points:** Give expected First and All outcomes for the dollar replacement example. Design a mutation test that fails when callback replacement is changed to string replacement.

**BW-05C, six points:** Design a delayed import schedule with a room switch and a same-id rejoin. Assert target identity, confirmation behavior, and unchanged content in the new session. Label browser observations separately from model predictions.

Use [review two](review-02-lifetimes-editor-and-capstone.md) when finished. The [capstone](06-capstone-acknowledged-recovery.md) combines these boundaries into an explicit recovery proposal.

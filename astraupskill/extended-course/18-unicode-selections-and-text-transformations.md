# 18. Unicode, selections, and text transformations

The editor presents a string, but several different units hide behind the word character. [App.tsx](../../client/src/App.tsx) uses JavaScript string length, textarea selection offsets, and prefix/suffix comparisons before editing Y.Text. This chapter teaches how to describe those operations precisely without inventing guarantees about human-visible characters. Answers are in the [client boundaries review](review-07-client-boundaries.md).

## Name the unit before reasoning

JavaScript string indexing and length operate on UTF-16 code units. A familiar ASCII letter occupies one code unit. Many supplementary Unicode symbols occupy two. A user-perceived symbol can contain multiple Unicode code points, such as a base letter plus a combining mark or an emoji sequence joined into a single displayed shape. These distinctions affect counts, selections, and transformations even when the text looks simple.

The UI displays `{text.length} characters`. Its numeric value is the JavaScript string length, so the label should not be interpreted as a grapheme count. The server's document metadata reports the length of the shared text object. A proposed product requirement for visible-character counts would need an explicit segmentation policy and consistent tests; it should not be inferred from the current label. A count can be useful while its unit remains technical, but the course requires naming that unit in any analytical claim.

The `replaceText` helper finds a common prefix and suffix by comparing indexed units. It bounds the suffix search so it cannot overlap the prefix. It then deletes the middle segment and inserts the new middle inside one Yjs transaction with origin `editor-input`. The algorithm reduces the changed span; it is not a general semantic diff and does not understand words, Markdown syntax, graphemes, or user intent.

## Work an ordinary replacement first

Start with `red blue green` and change it to `red gold green`. The shared prefix is `red ` and the shared suffix is ` green`. The helper deletes the old middle `blue` and inserts `gold`. If the entire string is unchanged, the removed length is zero and inserted substring is empty, so neither edit call is needed. If the next string is a strict prefix of the previous one, the prefix can consume all of the next string and the suffix must remain empty because of the overlap guard.

Now use `aaaa` becoming `aaa`. Multiple alignments could describe the human intention: perhaps the first, second, or last letter was deleted. The helper's longest-prefix choice produces one concrete edit span, but it cannot recover which identical letter the user intended. In a collaborative system, edit representation can influence how concurrent operations combine. The mere fact that the local final string is correct is not a proof that every concurrent merge matches a user's unstated intention.

This is why a test suite needs both local transformation properties and collaborative scenario tests. The local property is straightforward: applying the computed deletion and insertion to the previous string should produce the next string. A collaborative property asks what happens when another client's operation overlaps that span. Those are different contracts and should have different evidence.

## A surrogate-boundary investigation

Choose two supplementary symbols that share a leading surrogate but differ in the trailing surrogate. At the JavaScript string level, the prefix comparison can stop between the two code units of a symbol. The helper is comparing units, so this is consistent with its implementation. It does not demonstrate a grapheme-aware boundary selection.

Do not jump from that observation to an unsupported claim that the application necessarily corrupts every such edit. The actual behavior also depends on Y.Text's handling of string boundaries and updates, and the browser's event values. The correct next step is a targeted characterization experiment in an isolated test environment, preserving the exact strings and resulting shared text. Without that experiment, the supported statement is that the helper itself does not perform Unicode grapheme segmentation.

A proposed grapheme-aware helper must still translate boundaries into the indices expected by its storage API. Counting graphemes and then passing that count as a code-unit index would be a new bug. Keep three representations explicit: user-visible segments, source string offsets, and the collaborative model's indexing contract. A conversion layer should have tests around combining marks, regional indicator pairs, joined emoji, and ordinary ASCII so it does not improve one case by breaking another.

## Selection wrapping is a separate operation

The Bold and Italic tools read `selectionStart` and `selectionEnd`, then build a new string from the current React `text` value with marker strings around the selected span. They call the normal edit path and refocus the input. The source does not explicitly restore an adjusted selection or implement Markdown-aware toggling. A selection already surrounded by markers can receive more markers. An empty selection inserts two markers with no selected content between them.

This behavior is a legitimate simple formatting tool, but it should not be described as a full rich-text command system. A richer proposal would define whether existing emphasis is removed, how nested markers are handled, and where the caret lands after formatting. It would also need to consider remote updates between selection capture and application. The current synchronous handler has a small local window, but collaborative text can change independently across event turns and React renders.

Composition input is another boundary. The textarea uses a normal onChange handler and the source does not contain an explicit composition-state machine. That observation does not prove composition is broken. It means claims about IME behavior need browser evidence. A good test plan names the input method behavior being checked, the event sequence or manual procedure, and the expected final text without pretending a synthetic ASCII input test covers all languages.

## Literal search replacement

The First button calls string replacement with a string search and a callback returning the replacement value. Returning the value through a callback means replacement tokens such as `$&` are inserted literally rather than interpreted as the matched substring by the replacement-string form. The All button uses split and join, also treating the replacement as literal text. Empty searches are disabled by the UI.

The search remains case-sensitive and operates on literal string occurrences. It is not a regular expression engine, a locale-aware search, or a grapheme-aware matcher. For overlapping potential matches, split and join follows its ordinary non-overlapping behavior. For example, replacing `aa` in `aaa` does not mean independently replacing both overlapping pairs. Explain the operation's chosen semantics instead of calling any alternative expectation universally correct.

A debugging exercise should include a replacement containing dollar signs, a search containing punctuation that would be meaningful in a regular expression, and an overlapping match. These cases reveal whether a learner has read the actual implementation or substituted a familiar but different API in their mental model.

## Exercises

**BW-18A, eight points:** Compute the prefix, suffix, removed segment, and inserted segment for unchanged text, strict-prefix deletion, repeated letters, and an ordinary middle replacement. State the local reconstruction property and explain why it does not establish collaborative intent preservation.

**BW-18B, six points:** Write a Unicode evidence plan that distinguishes code units, code points, and visible graphemes. Include one case with a combining mark and one with a supplementary symbol. State which facts follow from reading the helper and which require a targeted Yjs or browser experiment.

**BW-18C, six points:** Predict First and All replacement for a literal punctuation search, a replacement containing `$&`, and an overlapping match. Then propose a formatting command contract covering empty selection, already-emphasized text, and caret placement. Keep the proposal separate from current behavior.

## Review standard

Strong work is precise without becoming overconfident. It identifies a unit mismatch when one exists, but does not manufacture a runtime failure from a source-level possibility. It treats a user-visible character policy as a product contract requiring examples. It also recognizes that a minimal changed span, a correct final local string, and a satisfactory collaborative merge are three distinct achievements.

For transfer, inspect a filename truncation function or a message-length limit elsewhere. Ask which unit it measures and which unit the user expects. The same discipline applies even when no collaborative editor is involved: a technically consistent count can still be a misleading product promise if its unit is left unnamed.

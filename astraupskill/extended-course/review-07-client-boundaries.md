# Review 07. Client boundaries, representations, and partial success

Use this guide after attempting chapters 17 through 20. The answers distinguish facts established by the current source from proposed policies and tests. Award partial credit for a correct observation with a narrower claim; do not award full credit for a broad claim that happens to sound reassuring.

## BW-17A: resource name versus session lifetime

The initial target is session A for room notes. Joining notes again increments generation, cleans up the old effect, and eventually installs B. At file-read completion, current B is not captured A, so the replacement condition fails before confirmation is reached. Matching the room string alone would not protect this boundary because both instances share that name. The provider flags add a separate capability check for a session that remains identical but has lost synchronization or connection.

If collaborators change text while A remains current and connected, the reference and flag checks can still pass. The current handler has no content-version precondition. Replacement reads the current shared text when it executes. Award three points for the identity timeline, two for distinguishing name from instance, two for the connection check, and one for the intervening-content case. Deduct credit if the answer claims that metadata version protects imported content; it does not serve that role here.

## BW-17B: deferred-reader evidence

The unchanged connected target with approval replaces; rejection does not. A different target does not replace, including a new target with the same room name. A disconnected target does not replace when the relevant provider condition fails. A remote content change by itself does not invalidate an otherwise eligible target. The model should record whether confirmation is reached as well as whether replacement runs, because short-circuit evaluation is observable in the decision structure.

This model proves only the modeled guard decisions. It does not read an actual file, establish browser decoding behavior, verify Yjs semantics, or persist content. Award four points for the six decisions and two for honest evidence limits. A model that includes a content-version rejection can be a useful proposed design, but it must not be reported as a characterization of the existing handler.

## BW-17C: proposed import preview

A coherent proposal captures an observation of the current content and session at selection, presents a preview after reading, and warns if the observed content changed. The user can cancel, import into a new document, or explicitly replace the latest content according to the chosen product policy. The design must acknowledge another update can arrive after the comparison. Stronger exclusion requires an authoritative protocol, not only a browser warning.

Award two points for the captured observation, two for the warning and user choices, one for the residual race, and one for rejecting metadata version as a text revision. There is no single mandatory UI design, but the answer must state what happens to collaborators' intervening work and how the policy is enforced.

## BW-18A: reconstruction and intent

For unchanged strings, prefix reaches the full length, suffix remains bounded, and no deletion or insertion is needed. For strict-prefix deletion, the retained prefix is the entire next string and the old tail is deleted. Repeated letters demonstrate ambiguity: longest-prefix alignment chooses a concrete location but cannot identify which indistinguishable letter the user meant to remove. The middle replacement preserves common outer spans and replaces the differing center.

The local property is that applying the calculated splice to previous produces next. It does not establish that concurrent edits merge in the way a user intended. Award four points for correct traces, two for the reconstruction property, and two for the collaborative distinction. An answer that calls the helper a semantic diff misses the core limitation even if its arithmetic is correct.

## BW-18B: Unicode evidence

A combining sequence can contain multiple code points while displaying as one grapheme. A supplementary symbol uses two UTF-16 code units. The helper compares indexed JavaScript units and performs no explicit grapheme segmentation. Those facts follow from source and language semantics. Whether a particular boundary produces an undesired Y.Text result requires a focused experiment with the actual storage library, and IME behavior requires a suitable browser procedure or targeted integration evidence.

Award two points for distinguishing the units, two for useful examples, and two for separating source inference from runtime evidence. Do not accept an unsupported universal corruption claim. A proposed grapheme-aware boundary algorithm must translate back to the indexing convention of the text API; grapheme counts cannot simply be used as code-unit offsets.

## BW-18C: literal replacement and formatting

A punctuation search is literal because the search argument is a string, not a regular expression. First uses a callback for replacement, so `$&` is returned as literal replacement content. All uses split and join, which also inserts the replacement literally and uses non-overlapping matches. Empty searches are disabled. The formatting proposal should define empty selection behavior, repeated formatting, and post-command caret or selection placement rather than assuming the current helper toggles Markdown syntax.

Award three points for replacement semantics and three for the explicit formatting contract. The current code refocuses the textarea but does not explicitly implement the proposed selection restoration. A good answer can recommend a different behavior while accurately identifying the existing one.

## BW-19A: output representations

The preview applies its Markdown rendering pipeline with skipHtml and sanitization configuration. Copy and Download use the raw text string. Therefore, an HTML-looking sequence can remain in exported source while not being rendered as raw HTML in the preview. That is a representation distinction, not automatic evidence of failed sanitization. A downstream Markdown program can have different extensions, rendering rules, or content policies; its behavior is unknown without destination-specific evidence.

Award four points for tracing all three paths, two for explaining preservation versus rendering, and two for the downstream limitation. Reject answers that treat a local preview option as a guarantee for every future paste destination. Also reject proposals that casually destroy literal code examples in stored text without acknowledging the content-preservation requirement.

## BW-19B: local and authoritative export

Emergency local export preserves the currently displayed text, including work whose acceptance may be uncertain. Its success message can say the local Markdown download was requested or produced, according to the actual browser evidence. Accepted server export would need a server read associated with an accepted state identity and a clearly defined freshness boundary. It could still become stale immediately after that observation, so the contract should name the snapshot rather than promise eternal latestness.

The current download handler most closely resembles local export. It uses the render's text value and does not fetch a server snapshot or receipt. Award two points for each contract and two for correctly classifying current behavior. A file's existence alone cannot prove the server persisted its contents.

## BW-19C: bounded tests

A preview test might assert a controlled fixture's rendered structure and the absence of a specific raw HTML element. A clipboard failure test can reject the write promise and assert the fallback error. A download test can inspect the suggested filename and captured file bytes. These prove particular output behaviors, not universal content safety, operating-system clipboard reliability, or server durability.

The UI contains status and alert roles, which can be asserted structurally. Actual announcement timing and usability with a particular assistive technology require more specific evidence. Award three points for the tests, two for their limitations, and one for the accessibility distinction. The goal is not to avoid useful tests; it is to prevent their names from promising more than their assertions establish.

## BW-20A: partial success timeline

After PATCH success, current and title are updated and the success notice is set. If the awaited list refresh fails, catch sets an error and attempts to fetch current metadata. A successful recovery GET can update current again. The title mutation is not rolled back by this client control flow. The earlier notice can coexist with the later error because different operations produced them.

Award four points for the state timeline, two for identifying the distinct requests, and two for explaining retry consequences. The retry may be a new rename against refreshed metadata, not recovery of an unperformed operation. The answer should preserve uncertainty when the PATCH response itself was lost; that is different from a known successful PATCH followed by a failed refresh.

## BW-20B: stale list completion

Start request A, allow a newer request B to complete and set documents, then complete A with an older list. The current refresh helper assigns A's result because it has no sequence guard. A proposed monotonically increasing client request token can ignore results from superseded requests. That establishes a newest-started-request policy, not proof that the accepted response represents the newest possible server state.

Award three points for the controlled ordering, two for the proposed guard, and one for the remaining freshness limitation. A collection revision would require a server contract, and individual row timestamps cannot reliably substitute for it when rows can disappear through deletion.

## BW-20C: messages tied to operations

A clear design reports the mutation's known outcome separately from the list refresh. A successful deletion followed by refresh failure remains a successful deletion with a stale sidebar. An uncertain transport outcome invites a safe status check or protocol-specific recovery, not an automatic claim of rollback. For rename conflicts, preserve the proposed title while presenting latest server metadata for a deliberate retry decision.

Award two points for partial-success messaging, two for uncertain outcome handling, one for the deletion case, and one for preserving the proposal. The key principle is that try/catch is a control-flow boundary. It does not make HTTP mutation, local UI updates, and later reads into one atomic transaction.

## Independent review conference

Have a reviewer choose one of the four boundaries without telling you which: delayed ownership, text units, output representation, or partial success. Explain the current behavior using one exact source function and one concrete counterexample to an overbroad claim. Then propose an improvement and identify the new evidence it would require. This short oral exercise exposes memorized terminology: a learner who understands the boundary can change the example while retaining the correct contract and limitations.

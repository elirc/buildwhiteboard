# 28. Independent client race capstone

This capstone asks you to design a focused client-recovery improvement without changing the application's runtime as part of reading the course. The source anchors are `refreshDocuments`, `rename`, the room effect, and `importFile` in [App.tsx](../../client/src/App.tsx). Your deliverable is an implementation proposal and deterministic evidence package that a reviewer could later use in an isolated development branch. Full guidance is in the [separate review](review-09-operations-and-independent-capstones.md).

## The assignment

The team reports three confusing experiences. A title was saved, but an error appeared when the sidebar refresh failed. An older document-list response replaced a newer list. A file import silently did nothing after the user rejoined the same room. The team wants clearer outcomes while preserving user work and the existing session-identity protection.

Your task is to propose a small recovery layer that separates mutation outcomes from view-refresh outcomes, prevents obsolete list completions from overwriting the chosen current view, and reports obsolete imports without redirecting them into a new session. You are not asked to replace Yjs, add authentication, or implement the entire receipt protocol. Scope discipline is part of the assessment.

Begin by writing three current-behavior traces. Each trace must identify actual state variables and asynchronous boundaries. Do not describe the desired fix first and then retrofit the source into it. The current catch block's breadth, the unguarded refresh assignment, and the captured import target are the concrete evidence that motivates the proposal.

## Define outcomes before components

Use distinct outcome categories for a known accepted mutation, a known rejected mutation, uncertain transport outcome, failed derived-view refresh, and obsolete local operation. These categories need not become five visible banners, but they should exist in the design so the UI does not collapse them into one error string.

A known accepted rename followed by failed list refresh should preserve the accepted current metadata and tell the user the sidebar may be stale. A version conflict should preserve the proposed title while presenting current server metadata for a deliberate next action. A transport failure before a response may remain uncertain; the client should not pretend it knows whether the server applied the rename. An obsolete import should not mutate the new session merely to satisfy the user's earlier action.

Define message ownership as well. A late failure from an old room should not replace the current room's useful status unless the message is intentionally global. A notice can carry a session token or operation identity so the reducer can decide whether it still applies. This is the same ownership principle used by the import guard, applied to feedback rather than document mutation.

## Design a small state model

An isolated model can contain current session identity, latest list request token, current metadata, proposed title, and a bounded outcome record. It receives events such as list_started, list_resolved, rename_accepted, rename_rejected, refresh_failed, session_replaced, and import_obsolete. Each event should include the identity needed to decide whether it is still relevant.

Do not put real fetch calls, browser storage, or Yjs objects into the model. The goal is to test state transitions deterministically. Adapters can translate real responses into events later. This separation does not prove the adapter is correct, so the evidence package must include a mapping from each model event to the source boundary that would emit it.

For list results, choose and document a policy such as newest-started request wins. For notices, decide whether accepted outcomes remain visible after a room switch or are archived elsewhere. For uncertain mutations, define a recovery action rather than automatically converting uncertainty to failure. The model should encode these decisions explicitly enough that another learner can predict every transition.

## Required adversarial schedules

Schedule one starts list A, then list B, resolves B, and finally resolves A. The final list must follow your chosen freshness policy. Schedule two accepts a rename, fails its subsequent refresh, then succeeds a manual refresh. The accepted title must not be rolled back by the intermediate failure. Schedule three rejects a stale-version rename, fetches current metadata, and preserves the user's proposed title.

Schedule four starts an import in session A, replaces A with B for the same room name, and resolves the read. The import must remain obsolete. Schedule five lets a failure from A arrive after B is active. Decide whether it is ignored, archived, or shown in a scoped history; it must not be misrepresented as B's operation failure. Schedule six loses the rename response after a hypothetical server effect. The model must retain uncertainty rather than fabricating a definitive rejected state.

Use deferred promises or explicit event arrays to control these schedules. Random sleeps are a poor substitute because they can pass without reaching the intended ordering. The evidence should show which event resolved first and which identity each completion carried. A test named race-safe is not sufficient unless its assertions demonstrate the actual adverse order.

## Preserve the application contract

The proposal should retain the current conditional metadata version check, the user's title draft, the import session reference guard, and the provider cleanup behavior. If you change one of those, explain why and supply a replacement invariant. A recovery improvement that automatically retries every conflict or transfers an import to a new session has sacrificed important safety properties for a simpler happy path.

Avoid expanding the request helper into a broad error framework without a concrete need. A small typed response error containing status and a stable category may be enough for the proposed behavior. Preserve unknown errors as unknown rather than parsing arbitrary human messages to infer protocol semantics. The server may need stable error codes for a stronger contract; mark that as a coordinated API change, not a frontend-only assumption.

The proposal should also consider accessibility of feedback. Existing status and alert roles provide a starting point. Define which outcomes need immediate announcement and which can appear as a persistent recoverable notice. Do not claim full accessibility compliance from adding a role attribute; include an appropriate manual review or targeted browser evidence plan for the final implementation.

## Deliverable and rubric

Submit a current-behavior ledger, a state transition table, six deterministic schedules, an adapter mapping, and a short implementation boundary note. If you write runnable educational code, keep it inside a fresh owned exercise directory and avoid importing the live application solely to trigger its effects. The course's existing pure models demonstrate the intended isolation principle.

Allocate forty points to correctness of the outcome model, twenty to adverse scheduling evidence, twenty to preservation of existing invariants, and twenty to clarity and bounded scope. A solution that passes only happy-path tests cannot receive full credit even if its UI text is polished. A solution that honestly leaves transport outcome uncertain can receive full credit when the current protocol cannot resolve it.

## Exercises

**BW-28A, eight points:** Write the three source-grounded current traces and define the five outcome categories. Identify one case where a generic error banner loses necessary information.

**BW-28B, six points:** Specify the six adversarial schedules and final state assertions. Include exact operation/session/request identities rather than relying on elapsed time.

**BW-28C, six points:** Write the implementation boundary note and preservation checklist. Explain which stronger guarantees require a server protocol change and which can be achieved entirely by client state ownership.

## Independent defense

Have a reviewer reverse the order of two completions and ask whether your result changes. Explain the answer from the transition policy, not from intuition about which request was probably newer. This defense tests whether the design actually controls asynchronous ownership or merely works under the schedule you first imagined.

# 17. Delayed imports and session identity

`importFile` (`client/src/App.tsx:273-293`):

1. returns unless there is a file, a session, and the editor is `editable`;
2. refuses files over 256 KiB **before** reading (`:275`);
3. captures `target = sessionRef.current`;
4. `await file.text()` — the user can switch rooms during this;
5. replaces only if `sessionRef.current === target`, `target.provider.synced`, `target.provider.wsconnected`, **and** the user confirms (`:282-288`);
6. clears the file input.

## Why object identity, not the room string

Re-joining the same id creates a new session object (`generation` bump, `:198`). Comparing `room === targetRoom` would let a read started in the old session write into the new one. Comparing the session object does not.

## What it does not protect

Between choosing the file and clicking OK in the confirm dialog, collaborators may edit. `replaceText(target, content)` diffs against the **current** text, so their edits are deleted along with yours — the whole document becomes the file. There is no "the document changed since you chose this file" warning.

## Exercises

**BW-17A — the rejoin race.** *Goal:* trace: import starts in session S1 of room `cedar`; user re-joins `cedar` (S2) before the read finishes.
*Check:* your trace shows the check at `:283` failing because `sessionRef.current` is S2, so nothing is replaced; and explains that a room-name check would have passed and written the file into S2.

**BW-17B — import preview (design).** *Goal:* propose a policy that protects intervening edits.
*Check:* the policy captures something at file-selection time (for example the text or the Yjs state vector), compares it before applying, and describes what the user sees if it changed. Compare with [review-07](review-07-client-boundaries.md).

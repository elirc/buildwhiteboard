# 28. Capstone: client races (design + implementation)

Pick **one** of the client gaps documented in chapters 13, 17, and 20 and fix it end to end:

| Gap | Where | Done when |
| --- | --- | --- |
| success + refresh failure reported as an error | `client/src/App.tsx:204-248` | the UI shows "saved; list may be stale" and no error banner |
| older list response overwrites newer | `refreshDocuments`, `:88-91` | only the latest call's result is applied |
| import overwrites edits made during the confirm dialog | `importFile`, `:273-293` | the user is warned if the document changed since the file was chosen |
| status lost in `request` | `:42-45` | errors carry `status`; 409 vs 5xx vs network are distinguishable |

## Requirements

- Define the outcome categories first (accepted, rejected, stale view, unknown) and map each UI message to one.
- Keep existing guarantees: the `active` guard and session-identity check (chapter 04), version-checked metadata, literal replace, disabled editing while not Live.
- Test with deterministic ordering (deferred promises or Playwright `route` interception), not sleeps.

## Exercises

**BW-28A — outcome map.** *Goal:* a table of every request in your chosen flow × outcome category × message shown.
*Check:* no row maps "unknown" to "failed"; compare with [review-09](review-09-operations-and-independent-capstones.md).

**BW-28B — ship it.** *Goal:* implement and test.
*Check:* a new or extended test in `tests/collaboration.spec.ts` fails on today's code and passes on yours, and `npm.cmd run verify` passes.

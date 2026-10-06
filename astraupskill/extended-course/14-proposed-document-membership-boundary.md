# 14. Document membership (design)

**Motivating facts.** There is no user identity anywhere in the server. The HTTP handler (`server/index.js:101`) and the upgrade (`:173-187`) check only `Origin` (and allow requests without one, `:82`). `list` returns every active document (`server/store.js:60-63`). Anyone who can reach the port can read, rename, or delete any document whose id they know or can list.

**The feature.** Readers, editors, and owners per document.

## Decisions your design must make

1. **Where identity comes from.** A verified credential parsed in both the request handler and the `upgrade` handler (a signed cookie works for both; browsers cannot set custom headers on a WebSocket). Never the body, the room id, or the presence name.
2. **Where it is checked.** list (filter), get, create-or-open (opening an existing document you are not a member of must not succeed), rename, delete, upgrade, and — for readers — every sync update message (`server/index.js:215`), since a reader's socket can still send updates.
3. **Existence disclosure.** 404 for non-members hides that a document exists; 403 reveals it. Apply the same answer on upgrade.
4. **Membership changes.** Who can add members; what happens to an open socket (chapter 15).

## Exercises

**BW-14A — action matrix.** *Goal:* a table of reader / editor / owner / non-member × list, get, open, rename, delete, sync-read, sync-write, presence.
*Check:* every cell has an outcome; sync-write is denied for readers *at the message level*; non-member outcomes match your chosen disclosure policy on both HTTP and upgrade. Compare with [review-06](review-06-command-ownership-and-multiple-writers.md).

**BW-14B — test plan.** *Goal:* tests that would prove isolation.
*Check:* includes A-creates/B-denied (HTTP and upgrade), B-added/B-succeeds, and the symmetric B-creates/A-denied case; uses a test-only principal injected through the factory options (like `logger` and `dataDir` today, `server/index.js:70-75`) and says that this does not test real authentication.

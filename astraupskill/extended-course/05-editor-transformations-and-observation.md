# 05. Editor transformations and observation

The textarea holds a string; the shared document is a `Y.Text`. Everything in this chapter is in `client/src/App.tsx`.

## The bridge

- **Out:** `onChange` → `edit(next)` (`:200-203`, ignored unless `editable`) → `replaceText` (`:48-66`): common prefix, common suffix (bounded so it never overlaps the prefix), then one `doc.transact` doing `delete` + `insert` with origin `'editor-input'`.
- **In:** `shared.observe(updateText)` (`:128-131`) copies `shared.toString()` into React state for local and remote changes alike.

Equal strings produce no delete and no insert. The diff works in UTF-16 code units (core Exercise 3 shows an emoji edit splitting a surrogate pair).

## Tools that go through the same path

| Tool | Code | Note |
| --- | --- | --- |
| Bold / Italic | `format` (`:249-256`) | wraps the DOM selection in markers and calls `edit` with the whole new string; caret is not restored |
| Find & replace — First | `text.replace(search, () => replacement)` (`:473`) | callback form → `$&` stays literal |
| Find & replace — All | `text.split(search).join(replacement)` (`:479`) | never interprets patterns; buttons disabled when `search` is empty |
| Import | `importFile` (`:273-293`) | 256 KiB limit before reading; after `await file.text()` re-checks `sessionRef.current === target`, `synced`, `wsconnected`, then asks to confirm |

## Rendering is separate

The preview is `ReactMarkdown` with `remarkGfm`, `rehypeSanitize`, and `skipHtml` (`:450`). That protects this preview. It says nothing about what a consumer does with the raw Markdown from Copy or Download.

## Exercises

**BW-05A — diff by hand.** *Goal:* predict `replaceText`'s delete/insert for five pairs.
*Check:* run the script in core [Exercise 3](../05-PRACTICE.md) and compare. Then add `['abcabc', 'abc']` and explain why the deletion lands at index 3, not 0.

**BW-05B — mutation test for replace.** *Goal:* prove the existing browser test would catch a regression.
*Check:* `tests/collaboration.spec.ts:124-132` fills `Alpha Alpha`, replaces with `$&`, and expects `$& Alpha`. With the string form, `'Alpha Alpha'.replace('Alpha', '$&')` gives `Alpha Alpha` — confirm with `node -e "console.log('Alpha Alpha'.replace('Alpha', '$&'))"` (from Git Bash) — so the assertion would fail.

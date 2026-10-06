# 18. Unicode, selections, and text transformations

Every length and index in this app is a **UTF-16 code unit**: the title limit (`server/store.js:15`), the presence name limit (`server/index.js:238`), `characters` (`server/store.js:52`, Y.Text length), the textarea selection used by `format` (`client/src/App.tsx:252-254`), and the diff in `replaceText` (`:52-59`).

| Text | Code units | Code points | What a person sees |
| --- | --- | --- | --- |
| precomposed U+00E9 | 1 | 1 | 1 |
| e followed by U+0301 (combining acute) | 2 | 2 | 1 |
| `😀` | 2 | 1 | 1 |

## Where it shows

- **Diff splitting a surrogate pair:** `😀` → `😁` computes `prefix: 1`, deletes one unit and inserts a lone low surrogate (core [Exercise 3](../05-PRACTICE.md) prints it). Those operations split a character in two. Whether Yjs keeps, repairs, or replaces the broken halves (for example with U+FFFD) is library behaviour this course has not tested — write a server-side test with two clients before relying on either answer.
- **Titles:** a title of 60 emoji is 120 code units and is rejected as "1–100 characters".
- **Caret:** `format` rewrites the whole string through `edit`; the textarea's caret is not restored afterwards, and a remote insert before the caret shifts what the user sees. Yjs relative positions (`Y.createRelativePositionFromTypeIndex`) are the standard fix; this app does not use them.

## Exercises

**BW-18A — measure.** *Goal:* see the three units with no install.
*Check:* `node -e "for (const s of ['\u00e9','e\u0301','\u{1F600}']) console.log(s.length, [...s].length, [...new Intl.Segmenter().segment(s)].length)"` prints `1 1 1`, `2 2 1`, `2 1 1`.

**BW-18B — surrogate-safe diff.** *Goal:* change the scratch `diff` from core Exercise 3 so it never splits a pair.
*Check:* for `😀` → `😁` your version returns `{"prefix":0,"removed":2,"inserted":"😁"}`, and all four other cases print the same output as before.

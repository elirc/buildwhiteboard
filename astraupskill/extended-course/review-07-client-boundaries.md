# Review 07 — chapters 17-20

## BW-17A

S1 captures `target = S1` and awaits the read. Re-joining bumps `generation`, S1's cleanup runs, S2 installs itself in `sessionRef`. The read finishes; `sessionRef.current === target` is `S2 === S1` → false; nothing is replaced. A room-name check (`room === 'cedar'`) would be true and would write the file into S2.

## BW-17B rubric

Capture at selection time (text snapshot or `Y.encodeStateVector(doc)`), compare just before applying, and if it changed show "The document changed while you were choosing a file" with options to replace anyway, merge manually, or cancel. Never silently overwrite collaborators.

## BW-18A

`1 1 1`, `2 2 1`, `2 1 1`: code units, code points, graphemes.

## BW-18B

One fix: after computing `prefix` and `suffix`, step back off a surrogate boundary.

```js
const isLow = (s, i) => i > 0 && i < s.length && s.charCodeAt(i) >= 0xdc00 && s.charCodeAt(i) <= 0xdfff;
// after the prefix loop:
if (isLow(previous, prefix) || isLow(next, prefix)) prefix--;
// after the suffix loop:
if (isLow(previous, previous.length - suffix) || isLow(next, next.length - suffix)) suffix--;
```

For `😀` → `😁` this gives `prefix: 0`, `removed: 2`, `inserted: '😁'`; the other four cases are unchanged.

## BW-19A

Preview: with `skipHtml`, the `<img …>` node is dropped and no element is rendered. Copy/Download: the exact source string. Both are correct behaviour for their purpose; the risk moves to whoever renders the exported file.

## BW-19B rubric

Local export: "Download local copy (may include unsaved edits)". Server export: needs a new endpoint returning accepted state, labelled with its time; neither message uses "saved" unless it is backed by an acknowledgment.

## BW-20A

`current`: updated (version + 1). `title`: new. `notice`: "Title saved.". `error`: the refresh's message. The rename was persisted; only the list is stale.

## BW-20B rubric

Per-call token (`const call = ++latest.current`), apply results only if `call === latest.current`; or abort the previous controller on each call. Test: two deferred list responses resolved newest-first; assert the sidebar shows the newer list.

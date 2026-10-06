# Review 04 — chapters 08-09

## BW-08A

| Defects remaining | Status | Gate |
| --- | --- | --- |
| all five | 403 | origin |
| size, type, JSON, extra key | 413 | body cap (checked after the body ends) |
| type, JSON, extra key | 415 | content-type prefix |
| JSON, extra key | 400 "Malformed JSON." | parse |
| extra key | 400 "Unexpected request fields." | allow-list |
| none | 201 | — |

A single request with every defect only ever tests the origin gate. Keep one combined "precedence" test and one small test per gate.

## BW-08B

- 16 KiB is a byte cap on the **request body** (JSON syntax and UTF-8 included).
- 100 is a cap on the **trimmed title** in UTF-16 code units.
- 8 MiB is a cap on the **encoded Yjs state** after applying an update.

A 101-character title in a small body passes the body gate and fails `validateTitle` with 400.

## BW-09A

| Corruption | Rejected at `server/store.js` |
| --- | --- |
| malformed JSON | `:32` |
| filename/id mismatch | `:34` |
| `version: 0` | `:36` |
| `updatedAt: "yesterday"` | `:37` |
| `update: "@@@"` | `:38` |
| state over the cap | `:40` |
| base64 that is not a Yjs update | `:42` |

## BW-09B

A mismatch test, in the same style as the existing corruption test:

```js
test('filename and id mismatch stops startup without rewriting', () => fixture(async ({ app, api, directory }) => {
  await api('', 'POST', { id: 'notes' }); await app.close();
  const file = join(directory, 'notes.json');
  const record = JSON.parse(readFileSync(file, 'utf8')); record.id = 'other';
  const bytes = JSON.stringify(record); writeFileSync(file, bytes);
  assert.throws(() => new DocumentStore(directory), /could not be loaded/);
  assert.equal(readFileSync(file, 'utf8'), bytes);
}));
```

(Written against the current code; run it with `npm.cmd run test:server` after installing.)

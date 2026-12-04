---
name: indexeddb-transactions
description: "Use IndexedDB transactions correctly: scope and mode, auto-commit lifetime (no awaiting non-IDB work), atomic multi-store saves, error/abort/complete handling, durability. Use when writing any write path in db.js."
metadata:
  roster-id: S24
  owner: indexeddb-expert
  shared-by: [indexeddb-expert]
---
# IndexedDB transactions

- Modes: `readonly` (concurrent), `readwrite` (one at a time per store), `versionchange` (upgrade only). Scope each transaction to the stores it actually uses.
- **Lifetime:** a transaction stays active only while requests are pending. Returning to the event loop with nothing pending auto-commits it. Then `await fetch()`, `await blob.arrayBuffer()` or `await canvas.convertToBlob()` inside it → **`TransactionInactiveError`**. Do all async preparation **before** `db.transaction(...)`.
- **Atomic save:** one `readwrite` transaction over `['scans','images','history']`. Resolve on `oncomplete`, reject on `onerror`/`onabort`.
- An unhandled request error aborts and rolls back the whole transaction. A `QuotaExceededError` shows up as `tx.onabort` with `tx.error.name === 'QuotaExceededError'`.
- Durability: `db.transaction(stores, 'readwrite', { durability: 'strict' })` for saves the user expects to survive a crash. The default (relaxed) is fine for history and settings.
- Don't hold transactions open for UI interactions. Read → close → let the user edit → write in a new transaction.
- Delete a scan by removing it from `scans` + `images` and adding a history entry, all in one transaction.

```js
const tx = db.transaction(['scans','images','history'], 'readwrite', { durability: 'strict' });
tx.objectStore('scans').put(meta);
tx.objectStore('images').put({ scanId: meta.id, scan, original });
tx.objectStore('history').add({ at: Date.now(), action: 'scan.created', scanId: meta.id });
await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); });
```

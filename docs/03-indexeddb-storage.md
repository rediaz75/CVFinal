# 3. IndexedDB: Scans, Settings and History

Sources: [MDN IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), [MDN Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB), [MDN Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

## 3.1 Why IndexedDB

- `localStorage` is string-only, synchronous, and capped at about **5 MiB per origin**. One scan would fill it.
- IndexedDB stores **structured-cloneable values, including `Blob`/`File`**. It is asynchronous, transactional and indexed. It shares the origin's large quota (§3.6).
- Data is per **origin** (scheme + host + port). The Netlify production URL, each Deploy Preview URL and a custom domain are **different origins** with separate libraries. Tell testers so they don't think scans "vanished".

## 3.2 Core concepts (from MDN)

- **Basic pattern:** open DB → create object stores (in `upgradeneeded`) → start a transaction → make requests → listen for `success`/`error`/`complete` events.
- `indexedDB.open(name, version)` returns an `IDBOpenDBRequest`. If the DB doesn't exist, or `version` is higher than the stored one, **`upgradeneeded`** fires. It is **the only place** you can create or delete object stores and indexes (a `versionchange` transaction).
- Versions are **integers**: 2.1 and 2.4 both round to 2 and won't trigger an upgrade. Opening with a **lower** version than stored fails with **`VersionError`**. That happens when an old cached app runs against a newer DB, so always handle it.
- To change an existing store's `keyPath`, you must delete and recreate the store, which loses its data. Copy the data first.
- **Transactions:** modes are `readonly`, `readwrite` and `versionchange`.
  - Many `readonly` transactions with overlapping scopes can run concurrently, but only **one `readwrite`** per store at a time. Scope each transaction to the stores it needs.
  - **Lifetime is tied to the event loop.** If you return to the event loop without a pending request, the transaction auto-commits and becomes inactive. A later request throws **`TransactionInactiveError`**. So **never `await` non-IDB work (image encoding, `fetch`, `blob.arrayBuffer()`) in the middle of a transaction.** Prepare everything first.
  - An unhandled request error **aborts the whole transaction** and rolls it back. `complete` fires only when everything succeeded. Track the transaction, not individual requests.
  - Durability: Chrome supports `db.transaction(stores, 'readwrite', { durability: 'strict' })` to flush to disk before `complete`. The default is relaxed in Firefox and Chrome. Use `strict` for the "save scan" transaction **(optional)**.
- **Keys:** use either a `keyPath` (an in-line key such as `id`) or `autoIncrement` (a key generator; the counter never decreases, even after delete/clear).
- **Indexes:** `store.createIndex(name, keyPath, { unique, multiEntry })`. Records missing the indexed property are simply not in the index.
- **Reading many records:** `getAll()`/`getAllKeys()` or a cursor (`openCursor(range, 'prev')` for newest-first paging).

## 3.3 Recommended schema: DB `docscanner`, version 1

| Store | Key | Indexes | Value |
|---|---|---|---|
| `scans` | `keyPath: 'id'` (`crypto.randomUUID()`) | `createdAt`, `updatedAt`, `tags` (`multiEntry: true`) | Metadata + **small thumbnail Blob** |
| `images` | `keyPath: 'scanId'` | none | Full-size Blobs: `scan` (PNG/WebP result), optional `original` (input photo) |
| `settings` | `keyPath: 'key'` | none | `{ key: 'detection', value: {...} }`, `{ key: 'ui', value: {...} }` |
| `history` | `autoIncrement` | `at`, `scanId` | `{ at, action: 'scan.created'\|'scan.updated'\|'scan.deleted'\|'export'\|'settings.changed', scanId?, details? }` |

Why split `scans` and `images`: the library grid only needs metadata and thumbnails. `getAll()` on a store whose records hold 2–10 MB Blobs makes the browser materialize much more data than needed. Keep heavy Blobs in `images` and load them only when a scan is opened.

**`scans` record:**

```js
{
  id: 'f3c1…',                    // crypto.randomUUID()
  title: 'Receipt 2026-12-04',
  createdAt: 1764800000000, updatedAt: 1764800000000,   // Date.now()
  width: 1700, height: 2338,       // of the processed scan
  mode: 'bw',                      // 'bw' | 'gray' | 'color'
  params: { blockSize: 21, C: 10, canny: [75, 200] },
  corners: { tl:{x,y}, tr:{x,y}, br:{x,y}, bl:{x,y} },   // in original-image pixels: allows re-processing
  mime: 'image/png',
  bytes: 412345,                   // scan blob size (for a storage meter)
  hasOriginal: true,
  tags: ['receipt'],
  thumb: Blob                      // ~320px WebP/JPEG, a few KB
}
```

## 3.4 Open + upgrade code (with migrations and blocked handling)

```js
const DB_NAME = 'docscanner';
const DB_VERSION = 1;

export function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = req.result;
      const tx = req.transaction;               // the versionchange transaction
      // Fall-through migrations: each step brings the schema from version N-1 to N.
      if (e.oldVersion < 1) {
        const scans = db.createObjectStore('scans', { keyPath: 'id' });
        scans.createIndex('createdAt', 'createdAt');
        scans.createIndex('updatedAt', 'updatedAt');
        scans.createIndex('tags', 'tags', { multiEntry: true });
        db.createObjectStore('images', { keyPath: 'scanId' });
        db.createObjectStore('settings', { keyPath: 'key' });
        const hist = db.createObjectStore('history', { autoIncrement: true });
        hist.createIndex('at', 'at');
        hist.createIndex('scanId', 'scanId');
      }
      // if (e.oldVersion < 2) { tx.objectStore('scans').createIndex('title', 'title'); }
    };

    req.onblocked = () => {
      // Another tab still has an older connection open and didn't close it.
      // Show: "Please close other tabs of Document Scanner to finish updating."
      window.dispatchEvent(new CustomEvent('db-blocked'));
    };

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {                // a newer tab wants to upgrade/delete: let it
        db.close();
        window.dispatchEvent(new CustomEvent('db-outdated')); // UI: "A new version is available. Reload."
      };
      db.onclose = () => window.dispatchEvent(new CustomEvent('db-closed')); // e.g. user cleared data
      resolve(db);
    };

    req.onerror = () => reject(req.error);        // includes VersionError (old code, newer DB)
  });
}
```

## 3.5 Saving a scan atomically

```js
// 1) Do ALL async work first (the worker already returned Blobs).
// 2) Then one readwrite transaction across scans + images + history.
export function saveScan(db, meta, scanBlob, originalBlob) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['scans', 'images', 'history'], 'readwrite', { durability: 'strict' });
    tx.objectStore('scans').put(meta);
    tx.objectStore('images').put({ scanId: meta.id, scan: scanBlob, original: originalBlob ?? null });
    tx.objectStore('history').add({ at: Date.now(), action: 'scan.created', scanId: meta.id });
    tx.oncomplete = () => resolve(meta.id);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new DOMException('Aborted', 'AbortError')); // QuotaExceededError lands here
  });
}

export function listScans(db) {          // newest first, metadata + thumbs only
  return new Promise((resolve, reject) => {
    const out = [];
    const req = db.transaction('scans').objectStore('scans').index('createdAt').openCursor(null, 'prev');
    req.onsuccess = () => { const c = req.result; if (c) { out.push(c.value); c.continue(); } else resolve(out); };
    req.onerror = () => reject(req.error);
  });
}

export function deleteScan(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['scans', 'images', 'history'], 'readwrite');
    tx.objectStore('scans').delete(id);
    tx.objectStore('images').delete(id);
    tx.objectStore('history').add({ at: Date.now(), action: 'scan.deleted', scanId: id });
    tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
```

Display a stored Blob with `img.src = URL.createObjectURL(blob)`. Call `URL.revokeObjectURL` when it is removed. Export with an `<a download>` pointing at the object URL.

Optional: the tiny [`idb`](https://github.com/jakearchibald/idb) wrapper (~1 KB) gives a Promise API with the same semantics. It is fine to use. The raw API above has no dependency.

## 3.6 Storage limits, eviction and persistence

From MDN *Storage quotas and eviction criteria*:

- **Per-origin quota** (shared by IndexedDB, Cache API and OPFS):
  - **Chrome/Edge:** up to **60% of total disk**.
  - **Firefox:** best-effort is min(10% of disk, 10 GiB group limit); persistent is up to 50% of disk.
  - **Safari (macOS 14/iOS 17+):** ~60% of disk for browser apps, ~15% for embedded WebViews.
- **Private/Incognito:** different quota, and data is **deleted when the session ends**. Warn the user that the library won't survive.
- When the quota is exceeded, writes fail with **`QuotaExceededError`**. With IndexedDB this aborts the transaction. Wrap writes and handle it, for example "Storage full. Delete old scans or skip saving originals."
- **Eviction:** by default storage is *best-effort*. Under storage pressure the browser evicts whole least-recently-used origins, **all data at once**. Safari also proactively deletes script-created data of origins with no user interaction in the last 7 days of browser use (when tracking prevention is on).
- **Request persistence:** `await navigator.storage.persist()`. Chrome/Safari decide silently based on engagement; Firefox prompts. Persistent origins are skipped by eviction. Check with `navigator.storage.persisted()`.
- **Show usage:** `const { usage, quota } = await navigator.storage.estimate();`. This is an *estimate*. Show a meter in Settings.

**Budget guidance for this app:** B/W PNG of a letter page at ~200 DPI is roughly 100–500 KB; WebP thumbnail ~5–20 KB; original phone photo 2–6 MB. Make **"keep original photo"** a setting, default **off** or on with a size warning. It dominates storage.

## 3.7 Settings and history

- `settings` holds small objects keyed by name, for example `detection` (Canny thresholds, auto mode), `cleanup` (mode, blockSize, C), `ui` (theme, grid size), `keepOriginal`. Read them once at startup, with defaults merged in code so new settings don't need a schema bump.
- `history` is append-only. Prune entries older than N days or beyond N entries in a background `readwrite` transaction on startup.
- Anything that changes **stores or indexes** needs `DB_VERSION + 1` and a new `if (e.oldVersion < N)` block. Never edit an existing block.

## 3.8 Multi-tab and upgrade rules (summary)

1. Every connection sets `db.onversionchange = () => db.close()` and tells the user to reload.
2. `open()` handles `onblocked` with a clear "close other tabs" message. **Do not** wait silently.
3. Handle `VersionError` with "This tab is out of date. Reloading…" and then `location.reload()`.
4. `indexedDB.deleteDatabase(name)` is also **blocked** by open connections, for the same reasons. Close connections first.

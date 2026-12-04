---
name: indexeddb-api
description: "Core IndexedDB API usage for the scan library: open, object stores, keyPath vs autoIncrement, indexes (incl. multiEntry), get/getAll/put/add/delete, cursors and key ranges, promise wrappers. Use when writing or reviewing db.js."
metadata:
  roster-id: S22
  owner: indexeddb-expert
  shared-by: [indexeddb-expert]
---
# IndexedDB API

Reference: `docs/03-indexeddb-storage.md`, MDN *Using IndexedDB*.

## Schema v1: DB `docscanner`
| store | key | indexes |
|---|---|---|
| `scans` | keyPath `id` (`crypto.randomUUID()`) | `createdAt`, `updatedAt`, `tags` (multiEntry) |
| `images` | keyPath `scanId` | none |
| `settings` | keyPath `key` | none |
| `history` | autoIncrement | `at`, `scanId` |

## API rules
- All access goes through `db.js`. It exports promise-returning functions. The UI never touches `IDBRequest` objects.
- Wrap requests: `const p = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });`. For multi-request writes, resolve on `tx.oncomplete`, not on the last request.
- `add` fails on a duplicate key. `put` upserts. Use `put` for scans and settings, and `add` for history.
- List the library newest-first with `index('createdAt').openCursor(null, 'prev')`. Page with `IDBKeyRange.upperBound(lastCreatedAt, true)` and a count limit.
- Tag filter: `index('tags').getAll(IDBKeyRange.only(tag))`.
- `getAll()` on `scans` is fine because records are small (metadata + thumbnail). **Never** `getAll()` on `images`.
- Keys must be valid IDB keys (string/number/Date/array). Values must be structured-cloneable (Blobs are; functions and DOM nodes are not).
- The optional `idb` wrapper (~1 KB) is allowed if the team prefers it. The semantics are identical.

# IndexedDB worked examples (all run and verified)

Run from the repo root. Each example runs in headless Chromium with a fresh profile.

```bash
node knowledge/indexeddb-expert/examples/01-open-and-migrate/run.js
```

```bash
node knowledge/indexeddb-expert/examples/02-atomic-save-blobs/run.js
```

```bash
node knowledge/indexeddb-expert/examples/03-blocked-versionchange/run.js
```

| Example | Shows | Verified output (2026-12-04, headless Chromium) |
|---|---|---|
| `idb-helpers.js` | `reqP`, `txDone` (resolve on `complete`, reject on `abort`), `openDB` with one migration step per version, `onblocked`, `onversionchange` | used by all |
| `01-open-and-migrate` | v1 schema; v1→v2 adds a `multiEntry` index and migrates records with a cursor; lower version → `VersionError`; 2.7 → 2; `createObjectStore` outside an upgrade → `InvalidStateError` | 8/8 pass |
| `02-atomic-save-blobs` | One `readwrite` tx over `scans` + `images` with `durability:'strict'`; a `ConstraintError` rolls back both stores (no orphan); `TransactionInactiveError` vs `InvalidStateError` after an `await`; a 1 MiB Blob survives a page reload with the same SHA-256; `storage.estimate()` usage +1,052,672 bytes | 8/8 pass |
| `03-blocked-versionchange` | Two tabs: if tab A ignores `versionchange`, tab B gets `blocked (old=1,new=2)` and waits until A closes; if A closes itself, B upgrades with no `blocked` | 5/5 pass |

What "good" looks like:
- Blobs are built **before** the transaction; all requests are issued synchronously; the promise resolves on `complete`.
- Related records (metadata + full image) are written in one transaction, so a scan is never half-saved.
- Every connection closes itself on `versionchange`; every `open` reports `blocked` to the UI but keeps waiting.

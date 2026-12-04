# Example: a complete delegation prompt (M1, IndexedDB expert)

Why this is good: the expert starts with a fresh context, so everything it needs is in the message. It has the task,
the frozen interface pasted in, file paths, do/don't, a testable done-when, and the report format.

---

**Task:** Implement `db.js` v1, the scan library store, for the Smart Document Scanner.

**Context:**
- Read `knowledge/indexeddb-expert/` first (docs and examples), then `docs/` notes on IndexedDB.
- The app is static and runs only in the browser. All IndexedDB access lives in `db.js` (ES module, main thread).
- The frontend will call exactly this API (frozen on 2026-12-04, do not change names or shapes):

  ```js
  export async function openLibrary();                    // -> void; opens "scanner" v1
  export async function saveScan({ original, result, thumb, corners, mode }); // Blobs + metadata -> id
  export async function listScans();                      // -> [{ id, createdAt, mode, thumbUrlBlob }] newest first
  export async function getScan(id);                      // -> { ...meta, original, result } or undefined
  export async function deleteScan(id);                   // -> void, removes meta and blobs atomically
  export function onLibraryChanged(cb);                   // BroadcastChannel "scanner-library"
  ```

**Do:**
- Two stores: `scans` (metadata + thumbnail, index `createdAt`) and `blobs` (full-size images, key = scan id).
- Write both stores in one `readwrite` transaction. Do not `await` non-IDB work inside it.
- Handle `onversionchange` (close and tell the UI) and `onblocked`.

**Don't:**
- Don't edit `app.js`, `index.html`, `tests/` or anything under `ui/`. Report needs as a `Handoff` instead.
- Don't add dependencies.

**Done when:**
1. A throwaway check page you run in Chromium (keep it outside the repo, or under `knowledge/`) shows: save → reload →
   list shows the scan; delete removes both records; a forced failure in the blob write leaves no metadata behind.
2. A second tab opening v2 makes the first tab close its connection (`onversionchange`).
3. Your `Handoff` lists these cases for qa-test-engineer to turn into `tests/db.spec.js`. `tests/` is QA's, so you don't
   write there.

**Report format:** `Result`, `Files changed`, `Verification` (commands and their output), `Handoff`,
`Open risks / questions`.

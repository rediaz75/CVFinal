# 5. Why the App Can Hang, and How to Fix It in Chrome DevTools

Sources: [Chrome DevTools: View and change IndexedDB data](https://developer.chrome.com/docs/devtools/storage/indexeddb), [MDN Using IndexedDB (version changes in other tabs)](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB), [MDN Storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [MDN `Memory.grow()`](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/grow).

## 5.1 Failure modes

| # | Symptom the user sees | Root cause | Prevention in code |
|---|---|---|---|
| A | "Loading scanner engine…" forever | `opencv.js` failed to download (network, deploy missing file, 404 served as HTML), CSP blocks Wasm/`eval`, or the readiness check waits on the wrong thing (global `Module.onRuntimeInitialized` ignored, or `cv` is a Promise that was never awaited) | The robust `getCv()` loader (doc 1). A **30 s timeout** with a Retry button. Show worker `error` events in the UI. Check `cv instanceof Promise`. |
| B | Spinner forever after pressing "Scan" | **Stuck worker:** a very large image (for example a 50 MP photo), an exception swallowed without a reply, an infinite loop, or the Wasm instance **aborted** (OOM) so it never answers | Every request has an `id` and a **timeout**. On timeout or `onerror`: `worker.terminate()` and respawn (doc 2). Downscale inputs over ~4000 px. Always reply `{ok:false}` in `catch`. |
| C | Page becomes sluggish, then the tab crashes ("Aw, Snap! Out of memory"), or the worker throws `RuntimeError` / "Cannot enlarge memory" | **Mat leaks.** Each forgotten 12 MP RGBA Mat is ~48 MB on the Wasm heap. The heap can only grow (to ~1–2 GiB depending on build) and never shrinks. | `try/finally` + `delete()` on every Mat/MatVector/`contours.get(i)`. Detect on a small copy. Process one job at a time. Restart the worker after an abort. |
| D | Library never loads after an update; "Please close other tabs" (if handled) or silent hang (if not) | **Blocked DB upgrade:** a new version calls `indexedDB.open(name, N+1)` while another tab (old code) holds a connection and doesn't close it. `upgradeneeded` won't fire until it does. `blocked` fires instead. | Every connection: `db.onversionchange = () => { db.close(); askReload(); }`. Handle `onblocked` with a visible message. |
| E | "VersionError" / library error after rolling back a deploy | Old cached code opens a lower version than the stored DB | Handle `VersionError`: tell the user to reload. Never decrease `DB_VERSION`. |
| F | Saving fails; new scans disappear | `QuotaExceededError` aborts the transaction (disk nearly full, Incognito quota, or huge originals) | Catch `tx.onabort`. Show storage usage from `navigator.storage.estimate()`. Let users delete scans or disable "keep originals". Call `navigator.storage.persist()`. |
| G | `TransactionInactiveError` on save | Code `await`ed non-IDB work (image encode) inside an open transaction | Encode first, then open one short transaction (doc 3). |
| H | Old UI keeps showing after a deploy | Stale cache or (if used) a stale **Service Worker** | Keep the app shell at `max-age=0, must-revalidate`. Version vendor paths. If there is a Service Worker, use update prompts. |
| I | Library suddenly empty | Data evicted (best-effort storage under disk pressure, or Safari's 7-day rule), Incognito session ended, user cleared data, or a **different origin** (Deploy Preview URL vs production) | `navigator.storage.persist()`. An export/backup button. Explain origins in the README. |

## 5.2 User fix-it guide (Chrome)

Open DevTools: **F12**, or **Ctrl+Shift+I** (Windows/Linux), or **Cmd+Option+I** (Mac), or right-click → *Inspect*.

### Step 0: Close other tabs, then hard-reload

Close every other tab or window of the scanner (this fixes **blocked upgrades**, case D). With DevTools open, right-click the reload button → **Empty Cache and Hard Reload** (fixes stale files, case H).

### Step 1: Look at the IndexedDB data (Application panel)

1. Open the **Application** tab.
2. In the left sidebar, expand **Storage → IndexedDB**. You will see `docscanner - https://<your-site>`: the database name, then the origin that owns it.
3. Click the database to see its **version**. Expand it to see the object stores (`scans`, `images`, `settings`, `history`) and their indexes.
4. Click a store to see its key/value rows, **Total entries**, and **Key generator value** (for `history`, which uses autoIncrement). Click a value cell to expand it. Click an index (for example `createdAt`) to view rows sorted by it.
5. The view **does not update live**. Use **Refresh** (store view) or **Refresh database** (database view).

DevTools can't edit IndexedDB values directly. To change data, run JavaScript in the **Console** or a **Snippet** (Sources → Snippets). DevTools runs code in the page's context.

### Step 2: Delete broken data (smallest fix first)

- **One bad scan:** select the row in the store, then press **Delete** or click **Delete Selected**. Delete the matching rows in `scans` *and* `images` (same id / scanId).
- **A whole store** (for example reset settings): open the store → **Clear object store**.
- **The whole database** (fixes corrupted or half-migrated schemas): click the database → **Delete database**. If it seems to do nothing, another tab still has it open. Close other tabs (Step 0) and retry.

### Step 3: Clear everything for the site (nuclear option)

**Application → Storage** (older Chrome versions call this pane **Clear storage**):

- The pane shows **usage vs quota** with a per-type breakdown. Use it to diagnose case F.
- Make sure **IndexedDB** is checked (also Cache storage, Service workers, Local storage, as needed).
- Click **Clear site data**. Then reload the page.

**Warning:** this deletes **every saved scan**. Export anything important first.

Also on this pane: **Simulate custom storage quota**. Developers can set a tiny quota to reproduce `QuotaExceededError` (case F).

### Step 4: If there is a Service Worker

Open **Application → Service workers**. Click **Unregister**, or tick **Update on reload** while debugging (case H).

## 5.3 Developer diagnostics

- **Console:** look for errors such as:
  - `TypeError: Failed to execute 'compile' on 'WebAssembly': Incorrect response MIME type` (wrong `.wasm` Content-Type; doc 4)
  - `CompileError: expected magic word 00 61 73 6d` (HTML served instead of Wasm, for example a 404 or a SPA redirect)
  - `Refused to compile or instantiate WebAssembly module because 'wasm-unsafe-eval'…` (CSP)
  - `RuntimeError: memory access out of bounds` / `abort(...)` / `Cannot enlarge memory arrays` (leak/OOM; case C)
  - `TransactionInactiveError`, `VersionError`, `QuotaExceededError`, `AbortError` (IndexedDB)
- **Network:** confirm the `opencv.js` status, `content-encoding`, `cache-control` and transfer size. Throttle to "Fast 4G" to test the loading UX.
- **Sources → Threads / Pause:** a running worker appears as a separate thread. Pause it to see where it is stuck (for example inside a long `warpPerspective` on a giant image).
- **Performance panel:** record a scan. Long main-thread tasks mean OpenCV accidentally runs on the main thread.
- **Memory panel / Chrome Task Manager** (Shift+Esc, or ⋮ → More tools → Task manager): watch the tab's and the worker's memory across 20 repeated scans. A steady climb means a Mat leak. You can also **End process** for a frozen tab.
- **Console snippets** for quick checks:

  ```js
  // Which databases exist and their versions
  await indexedDB.databases();
  // Storage usage vs quota
  await navigator.storage.estimate();
  // Is storage persistent?
  await navigator.storage.persisted();
  // Delete the app DB from code (blocked while other tabs hold it open)
  indexedDB.deleteDatabase('docscanner').onblocked = () => console.warn('close other tabs');
  ```

## 5.4 Build an in-app "Repair" screen

So users don't need DevTools, add a Settings → *Troubleshooting* section:

- Show: engine status (loading / ready / failed + error), DB version, number of scans, storage `usage / quota`, persisted yes/no.
- Buttons:
  - **Restart scanner engine** (`worker.terminate()` + respawn)
  - **Export all scans** (zip or individual downloads)
  - **Reset settings** (clear the `settings` store)
  - **Delete all data** (close the DB, `indexedDB.deleteDatabase('docscanner')`, handle `onblocked` with "close other tabs", then reload)
- Surface the `db-blocked`, `db-outdated` and `db-closed` events from doc 3 as clear banners rather than silent failures.

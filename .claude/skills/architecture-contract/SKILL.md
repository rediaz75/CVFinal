---
name: architecture-contract
description: "The binding architecture of the scanner: main thread UI, classic Web Worker running OpenCV.js, IndexedDB via db.js, static files on Netlify. Use whenever a change touches module boundaries, message formats, file layout or the fixed decisions."
metadata:
  roster-id: S02
  owner: orchestrator
  shared-by: [orchestrator]
---
# Architecture contract

**Fixed decisions: browser-only, static site on Netlify, no servers, no API keys; OpenCV.js (WebAssembly) in a Web Worker; IndexedDB for the library.**

## Layout (publish directory = repo root or `dist/`)
```
index.html  app.js  ui/*.js  styles/*.css
scanner.worker.js            classic worker, importScripts('/vendor/opencv-<ver>/opencv.js')
scanner-client.js            ScannerClient: detect(), scan(), restart(), ready events
cv/pipeline.js               pure functions detectPage(cv, mat), warpAndClean(cv, mat, corners, params)
db.js                        openDB, saveScan, listScans, getScan, deleteScan, settings, history
vendor/opencv-<ver>/opencv.js   pinned, never edited
_headers  netlify.toml
```

## Boundaries
- **Main thread:** UI, camera, corner editor, IndexedDB. **Never calls `cv.*`**, except optional debug `imshow`.
- **Worker:** all OpenCV. Input is Blob/ImageBitmap. Output is Blobs + corners. Every Mat is deleted before replying.
- **Message protocol:** `{id, type:'detect'|'scan', blob, corners?, params?}`. Replies are `{id, ok:true, ...}` / `{id, ok:false, error}`, plus a one-time `{type:'ready'}`.
- **db.js** owns every IndexedDB call. UI code never opens transactions itself. DB events: `db-blocked`, `db-outdated`, `db-closed`.
- No network requests except same-origin static files. No third-party runtime CDNs. No analytics.

## Changing the contract
Only the orchestrator approves a change. Record it in `docs/decisions.md` (date, change, reason, affected agents), then notify every affected agent in the next delegation.

Reference: `docs/README.md`, `docs/02-webassembly-memory-workers.md`, `docs/03-indexeddb-storage.md`.

---
name: web-worker-protocol
description: "Run OpenCV.js in a classic Web Worker with a request/response protocol (ids, timeouts, restart on hang or abort, transferables) so the UI never freezes. Use when writing scanner.worker.js, ScannerClient, or any code that talks to the worker."
metadata:
  roster-id: S19
  owner: wasm-expert
  shared-by: [wasm-expert, frontend-engineer]
---
# Web Worker & message protocol

Full code: `docs/02-webassembly-memory-workers.md` §2.3.

## Worker (`scanner.worker.js`, classic)
```js
importScripts('/vendor/opencv-<ver>/opencv.js');
const cvReady = getCv().then(c => (postMessage({ type: 'ready' }), c));
self.onmessage = async ({ data: { id, type, ...p } }) => {
  try { const cv = await cvReady; postMessage({ id, ok: true, ...(await handlers[type](cv, p)) }); }
  catch (e) { postMessage({ id, ok: false, error: String(e?.message || e) }); }
};
```
- Handlers: `detect({blob|bitmap})` → `{corners|null}`; `scan({blob, corners, params})` → `{scanBlob, thumbBlob, width, height}`.
- Every handler deletes all its Mats (`mat-memory-discipline`) before returning.
- Process **one job at a time**. For live preview, drop stale `detect` jobs (latest frame wins).

## Client (`scanner-client.js`)
- `ready` promise with a 30 s timeout.
- `call(msg, timeoutMs)`: a unique id, a pending map, and a per-call timeout.
- On a timeout, `worker.onerror`, or an `abort`/`RuntimeError` message: `terminate()`, reject all pending calls with a clear error, and respawn. The UI offers **Try again**.
- Expose `onStatus(cb)`: `loading | ready | busy | restarting | failed`.

## Transfer
- Send Blobs (cheap) or `ImageBitmap` with a transfer list.
- Results come back as Blobs, ready for IndexedDB.
- Never post huge `ImageData` without transferring `.data.buffer`.

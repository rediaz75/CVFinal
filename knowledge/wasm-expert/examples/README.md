# WebAssembly and worker worked examples (all run and verified)

Run from the repo root (example 03 needs `bash knowledge/_tools/get-opencv.sh` once):

```bash
node knowledge/wasm-expert/examples/make-add-wasm.js
```

```bash
node knowledge/wasm-expert/examples/01-memory-grow-detach/run.js
```

```bash
node knowledge/wasm-expert/examples/02-streaming-mime/run.js
```

```bash
node knowledge/wasm-expert/examples/03-worker-client-timeout/run.js
```

| Example | Shows | Verified output (2026-12-04, headless Chromium) |
|---|---|---|
| `make-add-wasm.js` → `add.wasm` | A 53-byte module assembled by hand (exports `add` and a 1–10 page `mem`) | `WebAssembly.validate` → true |
| `01-memory-grow-detach` | Module/Instance exports, `Memory.grow` returns the old page count, old `ArrayBuffer` views detach (even on `grow(0)`), RangeError past max, no shrink | all 9 checks pass |
| `02-streaming-mime` | `instantiateStreaming` works with `application/wasm`; with `text/plain` it rejects with **"TypeError: Failed to execute 'compile' on 'WebAssembly': Incorrect response MIME type. Expected 'application/wasm'."**; ArrayBuffer fallback works | all 3 checks pass |
| `03-worker-client-timeout` | Classic worker `importScripts(opencv.js)` (reports version 4.12.0), `{id,type,payload}` protocol, transfer of an ArrayBuffer (sender length → 0), a hung job times out after 3 s while the main thread keeps ticking, `terminate()` + lazy respawn | all 7 checks pass |

What "good" looks like:
- One `Map` of pending requests keyed by id; every request has a timer; a timeout rejects **all** pending requests
  and terminates the worker (a stuck synchronous Wasm call cannot be cancelled any other way).
- The worker reports `ready` only after `cv` is usable, and every reply carries `ok` plus `result` or `{name, message}`.
- Buffers are transferred, not copied, and the sender does not touch them afterwards.

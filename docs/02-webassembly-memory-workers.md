# 2. WebAssembly, `cv.Mat` Memory, and Web Workers

Sources: [webassembly.org](https://webassembly.org/), [MDN WebAssembly concepts](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts), [MDN `Memory.grow()`](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/grow), [OpenCV.js usage note on `delete`](https://docs.opencv.org/4.13.0/d0/d84/tutorial_js_usage.html), [Emscripten embind memory management](https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management), [MDN Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).

## 2.1 Why WebAssembly makes OpenCV.js fast

- WebAssembly (Wasm) is a compact **binary instruction format** for a stack-based VM. It is designed as a portable compilation target for C/C++/Rust and runs at **near-native speed** alongside JavaScript (webassembly.org; MDN concepts).
- OpenCV is ~C++. **Emscripten** compiles it to Wasm. **embind** generates the JS bindings (`cv.Mat`, `cv.cvtColor`, …). So `cv.GaussianBlur` runs the same optimized C++ loops as desktop OpenCV, not a JS re-implementation.
- What makes it fast:
  - Wasm is pre-compiled, statically typed bytecode. Engines compile it to machine code quickly (streaming/tiered compilation), with no JS-style type speculation or de-optimization.
  - Image data lives in Wasm **linear memory**: one big `ArrayBuffer`. Pixel loops are tight, typed memory accesses with no GC objects per pixel.
  - Some builds also enable **SIMD** (and optionally **threads**). Threads need `SharedArrayBuffer` and therefore cross-origin isolation (COOP/COEP headers); see doc 4. The standard docs build is single-threaded **(verify the build flavour we ship)**.
- Cost: the module must be downloaded (~2.5–3.5 MB compressed; doc 4) and compiled once per page load. Load it **once** in a long-lived worker and reuse it for every scan.

## 2.2 Memory model: why every `cv.Mat` must be deleted

- Pixel buffers of a `cv.Mat` are allocated by C++ `malloc` **inside the Wasm linear memory** (the "Emscripten heap"). The JS `cv.Mat` object is only a small handle pointing into it.
- The JS garbage collector can free the handle but **knows nothing about the C++ allocation**, so the pixels are never freed automatically. OpenCV.js docs: *"You have to call delete method of cv.Mat to free memory allocated in Emscripten's heap."*
- Wasm memory **can only grow, never shrink** (`WebAssembly.Memory.grow()` adds 64 KiB pages; there is no shrink). Growing also **detaches** the old `ArrayBuffer`, so any `mat.data` views you kept become invalid. Copy data out (`new Uint8ClampedArray(mat.data)`) before doing more OpenCV work.
- Build limits observed: the 4.12 npm build sets a **max heap of 1 GiB**. The 5.0 build allows up to ~2 GiB. If leaks push it to the limit, allocation fails. Emscripten then aborts ("Cannot enlarge memory" / `RuntimeError`) and **the module is dead until reload** (doc 5).
- Scale of the problem: a 12 MP phone photo as RGBA is 4000×3000×4 ≈ **48 MB per Mat**. A pipeline with 6 intermediate full-size Mats that leaks them all loses ~300 MB **per scan**. That is a crash after only a few scans.

### What must be deleted

| Object | Delete? |
|---|---|
| `new cv.Mat()`, `cv.imread()`, `cv.matFromImageData()`, `cv.matFromArray()`, `cv.getPerspectiveTransform()` result, `cv.getStructuringElement()` result, `mat.clone()`, `mat.roi()` | **Yes** |
| `new cv.MatVector()` (contours) | **Yes** |
| `contours.get(i)` | **Yes**. It returns a new Mat handle each call. |
| `cv.Size`, `cv.Point`, `cv.Scalar`, `cv.Rect` | No (plain value objects) |

### Patterns

```js
// 1) try/finally with a tracker (works in every build)
function withMats(fn) {
  const mats = [];
  const track = (m) => (mats.push(m), m);
  try { return fn(track); } finally { for (const m of mats) if (!m.isDeleted()) m.delete(); }
}

// 2) Explicit resource management (`using`). The 5.0 npm build defines
//    cv.Mat.prototype[Symbol.dispose] = delete. The 4.12 build does NOT. (verify for 4.13 + target browsers)
{
  using gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
} // gray.delete() called automatically
```

### Leak check during development

Run the same scan 20× and watch the heap (`cv.HEAP8?.length` or the Wasm memory size in DevTools → Memory). It should plateau, not climb. Add a dev-only counter around `new cv.Mat` and `delete` if needed.

## 2.3 Run the heavy work in a Web Worker

**Why:** OpenCV calls are synchronous. A full-res warp + adaptive threshold on a 12 MP image can take hundreds of ms to seconds on a phone. On the main thread that **freezes** scrolling, clicks and the webcam preview. A worker runs on its own thread; the UI only exchanges messages with it.

### Classic worker + `importScripts`

`opencv.js` is a UMD script, not an ES module. `importScripts()` exists **only in classic workers**, so create the worker without `{type:'module'}`:

```js
// main.js
const worker = new Worker('/scanner.worker.js'); // classic worker
```

```js
// scanner.worker.js
importScripts('/vendor/opencv-4.13.0/opencv.js');   // sets self.cv (UMD root = self)
let cvReady = (async () => {
  let c = self.cv;
  if (c instanceof Promise) c = await c;
  if (!c.Mat) await new Promise((r) => (c.onRuntimeInitialized = r));
  self.cv = c;
  postMessage({ type: 'ready' });
  return c;
})();

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    const cv = await cvReady;
    if (type === 'detect') {
      const src = await blobToMat(cv, data.blob);               // see doc 1
      try { postMessage({ id, ok: true, corners: detectPage(cv, src) }); }
      finally { src.delete(); }
    } else if (type === 'scan') {
      const src = await blobToMat(cv, data.blob);
      let out;
      try {
        out = warpAndClean(cv, src, data.corners, data.params);
        const scanBlob = await matToBlob(cv, out, 'image/png');
        const thumbBlob = await matToBlob(cv, out, 'image/webp', 320); // downscaled
        postMessage({ id, ok: true, scanBlob, thumbBlob, width: out.cols, height: out.rows });
      } finally { src.delete(); out?.delete(); }
    }
  } catch (err) {
    postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
```

### Main-thread client with timeouts and restart

```js
class ScannerClient {
  constructor(url) { this.url = url; this.seq = 0; this.pending = new Map(); this.spawn(); }
  spawn() {
    this.w = new Worker(this.url);
    this.ready = new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('OpenCV load timeout')), 30000);
      this.w.addEventListener('message', (e) => { if (e.data.type === 'ready') { clearTimeout(t); res(); } });
    });
    this.w.onmessage = ({ data }) => {
      const p = this.pending.get(data.id); if (!p) return;
      this.pending.delete(data.id); clearTimeout(p.t);
      data.ok ? p.res(data) : p.rej(new Error(data.error));
    };
    this.w.onerror = (e) => this.restart(e.message || 'worker error');
  }
  call(msg, timeoutMs = 20000) {
    const id = ++this.seq;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.restart('timeout'); }, timeoutMs);
      this.pending.set(id, { res, rej, t });
      this.w.postMessage({ ...msg, id });
    });
  }
  restart(reason) {                       // a stuck or OOM-dead worker is unrecoverable: kill + respawn
    this.w.terminate();
    for (const [, p] of this.pending) { clearTimeout(p.t); p.rej(new Error(`scanner restarted: ${reason}`)); }
    this.pending.clear();
    this.spawn();
  }
}
```

### Data transfer

- **Blob** and **File** are structured-cloneable and cheap to post, because the browser shares the underlying data.
- **ImageBitmap** and **ArrayBuffer** are **transferable**: `postMessage(msg, [bitmap])` moves them with no copy.
- Do **not** post `ImageData` of a 12 MP image without transferring its buffer (`[imgData.data.buffer]`). Otherwise it is copied (48 MB).
- In the worker, use `createImageBitmap(blob)` to decode (EXIF-aware with `imageOrientation: 'from-image'`) and `OffscreenCanvas` (`getContext('2d')`, `convertToBlob()`) to get and produce pixels. Both are available in workers in current Chrome, Edge, Firefox and Safari **(verify minimum versions for the target audience)**.
- The worker returns encoded **Blobs**, ready to store in IndexedDB (doc 3) and display with `URL.createObjectURL(blob)`. Revoke the URL when the thumbnail leaves the screen.

### Other tips

- Keep **one** worker alive for the whole session. Loading and compiling opencv.js is the expensive part.
- Serialize jobs (one at a time) to bound peak memory. Drop or replace queued "detect" jobs from the live webcam preview if a newer frame arrives.
- For a live webcam overlay, run `detect` on a small frame (~640 px) at most a few times per second. Run `scan` on the full-res capture only when the user taps the shutter.
- If the worker reports an Emscripten abort / `RuntimeError`, treat it as fatal. `restart()` it, because the Wasm instance can't be trusted after an abort.

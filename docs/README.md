# Smart Document Scanner: Research Docs

Background research for a **browser-only Smart Document Scanner**:

1. The user uploads a photo of a receipt or page, or takes one with the webcam.
2. The app finds the page edges with OpenCV.js (OpenCV compiled to WebAssembly).
3. It flattens the page with a perspective warp.
4. It cleans the page up into a crisp black-and-white scan.
5. It saves every scan to a library in IndexedDB, so the library is still there after a refresh.
6. It is deployed as a **static site on Netlify**. There is no server code.

These docs are written as context for the team of agents that will build the app. Each file covers one topic. Each file gives the key facts, concrete code patterns and decisions, and links to the official source it is based on.

## Index

| # | File | Covers |
|---|------|--------|
| 1 | [01-opencv-js-pipeline.md](01-opencv-js-pipeline.md) | Loading `opencv.js` and knowing when it is ready, every OpenCV.js function the scanner needs (`imread`, `cvtColor`, `GaussianBlur`, `Canny`, `findContours`, `approxPolyDP`, `getPerspectiveTransform`, `warpPerspective`, `adaptiveThreshold`, `imshow`), and the full detect → warp → clean pipeline with parameters |
| 2 | [02-webassembly-memory-workers.md](02-webassembly-memory-workers.md) | Why WebAssembly makes OpenCV.js fast, the WASM heap, why **every `cv.Mat` must be `.delete()`d**, and running the heavy work in a **Web Worker** so the page never freezes |
| 3 | [03-indexeddb-storage.md](03-indexeddb-storage.md) | Storing scans (image Blobs), settings and history in IndexedDB: schema, versions and migrations, transactions, `blocked`/`versionchange`, quotas, eviction, `navigator.storage.persist()` |
| 4 | [04-netlify-deployment.md](04-netlify-deployment.md) | Serving `opencv.js` (and any `.wasm`) from Netlify: measured file sizes, the 10 MB per-file risk, MIME types, `_headers` and `netlify.toml`, caching, compression, CSP, HTTPS for the webcam |
| 5 | [05-troubleshooting-hangs-devtools.md](05-troubleshooting-hangs-devtools.md) | Why the app can hang (stuck worker, blocked DB upgrade, memory, quota, stale cache) and how a **user** fixes it in Chrome DevTools (Application panel → IndexedDB / Storage → Clear site data) |
| — | [expert-roster.md](expert-roster.md) | The team of expert agents (roles, one-line jobs, skills and who shares them, handoffs, build order) |

## Key facts (TL;DR)

- **Readiness:** in OpenCV.js 4.13 the global `cv` can be a **Promise**. Unwrap it before use: `cv = (cv instanceof Promise) ? await cv : cv;`. The tutorial also shows `Module.onRuntimeInitialized`. Use the robust loader in doc 1, which handles both cases.
- **`cv.imread` / `cv.imshow` need DOM elements** (`<img>`/`<canvas>`), so they **do not work inside a Web Worker**. In the worker, use `cv.matFromImageData(imageData)` to read and `new ImageData(new Uint8ClampedArray(mat.data), cols, rows)` to write. Keep `imread`/`imshow` for main-thread previews and debugging only.
- **Memory:** every `cv.Mat`, `cv.MatVector`, and every Mat returned by `contours.get(i)` lives on the Emscripten/WASM heap. The JS garbage collector does **not** free it. Always use `try/finally { m.delete() }`. WASM memory can grow but **never shrinks**.
- **Worker:** `opencv.js` is a UMD script, not an ES module. Load it with `importScripts()` in a **classic** worker (`new Worker(url)`, not `{type:'module'}`).
- **Measured sizes** (npm `@techstark/opencv-js` builds of the official OpenCV.js, WASM embedded as base64 in one `.js` file):
  - 4.12.0: **10.9 MB** raw, 3.5 MB gzip, 2.5 MB brotli
  - 5.0.0: **13.3 MB** raw, 3.75 MB gzip, 2.7 MB brotli
- **Netlify:** Netlify support staff say files **over 10 MB "are not well-supported by our CDN and may fail to upload"**. The stock build is just over that line. Test the deploy early, and see doc 4 for the fallback plan (custom build with only the modules we need).
- **Netlify caching:** by default the browser gets `Cache-Control: public, max-age=0, must-revalidate`, so it revalidates `opencv.js` on every visit. Serve it from a **versioned path** with `Cache-Control: public, max-age=31536000, immutable` in `_headers`.
- **IndexedDB:** store Blobs directly; they are structured-cloneable. Keep metadata and thumbnails in a separate store from full-size images so the library list loads fast. Every open connection must handle `onversionchange` by calling `db.close()`, or schema upgrades will be **blocked** by other tabs.
- **No `await` on non-IDB work inside a transaction.** Encode the Blobs first, then open the transaction. Otherwise you get `TransactionInactiveError`.
- **User-side recovery:** Chrome DevTools → **Application** → **IndexedDB** → select the DB → **Delete database**. Or **Application** → **Storage** → **Clear site data**. Close other tabs of the app first.

## Recommended architecture (summary)

```
index.html ── main thread (UI only)
   │  file input / getUserMedia webcam → Blob
   │  postMessage({id, type:'scan', blob, params})        ▲ {id, ok, corners, scanBlob, thumbBlob}
   ▼                                                       │
scanner.worker.js (classic worker)
   importScripts('/vendor/opencv-4.x.y/opencv.js') → await cv
   createImageBitmap(blob) → OffscreenCanvas → ImageData → cv.matFromImageData
   gray → GaussianBlur → Canny → (dilate) → findContours → approxPolyDP (4 pts)
   → order corners → getPerspectiveTransform → warpPerspective
   → cvtColor gray → adaptiveThreshold → ImageData → OffscreenCanvas.convertToBlob
   all Mats deleted in finally{}
   ▼
db.js (main thread) ── IndexedDB "docscanner" v1
   stores: scans (metadata + thumb), images (full Blobs), settings, history
```

## Sources read

- OpenCV.js tutorials (4.13.0): [root](https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html), [Using OpenCV.js](https://docs.opencv.org/4.13.0/d0/d84/tutorial_js_usage.html), [Getting Started with Images](https://docs.opencv.org/4.13.0/df/d24/tutorial_js_image_display.html), [Smoothing](https://docs.opencv.org/4.13.0/dd/d6a/tutorial_js_filtering.html), [Canny](https://docs.opencv.org/4.13.0/d7/de1/tutorial_js_canny.html), [Contours: Getting Started](https://docs.opencv.org/4.13.0/d5/daa/tutorial_js_contours_begin.html), [Contour Features](https://docs.opencv.org/4.13.0/dc/dcf/tutorial_js_contour_features.html), [Geometric Transformations](https://docs.opencv.org/4.13.0/dd/d52/tutorial_js_geometric_transformations.html), [Thresholding](https://docs.opencv.org/4.13.0/d7/dd0/tutorial_js_thresholding.html)
- WebAssembly: [webassembly.org](https://webassembly.org/), [MDN WebAssembly concepts](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts), [MDN Memory.grow](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/grow), [MDN instantiateStreaming](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static), [Emscripten embind memory management](https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management)
- IndexedDB: [MDN IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), [MDN Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB), [MDN Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Chrome DevTools: [View and change IndexedDB data](https://developer.chrome.com/docs/devtools/storage/indexeddb)
- Netlify: [Custom headers](https://docs.netlify.com/manage/routing/headers/), [Caching overview](https://docs.netlify.com/build/caching/caching-overview/), [support forum: files over 10 MB](https://answers.netlify.com/t/deploy-stage-takes-a-long-time-throws-an-error-but-then-works-anyway/84372)
- Measured locally: the `@techstark/opencv-js` npm packages 4.12.0-release.1 and 5.0.0-release.1 (an npm redistribution of the official OpenCV.js build). The `docs.opencv.org/4.13.0/opencv.js` file itself could not be downloaded from the research environment, so measure it again before you ship.

> **Confidence notes.** Statements quoted from the official docs are marked with links. Items marked **(verify)** are engineering inferences or depend on the exact build or browser version. The build team should confirm them with a quick test.

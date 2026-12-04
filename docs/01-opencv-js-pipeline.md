# 1. OpenCV.js: Loading and the Scanner Pipeline

Sources: [OpenCV.js tutorials 4.13.0](https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html). Details are on the per-function pages linked below.

## 1.1 Getting `opencv.js`

From [Using OpenCV.js](https://docs.opencv.org/4.13.0/d0/d84/tutorial_js_usage.html), there are three ways to get the file:

- Download `opencv.js` from `opencv-{VERSION}-docs.zip` in each [GitHub release](https://github.com/opencv/opencv/releases).
- Use the prebuilt script at `https://docs.opencv.org/{VERSION}/opencv.js`. For example, `https://docs.opencv.org/4.13.0/opencv.js`. `4.x` is the latest build.
- Build your own copy ([Build OpenCV.js](https://docs.opencv.org/4.13.0/d4/da1/tutorial_js_setup.html)). This lets you strip modules to reduce the file size; see doc 4.

The docs build is a **single file**: the WebAssembly binary is embedded as base64 inside the `.js` file, so there is no separate `.wasm` to serve. I confirmed this on the npm redistributions 4.12.0 and 5.0.0, which are one ~11–13 MB line of JS with the WASM inlined.

**Decision:** self-host a **pinned** version inside the site, for example `/vendor/opencv-4.13.0/opencv.js`. Do not hot-link `docs.opencv.org` at runtime. That keeps the app "100% in the browser from our own origin", avoids depending on a third party, and lets us set long-lived cache headers (doc 4).

## 1.2 Loading it and knowing when it is ready

The official tutorial shows two mechanisms. Both matter in 4.13.

**(a) Async script tag + Emscripten `Module.onRuntimeInitialized`** (from the tutorial's final `index.html`):

```html
<script>
  var Module = {
    onRuntimeInitialized() { document.getElementById('status').textContent = 'OpenCV.js is ready.'; }
  };
</script>
<script async src="opencv.js"></script>
```

**(b) `cv` may be a Promise.** Quoting the tutorial: *"The promise-typed `cv` object should be unwrapped with `await`"*:

```js
cv = (cv instanceof Promise) ? await cv : cv;
let mat = cv.imread(imgElement);
```

Why both: newer builds (Emscripten `MODULARIZE`) return a Promise from the factory. In the 4.12/5.0 npm builds, the factory ends with `moduleRtn = new Promise(...)` when the runtime is not yet initialized. In those builds the UMD wrapper declares its own local `var Module = {}`, so a global `Module.onRuntimeInitialized` **may be ignored** **(verify)** against the exact file we ship. Old 3.x/early-4.x builds instead returned a "thenable" Module object; `await` on it could loop forever.

**Robust loader (use this in the worker and on the main thread):**

```js
// Works whether `cv` is a Promise, an already-ready module, or an old-style module object.
async function getCv(globalObj = self) {
  let c = globalObj.cv;
  if (!c) throw new Error('opencv.js not loaded');
  if (c instanceof Promise) c = await c;               // 4.13+/5.x builds
  if (!c.Mat) {                                         // old builds: wait for the runtime
    await new Promise((res) => { c.onRuntimeInitialized = res; });
  }
  globalObj.cv = c;
  return c;
}
```

Add a **timeout** (for example 30 s) around `getCv()`. Show "Loading scanner engine… (X MB)" in the UI. On timeout, show a retry button instead of hanging (see doc 5).

## 1.3 Reading and showing images

From [Getting Started with Images](https://docs.opencv.org/4.13.0/df/d24/tutorial_js_image_display.html):

- `cv.imread(imageSource)` takes an **`<img>` or `<canvas>` element (or its id)** and returns a Mat in **RGBA** order (`CV_8UC4`). This differs from desktop OpenCV, which uses BGR.
- `cv.imshow(canvasSource, mat)` draws a Mat to a canvas. It scales by depth: 8U as-is, 16U/32S ÷256, 32F ×255.
- Under the hood both use `ImageData`:
  - `cv.matFromImageData(imgData)` converts canvas pixels into a Mat (CV_8UC4).
  - `new ImageData(new Uint8ClampedArray(dst.data), dst.cols, dst.rows)` converts a Mat back to pixels. `dst` must be RGBA first, so call `cv.cvtColor(dst, dst, cv.COLOR_GRAY2RGBA)`.

**Worker implication:** `imread`/`imshow` look up DOM elements (`document.getElementById` is in the build). **Inside a Web Worker there is no DOM**, so use the `ImageData` path:

```js
// worker: Blob -> Mat
const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); // honour EXIF rotation
const oc = new OffscreenCanvas(bmp.width, bmp.height);
const ctx = oc.getContext('2d', { willReadFrequently: true });
ctx.drawImage(bmp, 0, 0); bmp.close();
const src = cv.matFromImageData(ctx.getImageData(0, 0, oc.width, oc.height)); // CV_8UC4

// worker: Mat (gray/bw) -> PNG Blob
const rgba = new cv.Mat(); cv.cvtColor(bw, rgba, cv.COLOR_GRAY2RGBA);
const out = new OffscreenCanvas(rgba.cols, rgba.rows);
out.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.data), rgba.cols, rgba.rows), 0, 0);
const pngBlob = await out.convertToBlob({ type: 'image/png' });
rgba.delete();
```

`new Uint8ClampedArray(mat.data)` **copies** the pixels out of the WASM heap. That copy is required: the view into the heap is invalidated when the heap grows or the Mat is deleted.

## 1.4 Functions the scanner needs

| Step | Function (OpenCV.js signature) | Notes for this app |
|---|---|---|
| Read | `cv.imread(el)` / `cv.matFromImageData(imgData)` | Returns RGBA `CV_8UC4`. Use `matFromImageData` in the worker. |
| Grayscale | `cv.cvtColor(src, dst, cv.COLOR_RGBA2GRAY)` | Input is RGBA, **not** BGR. |
| Resize (speed) | `cv.resize(src, dst, dsize, fx, fy, cv.INTER_AREA)` | Docs: `INTER_AREA` is preferred for shrinking. Detect edges on a ~1000 px copy. |
| Denoise | `cv.GaussianBlur(src, dst, ksize, sigmaX, sigmaY=0, borderType)` | `new cv.Size(5,5)`, `sigmaX=0` (computed from ksize). The docs recommend specifying ksize, sigmaX and sigmaY explicitly. |
| Edges | `cv.Canny(image, edges, threshold1, threshold2, apertureSize=3, L2gradient=false)` | Hysteresis thresholds. A good start is 75/200, or derive them from the median intensity (below). Output is 8-bit, single channel. |
| Close gaps (optional) | `cv.dilate` / `cv.morphologyEx(..., cv.MORPH_CLOSE, kernel)` | Joins broken page edges before contour search. |
| Contours | `cv.findContours(image, contours /*MatVector*/, hierarchy /*Mat*/, mode, method)` | Input must be binary, with the object **white** on black. `cv.RETR_EXTERNAL` (or `RETR_LIST`) with `cv.CHAIN_APPROX_SIMPLE`. Source is not modified (since 3.2). |
| Area / perimeter | `cv.contourArea(cnt)`, `cv.arcLength(cnt, true)` | Rank candidates by area. Perimeter sets the epsilon. |
| Polygon | `cv.approxPolyDP(curve, approxCurve, epsilon, closed)` | Douglas-Peucker. `epsilon = 0.02 * perimeter`. A page has `approx.rows === 4`. |
| Sanity | `cv.isContourConvex(approx)` | Reject concave quads. |
| Fallback | `cv.minAreaRect(points)` / `cv.boxPoints` **(verify binding)** | Used when no clean 4-point contour is found. |
| Transform | `cv.getPerspectiveTransform(src, dst)` | `src`/`dst` = 4 points each, `cv.matFromArray(4, 1, cv.CV_32FC2, [...])`. Docs: no 3 of the 4 points may be collinear. Returns a 3×3 `CV_64FC1`. |
| Warp | `cv.warpPerspective(src, dst, M, dsize, flags=cv.INTER_LINEAR, borderMode=cv.BORDER_CONSTANT, borderValue=new cv.Scalar())` | `dsize` = the computed page width/height. |
| B/W cleanup | `cv.adaptiveThreshold(src, dst, maxValue, adaptiveMethod, thresholdType, blockSize, C)` | Source must be **8-bit single-channel**. `cv.ADAPTIVE_THRESH_GAUSSIAN_C`, `cv.THRESH_BINARY`, `blockSize` odd (for example 15–31), `C` ≈ 5–15. Handles uneven lighting, unlike a global `cv.threshold`. |
| Alt cleanup | `cv.threshold(src, dst, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU)` | Global Otsu threshold. Good for evenly lit pages. Single channel only. |
| Speckle removal (optional) | `cv.medianBlur(src, dst, 3)` | Docs: very effective on salt-and-pepper noise. |
| Show | `cv.imshow(canvas, mat)` | Main thread only. |

`cv.Size`, `cv.Point` and `cv.Scalar` are small value objects. **Mats, MatVectors and Mats from `contours.get(i)` must be deleted** (doc 2).

## 1.5 Reference pipeline (worker side)

```js
function detectPage(cv, src /* RGBA full-res Mat */) {
  const keep = [];                                  // everything here gets deleted in finally
  const track = (m) => (keep.push(m), m);
  try {
    // 1) work on a small copy for speed
    const scale = Math.min(1, 1000 / Math.max(src.cols, src.rows));
    const small = track(new cv.Mat());
    cv.resize(src, small, new cv.Size(0, 0), scale, scale, cv.INTER_AREA);

    const gray = track(new cv.Mat());
    cv.cvtColor(small, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);

    const edges = track(new cv.Mat());
    cv.Canny(gray, edges, 75, 200);
    const kernel = track(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3)));
    cv.dilate(edges, edges, kernel);

    const contours = track(new cv.MatVector());
    const hierarchy = track(new cv.Mat());
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

    // 2) biggest convex quadrilateral that covers a reasonable part of the frame
    const minArea = 0.2 * small.cols * small.rows;
    let best = null, bestArea = 0;
    for (let i = 0; i < contours.size(); i++) {
      const c = contours.get(i);                    // NEW Mat -> must delete
      try {
        const area = cv.contourArea(c);
        if (area < minArea || area <= bestArea) continue;
        const approx = new cv.Mat();
        cv.approxPolyDP(c, approx, 0.02 * cv.arcLength(c, true), true);
        if (approx.rows === 4 && cv.isContourConvex(approx)) {
          best?.delete(); best = approx; bestArea = area;
        } else approx.delete();
      } finally { c.delete(); }
    }
    if (!best) return null;                         // UI falls back to full frame + manual corners
    const pts = [];
    for (let i = 0; i < 4; i++) pts.push({ x: best.data32S[i * 2] / scale, y: best.data32S[i * 2 + 1] / scale });
    best.delete();
    return orderCorners(pts);                       // in FULL-RES coordinates
  } finally {
    keep.forEach((m) => m.delete());
  }
}

// tl = min(x+y), br = max(x+y), tr = min(y-x), bl = max(y-x)
function orderCorners(p) {
  const s = (q) => q.x + q.y, d = (q) => q.y - q.x;
  const by = (f, max) => p.reduce((a, b) => ((max ? f(b) > f(a) : f(b) < f(a)) ? b : a));
  return { tl: by(s, false), tr: by(d, false), br: by(s, true), bl: by(d, true) };
}

function warpAndClean(cv, src, { tl, tr, br, bl }, { blockSize = 21, C = 10, mode = 'bw' } = {}) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const W = Math.round(Math.max(dist(tl, tr), dist(bl, br)));
  const H = Math.round(Math.max(dist(tl, bl), dist(tr, br)));
  const keep = []; const track = (m) => (keep.push(m), m);
  try {
    const srcTri = track(cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y]));
    const dstTri = track(cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, W - 1, 0, W - 1, H - 1, 0, H - 1]));
    const M = track(cv.getPerspectiveTransform(srcTri, dstTri));
    const warped = track(new cv.Mat());
    cv.warpPerspective(src, warped, M, new cv.Size(W, H), cv.INTER_LINEAR, cv.BORDER_REPLICATE, new cv.Scalar());

    const gray = new cv.Mat();                       // returned to caller -> caller deletes
    cv.cvtColor(warped, gray, cv.COLOR_RGBA2GRAY);
    if (mode === 'gray') return gray;
    const bw = new cv.Mat();
    cv.adaptiveThreshold(gray, bw, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, blockSize, C);
    gray.delete();
    return bw;
  } finally { keep.forEach((m) => m.delete()); }
}
```

`approx.data32S` holds the points because contours are `CV_32SC2`. **(verify)** the typed-array accessor name in the shipped build; `data32S` is the standard OpenCV.js accessor.

## 1.6 Tuning notes

- **Detect small, warp big.** Run detection on a ~1000 px copy for speed, then scale the corners back and warp the **full-resolution** image so the text stays sharp.
- **Auto-Canny** (optional): `median` = median gray value; `lo = 0.66*median`, `hi = 1.33*median`. This is more robust than fixed 75/200 across lighting conditions.
- **Contrasting background.** Contour detection needs a page that differs from its background. Tell the user "place the page on a dark surface".
- **Always offer manual corner adjustment.** Show 4 draggable handles over the preview, prefilled with the detected corners, or the image corners if nothing was found. Re-run only `warpAndClean` when the user moves them.
- **Output modes:** `bw` (adaptive threshold), `gray`, `color` (warped only). Store the mode and the parameters with the scan so it can be re-rendered later.
- **adaptiveThreshold `blockSize`** must be odd and > 1. Scale it with page width, for example `≈ W/40 | 1`. Higher `C` gives a whiter background and thinner strokes.
- **Webcam:** `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` needs a **secure context** (HTTPS). Netlify provides HTTPS. To capture, draw the `<video>` frame onto a canvas, then `canvas.toBlob()` or `createImageBitmap(video)`, and send that to the worker. On phones, `<input type="file" accept="image/*" capture="environment">` is a simple alternative.

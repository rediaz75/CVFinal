---
name: opencv-js-api
description: "Correct use of the OpenCV.js API for document scanning: imread/matFromImageData, cvtColor, GaussianBlur, Canny, findContours, approxPolyDP, getPerspectiveTransform, warpPerspective, adaptiveThreshold, imshow. Use when writing or reviewing any cv.* code."
metadata:
  roster-id: S10
  owner: opencv-js-expert
  shared-by: [opencv-js-expert]
---
# OpenCV.js API for the scanner

Full reference: `docs/01-opencv-js-pipeline.md` (based on the OpenCV.js 4.13 tutorials).

## Readiness
`cv` may be a Promise (4.13+/5.x) or a module that fires `onRuntimeInitialized`. Always use:
```js
async function getCv(g = self) {
  let c = g.cv; if (c instanceof Promise) c = await c;
  if (!c.Mat) await new Promise(r => (c.onRuntimeInitialized = r));
  return (g.cv = c);
}
```

## Signatures we use
| Function | Call |
|---|---|
| read (worker) | `cv.matFromImageData(imageData)` → CV_8UC4 **RGBA** |
| read (main, debug) | `cv.imread(imgOrCanvas)`, needs the DOM, so **not in the worker** |
| gray | `cv.cvtColor(src, dst, cv.COLOR_RGBA2GRAY)` |
| shrink | `cv.resize(src, dst, new cv.Size(0,0), s, s, cv.INTER_AREA)` |
| blur | `cv.GaussianBlur(src, dst, new cv.Size(5,5), 0, 0, cv.BORDER_DEFAULT)` |
| edges | `cv.Canny(gray, edges, lo, hi)` (8-bit in, 8-bit 1-channel out) |
| close gaps | `cv.dilate(edges, edges, cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3,3)))` |
| contours | `cv.findContours(bin, contours /*MatVector*/, hierarchy /*Mat*/, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE)`. The object must be white on black. |
| measure | `cv.contourArea(c)`, `cv.arcLength(c, true)`, `cv.isContourConvex(approx)` |
| polygon | `cv.approxPolyDP(c, approx, 0.02 * peri, true)` → a page has `approx.rows === 4`. Points are in `approx.data32S`. |
| homography | `cv.getPerspectiveTransform(srcTri, dstTri)` with `cv.matFromArray(4,1,cv.CV_32FC2,[...])` |
| warp | `cv.warpPerspective(src, dst, M, new cv.Size(W,H), cv.INTER_LINEAR, cv.BORDER_REPLICATE, new cv.Scalar())` |
| B/W | `cv.adaptiveThreshold(gray, bw, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, blockSize /*odd*/, C)` |
| global B/W | `cv.threshold(gray, bw, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU)` |
| show (main, debug) | `cv.imshow(canvas, mat)` |
| write (worker) | `cvtColor(GRAY2RGBA)` → `new ImageData(new Uint8ClampedArray(m.data), m.cols, m.rows)` |

## Gotchas
- Channel order is RGBA, not BGR.
- `contours.get(i)` returns a **new Mat**: delete it (see `mat-memory-discipline`).
- `cv.Size`, `cv.Point` and `cv.Scalar` are value objects. Do not delete them.
- Copy `mat.data` before any further cv call. Heap growth detaches views.

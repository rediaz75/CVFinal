---
name: mat-memory-discipline
description: "Prevent OpenCV.js memory leaks: every cv.Mat, MatVector and contours.get(i) result lives on the WebAssembly heap and must be deleted. Use when writing, reviewing or testing any code that creates Mats."
metadata:
  roster-id: S14
  owner: wasm-expert
  shared-by: [wasm-expert, opencv-js-expert, qa-test-engineer]
---
# cv.Mat memory discipline

The JS GC cannot free Emscripten heap memory. The Wasm heap only **grows** (1 GiB cap in the 4.12 build, ~2 GiB in 5.0). A leaked 12 MP RGBA Mat costs ~48 MB, so after a few scans the module aborts. Details: `docs/02-webassembly-memory-workers.md`.

## Must delete
`new cv.Mat()`, `cv.imread`, `cv.matFromImageData`, `cv.matFromArray`, `getPerspectiveTransform` result, `getStructuringElement` result, `clone()`, `roi()`, `new cv.MatVector()`, **every `contours.get(i)`**.
## Don't delete
`cv.Size`, `cv.Point`, `cv.Scalar`, `cv.Rect` (value objects).

## Pattern (mandatory)
```js
function withMats(fn) {
  const mats = []; const track = m => (mats.push(m), m);
  try { return fn(track); }
  finally { for (const m of mats) if (!m.isDeleted()) m.delete(); }
}
```
- Functions that **return** a Mat transfer ownership to the caller. Document it in JSDoc (`@returns {cv.Mat} caller must delete`).
- In loops over contours, use `const c = contours.get(i); try {...} finally { c.delete(); }`.
- Copy pixels out (`new Uint8ClampedArray(m.data)`) before deleting, or before further cv calls.
- Optional, where the build defines `Symbol.dispose` (5.0 does, 4.12 does not): `using m = new cv.Mat();`.

## Leak test
Run the same scan 20× in the worker and record the heap size (`cv.HEAP8.length`, or `wasmMemory.buffer.byteLength` if exposed) after each run. Pass if the size is unchanged from run 3 to run 20. Add a dev-only counter that wraps the `cv.Mat` constructor and `delete` to find the culprit.

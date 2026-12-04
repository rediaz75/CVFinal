# cv.Mat, MatVector and delete()

**Sources:**
- "Basic Operations on Images" (4.13.0): https://docs.opencv.org/4.13.0/de/d06/tutorial_js_basic_ops.html
  (source: https://github.com/opencv/opencv/blob/4.x/doc/js_tutorials/js_core/js_basic_ops/js_basic_ops.markdown)
- "Getting Started with Images": https://docs.opencv.org/4.13.0/df/d24/tutorial_js_image_display.html
- Emscripten embind memory management: https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management

## Creating Mats (from the docs)

```js
let mat = new cv.Mat();                                   // empty
let mat = new cv.Mat(size, type);                         // e.g. new cv.Size(w,h), cv.CV_8UC4
let mat = new cv.Mat(rows, cols, type, new cv.Scalar());  // filled
let mat = cv.Mat.zeros(rows, cols, type);
let mat = cv.matFromArray(2, 2, cv.CV_8UC1, [1, 2, 3, 4]);
let mat = cv.matFromImageData(imgData);                   // ImageData -> CV_8UC4 Mat (works in a worker)
let dst = src.clone();  src.copyTo(dst, mask);  src.convertTo(dst, rtype);
```

Mat properties: `rows`, `cols`, `type()`, `channels()`, `size()`, `data` (a typed view on the Wasm heap),
`ucharPtr(r, c)`, `data32F`, `data64F`, `isContinuous()`.

## The rules of delete()

The docs repeat it on every page:

> **"Don't forget to delete cv.Mat when you don't want to use it any more."**

> **"Don't forget to delete cv.Mat, cv.MatVector and cnt (the Mat you get from MatVector) when you don't want to use them any more."**

The official MatVector example:

```js
let mat = new cv.Mat();
let matVec = new cv.MatVector();
matVec.push_back(mat);           // push_back copies the header; you still own `mat`
let cnt = matVec.get(0);         // get() returns a NEW Mat object you must delete
mat.delete(); matVec.delete(); cnt.delete();
```

Why: a Mat is a C++ object on the Emscripten heap. The Embind docs (Memory management section) say:

> "The `delete()` JavaScript method is provided to manually signal that a C++ object is no longer needed and
> can be deleted." "Both C++ objects constructed from the JavaScript side as well as those returned from C++
> methods must be explicitly deleted." "The `try` … `finally` JavaScript construct can be used to guarantee
> C++ object handles are deleted for all code paths, regardless of early returns or errors thrown."

Embind also registers `delete()` as `[Symbol.dispose]()` "only if `Symbol.dispose` is defined by the JavaScript
runtime", so `using m = new cv.Mat()` can work in new engines. We measured that the 4.12 build we pin does **not**
include this support (the 5.0 build does), so we keep `try/finally`.

`mat.isDeleted()` returns `true` after `delete()`. Calling a method on a deleted Mat throws
`"Mat instance already deleted"` (measured in example 01).

Measured in example 01: 200 × `new cv.Mat(1000,1000,CV_8UC4)` (4 MB each) with `try/finally delete()` grew the
heap by **0 bytes**. Keeping 40 of them alive grew it from 128 MiB to 256 MiB, and the heap **stayed** at
256 MiB after they were deleted: Wasm memory never shrinks.

## Team pattern

```js
const mats = [];
const track = (m) => (mats.push(m), m);
try {
  const gray = track(new cv.Mat());
  // ...
} finally {
  for (const m of mats) if (!m.isDeleted()) m.delete();
}
```

`ImageData` from a Mat: copy before the Mat dies, because `mat.data` is a view into Wasm memory that can be
replaced when memory grows:

```js
const out = new ImageData(new Uint8ClampedArray(rgba.data), rgba.cols, rgba.rows); // copies
```

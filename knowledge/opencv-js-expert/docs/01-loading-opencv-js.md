# Loading opencv.js and knowing when it is ready

**Sources:**
- OpenCV.js tutorial "Using OpenCV.js" (4.13.0): https://docs.opencv.org/4.13.0/d0/d84/tutorial_js_usage.html
  (Markdown source: https://github.com/opencv/opencv/blob/4.x/doc/js_tutorials/js_setup/js_usage/js_usage.markdown)
- Emscripten `Module.onRuntimeInitialized`: https://emscripten.org/docs/api_reference/module.html#Module.onRuntimeInitialized

## What the official docs say

- Load the script with a normal tag. The tutorial recommends `async` plus an `onload` callback:
  ```html
  <script async src="opencv.js" onload="onOpenCvReady();" type="text/javascript"></script>
  ```
- "Once `opencv.js` is ready, you can access OpenCV objects and functions through `cv` object.
  **The promise-typed `cv` object should be unwrap with `await` operator.**"
  The official snippet:
  ```js
  imgElement.onload = async function() {
    cv = (cv instanceof Promise) ? await cv : cv;
    let mat = cv.imread(imgElement);
  }
  ```
- The same page also shows the Emscripten hook, which runs once the Wasm runtime is ready:
  ```js
  var Module = {
    onRuntimeInitialized() { document.getElementById('status').innerHTML = 'OpenCV.js is ready.'; }
  };
  ```
- "You have to call delete method of cv.Mat to free memory allocated in Emscripten's heap."

## What we measured (knowledge/opencv-js-expert/examples/01-load-and-mat-lifecycle)

- With `@techstark/opencv-js@4.12.0-release.1` (a copy of the official 4.12 build), right after the
  `<script>` tag `cv instanceof Promise` was **false**, `cv.Mat` was **undefined**, but `typeof cv.then` was
  **"function"**: the Emscripten Module object is a *thenable*. `cv.onRuntimeInitialized` fired after
  about 50 ms in headless Chromium and `cv.Mat` then existed.
- **Pitfall we hit:** `new Promise(r => r(cv))` with that thenable never settles, because the Promise keeps
  calling `cv.then`, which hands back the same thenable. Our first loader hung for 60 s. Delete `cv.then`
  (or wrap `cv` in an object) before resolving.
- Builds made with `MODULARIZE` (as in the 4.13 docs) expose a real Promise. **Handle all three shapes.**
- The Wasm heap (`cv.HEAPU8.length`) started at **128 MiB** (134,217,728 bytes).

## Robust loader used by this team (verified)

```js
function getCv() {
  return new Promise((resolve) => {
    const g = self.cv;
    const done = (m) => { if (!(m instanceof Promise) && typeof m.then === 'function') delete m.then; resolve(m); };
    if (g instanceof Promise) return g.then(done);   // MODULARIZE build
    if (g && g.Mat) return done(g);                  // already ready
    g.onRuntimeInitialized = () => done(g);          // classic build, not ready yet
  });
}
```

In the worker the script is loaded with `importScripts('/vendor/opencv-4.12.0/opencv.js')`. The worker is a
**classic** worker because opencv.js is a UMD script, not an ES module (see the wasm-expert knowledge).

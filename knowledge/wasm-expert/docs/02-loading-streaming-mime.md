# Loading Wasm: instantiateStreaming and the application/wasm MIME type

**Sources:**
- MDN "Loading and running WebAssembly code": https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Loading_and_running
- MDN `WebAssembly.instantiateStreaming()`: https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static
- MDN "Common media types" (`.wasm` → `application/wasm`): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types/Common_types
- MDN "Using the WebAssembly JavaScript API": https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Using_the_JavaScript_API

## From MDN

- "The quickest, most efficient way to fetch a Wasm module is using the newer `WebAssembly.instantiateStreaming()`
  method, which can take a `fetch()` call as its first argument, and will handle fetching, compiling, and
  instantiating the module in one step, accessing the raw byte code as it streams from the server":
  ```js
  WebAssembly.instantiateStreaming(fetch("simple.wasm"), importObject).then((results) => { /* ... */ });
  ```
- The older path needs an ArrayBuffer step:
  ```js
  fetch("module.wasm").then((r) => r.arrayBuffer()).then((bytes) => WebAssembly.instantiate(bytes, importObject));
  ```
- Return value: a Promise for `{ module, instance }`. The `module` "can be instantiated again or shared via
  postMessage()".
- Exceptions: **"If the response has an incorrect MIME type (instead of `application/wasm`), the promise rejects with
  a TypeError."** Compile, link and runtime failures reject with `WebAssembly.CompileError`, `LinkError` or
  `RuntimeError`.
- MDN's common types table: `.wasm` | WebAssembly binary module | `application/wasm`.

## What this means for us

- The opencv.js build we pin is **single-file**: the Wasm is embedded in the `.js` as base64, so there is no
  `.wasm` request and the MIME type of a `.wasm` does not matter today. The `.js` must still be served as
  JavaScript.
- If we ever switch to a split build (`opencv.js` + `opencv_js.wasm`), Emscripten uses `instantiateStreaming`,
  which rejects a `.wasm` that is not served as `application/wasm` and falls back to the slower ArrayBuffer path
  (and logs a warning). Set `Content-Type: application/wasm` for `.wasm` in `_headers` and check the live response with `curl -I`
  (netlify-deploy-engineer owns that file).
- With a CSP, compiling Wasm needs `'wasm-unsafe-eval'` in `script-src` (security-privacy-reviewer knowledge,
  example 01, proves it).

Verified in `examples/02-streaming-mime`: the right MIME type instantiates; `text/plain` rejects with a TypeError
whose message names the MIME type; the ArrayBuffer fallback still works.

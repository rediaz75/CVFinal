# Web Workers for OpenCV.js

**Sources:**
- MDN "Using Web Workers": https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- MDN `WorkerGlobalScope.importScripts()`: https://developer.mozilla.org/en-US/docs/Web/API/WorkerGlobalScope/importScripts
- MDN `Worker.terminate()`: https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate
- MDN "Transferable objects": https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects
- MDN `Worker()` constructor (module vs classic): https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker

## Classic worker + importScripts

- "The `importScripts()` method of the WorkerGlobalScope interface **synchronously** imports one or more scripts
  into the scope of a classic worker (a worker constructed from a classic script)."
- "Note that the method **cannot be used in module workers**, which instead load dependencies using import
  statements."
- opencv.js is a UMD/Emscripten script that sets a global `cv`. It is not an ES module, so we use
  `new Worker('/scanner.worker.js')` (classic, no `{type:'module'}`) and `importScripts('/vendor/opencv-4.12.0/opencv.js')`.
- The worker has no DOM: `cv.imread`/`cv.imshow` do not work there. Use `cv.matFromImageData` and `ImageData`.

## Errors

- "When a runtime error occurs in the worker, its `onerror` event handler is called. It receives an event named
  `error` which implements the `ErrorEvent` interface." Also listen for `messageerror` (data could not be
  deserialized).

## terminate()

- "The `terminate()` method of the Worker interface immediately terminates the Worker. This does not offer the
  worker an opportunity to finish its operations; it is stopped at once."
- This is our **hang recovery** and our **memory reset**: a stuck `cv.*` call can't be interrupted from JS, and the
  Wasm heap never shrinks. Terminate and start a new worker. The cost is reloading opencv.js (cached).

## Transferables

- "Transferable objects are objects that own resources that can be transferred from one context to another,
  ensuring that the resources are only available in one context at a time. Following a transfer, the original
  object is no longer usable".
- "when an ArrayBuffer is transferred between threads, the memory resource that it points to is literally moved
  between contexts in a fast and efficient zero-copy operation."
- `ImageBitmap`, `ArrayBuffer` and `OffscreenCanvas` are transferable. `Blob` is not transferable, but it is
  structured-cloneable cheaply, because Blob data is shared by reference.
- The sender's `ArrayBuffer` has `byteLength` 0 after transfer (verified in example 03).

## Protocol (team contract, see skill web-worker-protocol)

```
main → worker  {id, type:'scan'|'detect'|'warp'|'ping', payload}
worker → main  {id, ok:true, result} | {id, ok:false, error:{name, message}}
worker → main  {type:'ready', version} once after cv is ready
```
The client keeps `Map<id, {resolve, reject, timer}>`. On timeout it rejects every pending request, calls
`terminate()`, and creates a new worker lazily.

Verified in `examples/03-worker-client-timeout`: opencv.js loads in a classic worker, a transferred buffer arrives,
a hung job times out, and the respawned worker answers.

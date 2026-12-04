---
name: webassembly-fundamentals
description: "WebAssembly concepts that matter for OpenCV.js: modules and instances, linear memory that only grows, near-native speed, streaming compilation, SIMD/threads requirements. Use when reasoning about performance, memory or loading of the Wasm engine."
metadata:
  roster-id: S17
  owner: wasm-expert
  shared-by: [wasm-expert]
---
# WebAssembly fundamentals

Sources: webassembly.org; MDN WebAssembly concepts and `Memory.grow()`.

- Wasm is a compact binary instruction format for a stack-based VM. It is a portable compile target for C/C++/Rust that runs at **near-native speed** next to JS. OpenCV's C++ is compiled to Wasm with Emscripten. embind generates the `cv.*` JS bindings.
- **Why it is fast:**
  - statically typed bytecode compiled to machine code, with no JS type speculation or de-opt
  - pixel loops run over one contiguous `ArrayBuffer` (linear memory)
  - optional SIMD
- **Module** (compiled code) → **Instance** (module + memory + imports). Compile once per page load and reuse the instance for every scan, which is why we keep one long-lived worker.
- **Linear memory** grows in 64 KiB pages via `Memory.grow()`. It **never shrinks**. Growing **detaches** old `ArrayBuffer` views. Our builds allow growth up to 1 GiB (4.12) or ~2 GiB (5.0). Exceeding that aborts the instance, and an aborted instance must be discarded (restart the worker).
- **Streaming compile** (`WebAssembly.instantiateStreaming`) needs `Content-Type: application/wasm`. Our single-file build embeds the Wasm as base64 inside `opencv.js`, so this only matters for a split build.
- **Threads** need `SharedArrayBuffer`, which needs cross-origin isolation (COOP `same-origin` + COEP `require-corp`). The default build is single-threaded, so we don't need it.
- **CSP:** compiling Wasm needs `'wasm-unsafe-eval'`. The embind glue in our builds also uses `new Function`, so it needs `'unsafe-eval'`.

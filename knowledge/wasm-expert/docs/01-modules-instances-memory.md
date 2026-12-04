# WebAssembly modules, instances and memory

**Sources:**
- webassembly.org home: https://webassembly.org/
- MDN "WebAssembly concepts": https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts
- MDN `WebAssembly.Module`: https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Module
- MDN `WebAssembly.Memory`: https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory
- MDN `Memory.prototype.grow()`: https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/grow

## What Wasm is

- webassembly.org: "WebAssembly (abbreviated Wasm) is a binary instruction format for a stack-based virtual
  machine. Wasm is designed as a portable compilation target for programming languages". It "describes a
  memory-safe, sandboxed execution environment".
- MDN: Wasm runs "at near-native speed". It is "designed to be an effective compilation target for source
  languages like C, C++, Rust". MDN lists **computer vision** and image editing among the uses where plain JS hit
  performance problems. OpenCV.js is OpenCV's C++ compiled to Wasm with Emscripten.

## The four key concepts (MDN, quoted)

- **Module**: "a WebAssembly binary that has been compiled by the browser into executable machine code. A Module
  is stateless and thus, like a Blob, can be explicitly shared between windows and workers (via postMessage())."
- **Memory**: "A growable buffer that contains the linear array of bytes read and written by WebAssembly's
  low-level memory access instructions."
- **Table**: "A growable array of references (e.g., to functions)".
- **Instance**: "A Module paired with all the state it uses at runtime including Memories, Tables, and imported
  values."
- "Given a WebAssembly instance, JavaScript code can synchronously call its exports, which are exposed as normal
  JavaScript functions."

## Memory: grow only, detaches the old buffer

- `WebAssembly.Memory` "is a resizable ArrayBuffer or SharedArrayBuffer that holds raw bytes of memory".
- `grow(delta)`: "increases the size of the memory instance by a specified number of WebAssembly pages (each one
  is 64KiB in size)". It returns "the previous size of the memory, in units of WebAssembly pages". It throws
  `RangeError` "if the current size added with delta exceeds the Memory instance's maximum size capacity".
- **"Every call to grow will detach any references to the old buffer, even for grow(0)! Detachment means that the
  ArrayBuffer's byteLength becomes zero, and it no longer has bytes accessible to JavaScript."**
- There is no shrink method. Memory only grows.

## What this means for OpenCV.js

- `mat.data` and `cv.HEAPU8` are views onto that one memory. After any allocation that grows the heap, an old
  view can be **detached (length 0)**. Copy pixel data out (`new Uint8ClampedArray(mat.data)`) right away. Never
  keep a `mat.data` view across other `cv.*` calls.
- Leaked Mats grow the heap permanently for the life of the worker. The only way to give the memory back is to
  `terminate()` the worker and start a new one (see 03-workers).
- Measured (opencv-js-expert example 01): the 4.12 heap starts at 128 MiB and grows in large steps.

Verified in `examples/01-memory-grow-detach`.

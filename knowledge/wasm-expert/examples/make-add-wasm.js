// Writes add.wasm: a hand-assembled module (no toolchain needed) equivalent to this WAT:
//   (module
//     (memory (export "mem") 1 10)                    ;; 1 page (64 KiB), max 10 pages
//     (func (export "add") (param i32 i32) (result i32)
//       local.get 0  local.get 1  i32.add))
// Run: node knowledge/wasm-expert/examples/make-add-wasm.js
const fs = require('fs'); const path = require('path');
const bytes = Uint8Array.from([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,             // magic "\0asm", version 1
  0x01, 0x07, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f,       // type section: (i32,i32)->i32
  0x03, 0x02, 0x01, 0x00,                                     // function section: func 0 uses type 0
  0x05, 0x04, 0x01, 0x01, 0x01, 0x0a,                         // memory section: min 1, max 10
  0x07, 0x0d, 0x02,                                           // export section, 2 exports
  0x03, 0x61, 0x64, 0x64, 0x00, 0x00,                         //   "add" -> func 0
  0x03, 0x6d, 0x65, 0x6d, 0x02, 0x00,                         //   "mem" -> memory 0
  0x0a, 0x09, 0x01, 0x07, 0x00, 0x20, 0x00, 0x20, 0x01, 0x6a, 0x0b, // code: local.get 0, local.get 1, i32.add, end
]);
fs.writeFileSync(path.join(__dirname, 'add.wasm'), bytes);
console.log(`wrote add.wasm (${bytes.length} bytes), valid: ${WebAssembly.validate(bytes)}`);

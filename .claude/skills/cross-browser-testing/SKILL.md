---
name: cross-browser-testing
description: "Verify the scanner across browsers and devices (Chrome, Edge, Firefox, Safari macOS/iOS, Android Chrome): feature support for OffscreenCanvas, createImageBitmap, WebP encoding, backdrop-filter, getUserMedia, storage persistence. Use when planning test coverage or triaging browser-specific bugs."
metadata:
  roster-id: S47
  owner: qa-test-engineer
  shared-by: [qa-test-engineer]
---
# Cross-browser & device testing

## Matrix (minimum)
| Browser | Device | Priority |
|---|---|---|
| Chrome (latest) | Windows/macOS/Linux desktop | P0 (automated) |
| Chrome | Android mid-range phone | P0 (manual) |
| Safari (latest) | iPhone | P0 (manual) |
| Safari | macOS | P1 |
| Edge | Windows | P1 |
| Firefox | desktop | P1 (Playwright `firefox` project, if installed) |

## Feature checks
- `OffscreenCanvas` + `convertToBlob` in a worker, and **WebP** output (Safari may fall back to PNG/JPEG; check `blob.type`).
- `createImageBitmap(blob, {imageOrientation})` EXIF handling (portrait phone photos are not sideways).
- `backdrop-filter` (`-webkit-` in Safari) and the fallback rendering.
- `getUserMedia` environment camera, torch capability, permissions UI.
- IndexedDB Blob storage, `navigator.storage.persist()` result, private-mode behavior.
- Wasm memory: the 12 MP scan doesn't crash on iOS (lower memory limits). Cap the input lower on iOS if needed.

Record the results as a table in `tests/browser-matrix.md` with version, pass/fail and notes. File bugs to the owning agent via the orchestrator.

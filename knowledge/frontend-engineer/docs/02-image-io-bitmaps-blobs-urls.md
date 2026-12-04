# Image I/O: createImageBitmap, OffscreenCanvas.convertToBlob, object URLs

**Sources:**
- MDN `createImageBitmap()`: https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap
- MDN `OffscreenCanvas.convertToBlob()`: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas/convertToBlob
- MDN `URL.createObjectURL()`: https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static

## createImageBitmap
- "creates a bitmap from a given source, optionally cropped ... returns a Promise which resolves to an ImageBitmap." Sources
  include `Blob`/`File`, `<img>`, `<video>`, canvas and `ImageData`. It works in workers too.
- Option `imageOrientation`: `from-image` — "Image oriented according to EXIF orientation metadata, if present (**default**)";
  `flipY`; `none` — "ignoring any metadata about the orientation". Phone photos are often stored sideways with an EXIF
  rotation, so keep the default.
- **Measured (example 03, Chromium 2026-12):** `imageOrientation: 'none'` *still* applied EXIF (a 200×100 JPEG with
  Orientation=6 decoded as 100×200 either way). As far as we know `'none'` is being deprecated (verify before relying on this). Never depend on it, and test
  rotation on Safari and Firefox (qa-test-engineer, cross-browser).
- `resizeWidth` / `resizeHeight` / `resizeQuality` (`pixelated`, `low` default, `medium`, `high`): use them to make the
  detection copy and thumbnails without an extra canvas pass.

## OffscreenCanvas.convertToBlob
- "creates a Blob object representing the image contained in the canvas." "If the file format is not specified, or if the
  given format is not supported, then the data will be exported as `image/png`." "Browsers are required to support
  `image/png`; many will support additional formats including `image/jpeg` and `image/webp`."
- So **check `blob.type`** after encoding: Safari may return PNG when you asked for WebP.
- Team formats: B/W scans → PNG (lossless, small for 2-colour images); colour or grey → WebP/JPEG quality 0.85;
  thumbnails → WebP 0.7, 320 px.

## Object URLs
- `URL.createObjectURL(blob)` "creates a string containing a blob URL pointing to the object". "To release an object URL, call
  `revokeObjectURL()`." Each URL keeps its Blob alive until it is revoked or the document unloads.
- Rule: revoke thumbnail URLs when cards leave the DOM. Revoke the viewer URL on close.

Verified in `examples/03-upload-decode-encode`.

---
name: browser-image-io
description: "Move images between files, canvases, workers and OpenCV.js efficiently: createImageBitmap with EXIF orientation, OffscreenCanvas, ImageData, convertToBlob, transferables, object URLs. Use when decoding uploads/camera frames or encoding results."
metadata:
  roster-id: S15
  owner: opencv-js-expert
  shared-by: [opencv-js-expert, wasm-expert]
---
# Image I/O in the browser

```js
// Blob/File -> ImageData (works in a worker)
async function blobToImageData(blob, maxSide = Infinity) {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const oc = new OffscreenCanvas(w, h);
  const ctx = oc.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, w, h); bmp.close();
  return ctx.getImageData(0, 0, w, h);
}
// RGBA Mat -> Blob
async function rgbaMatToBlob(m, type = 'image/png', quality) {
  const oc = new OffscreenCanvas(m.cols, m.rows);
  oc.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.data), m.cols, m.rows), 0, 0);
  return oc.convertToBlob({ type, quality });
}
```

## Rules
- Cap the input at ~4000 px on the long side (12–16 MP). Larger photos add memory without improving legibility.
- **Formats:** scan B/W → `image/png` (crisp, small for binary images); gray/color → `image/webp` q≈0.9 (or JPEG fallback); thumbnail → WebP q≈0.7 at 320 px.
- Posting: Blobs are cheap to clone. `ImageBitmap` and `ArrayBuffer` should be **transferred** (`postMessage(msg, [bmp])`). Never clone a 48 MB `ImageData` without transferring its buffer.
- Display: `URL.createObjectURL(blob)`. **Revoke** it when the element is removed or replaced.
- Camera frames: `createImageBitmap(videoEl)` on the main thread, then transfer it to the worker.
- Check `typeof OffscreenCanvas` and `createImageBitmap` support. If they are missing in an old Safari, decode on the main thread and transfer an `ImageData` buffer instead.

---
name: camera-capture
description: "Capture photos in the browser: getUserMedia with environment-facing camera, secure-context requirements, permission states, frame grabbing to ImageBitmap/Blob, torch, stopping tracks, file-input fallback with capture attribute. Use when building the Capture screen or reviewing camera privacy."
metadata:
  roster-id: S42
  owner: frontend-engineer
  shared-by: [frontend-engineer, security-privacy-reviewer]
---
# Camera & media capture

```js
async function startCamera(video) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } },
    audio: false,
  });
  video.srcObject = stream; video.playsInline = true; video.muted = true; await video.play();
  return stream;
}
const stopCamera = (stream) => stream?.getTracks().forEach(t => t.stop());
const grabFrame = (video) => createImageBitmap(video);      // transfer to worker
```

## Rules
- `getUserMedia` requires a **secure context**: HTTPS (Netlify) or `http://localhost`.
- Check the permission state with `navigator.permissions?.query({ name: 'camera' })` where supported. Handle `NotAllowedError` (denied), `NotFoundError` (no camera) and `NotReadableError` (in use) with the copy from `states-and-error-ux`.
- **Stop the tracks** when leaving Capture, after the shot, and on `visibilitychange` to hidden. Restart on return.
- **Higher-res still:** use `ImageCapture.takePhoto()` where available (Chromium). Otherwise use the video frame.
- **Torch:** `track.getCapabilities().torch` → `track.applyConstraints({ advanced: [{ torch: true }] })`.
- **Fallback/upload:** `<input type="file" accept="image/*" capture="environment">`. On phones it opens the native camera. Without `capture`, it opens the picker.
- iOS Safari needs `playsinline` and a user gesture before `play()` in some cases.
- **No recording**, no audio, and frames never leave the device.

# Camera capture with getUserMedia

**Sources:**
- MDN `MediaDevices.getUserMedia()`: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- MDN "Secure contexts": https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts
- MDN `Permissions-Policy: camera`: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/camera

## From MDN

- "The `getUserMedia()` method ... prompts the user for permission to use a media input which produces a MediaStream". It
  "returns a Promise that resolves to a MediaStream object."
- "If the user denies permission, or matching media is not available, then the promise is rejected with `NotAllowedError` or
  `NotFoundError` DOMException respectively."
- "It's possible for the returned promise to *neither* resolve nor reject, as the user is not required to make a choice at all
  and may ignore the request." → never block the UI on it; keep **Upload Photo** available.
- Other errors: `NotReadableError` (hardware or OS problem), `OverconstrainedError` (has a `constraint` property naming the
  constraint that could not be met), `AbortError`, `SecurityError`, `TypeError`.
- "`getUserMedia()` is a powerful feature that can only be used in secure contexts; in insecure contexts,
  `navigator.mediaDevices` is `undefined`". "A secure context is, in short, a page loaded using HTTPS or the `file:///` URL
  scheme, or a page loaded from `localhost`."
- Constraints: "the keywords `min`, `max`, and `exact` are inherently mandatory — whereas plain values and a keyword called
  `ideal` are not." So use `ideal` to avoid `OverconstrainedError`.

## Team pattern

```js
const stream = await navigator.mediaDevices.getUserMedia({
  video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  audio: false,
});
video.srcObject = stream; await video.play();
// grab a still frame
const frame = await createImageBitmap(video);          // full-resolution frame, transferable to the worker
// ALWAYS stop the camera when leaving Capture (the camera light turns off):
stream.getTracks().forEach((t) => t.stop());
```
Testing: Chromium flags `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream
--use-file-for-fake-video-capture=page.y4m` give a deterministic camera (example 02).

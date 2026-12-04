# Frontend worked examples (all run and verified)

```bash
node knowledge/frontend-engineer/examples/01-corner-editor/run.js
```

```bash
bash knowledge/frontend-engineer/examples/02-fake-camera-capture/make-y4m.sh
```

```bash
node knowledge/frontend-engineer/examples/02-fake-camera-capture/run.js
```

```bash
node knowledge/frontend-engineer/examples/03-upload-decode-encode/run.js
```

| Example | Shows | Verified output (2026-12-04, headless Chromium) |
|---|---|---|
| `01-corner-editor` | 44 px handles with `setPointerCapture` and `touch-action:none`; screen→image mapping (display at ¼ scale); arrows 1 px / Shift 10 px; `aria-valuetext`; Ctrl+Z undo stack; convexity check disables Done with a reason; clamping | real mouse drag +25,+10 screen px → +100,+40 image px; 6/6 pass |
| `02-fake-camera-capture` | `getUserMedia` with `ideal` constraints → `<video>` → `createImageBitmap(video)` → JPEG Blob → `track.stop()`. The fake camera is a y4m (white page on a dark desk) made with ffmpeg (`page.y4m` is git-ignored; run `make-y4m.sh`) | frame 640×480, centre luminance 255, corner 48, track `ended`; with `Permissions-Policy: camera=()` → `NotAllowedError`; 6/6 pass |
| `03-upload-decode-encode` | `setInputFiles` upload of a JPEG with EXIF Orientation=6 → `createImageBitmap` (upright 100×200) → `resizeWidth` thumbnail → `convertToBlob` WebP → object URL → revoke | EXIF applied by default **and** with `'none'` (measured); unsupported type falls back to `image/png`; fetch after revoke → TypeError; 6/6 pass |

What "good" looks like: corners live in image pixels; every drag is undoable and has a keyboard equivalent; the camera
is stopped when leaving Capture; every permission failure has an Upload Photo path; the encoded `blob.type` is checked;
object URLs are revoked.

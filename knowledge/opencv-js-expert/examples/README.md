# OpenCV.js worked examples (all run and verified)

Each example is a small page that runs in headless Chromium with the pinned opencv.js 4.12.0
(`bash knowledge/_tools/get-opencv.sh` downloads it once to `knowledge/_tools/.cache/`).
Run from the repo root:

```bash
node knowledge/opencv-js-expert/examples/01-load-and-mat-lifecycle/run.js
```

```bash
node knowledge/opencv-js-expert/examples/02-find-page-quad/run.js
```

```bash
node knowledge/opencv-js-expert/examples/03-warp-and-threshold/run.js
```

| Example | Shows | Verified output (2026-12-04, Chromium headless, opencv.js 4.12.0) |
|---|---|---|
| `get-cv.js` | Loader that handles Promise, thenable Module, and already-ready `cv` | Used by all three |
| `01-load-and-mat-lifecycle` | Readiness, `delete()`, `isDeleted()`, `MatVector.get()` ownership, heap growth | ready in 130 ms; heap 128 MiB; use-after-delete throws "Mat instance already deleted"; 200 deleted 4 MB Mats → +0 bytes; 40 kept → +128 MiB; heap stays 256 MiB after delete |
| `02-find-page-quad` | resize → gray → GaussianBlur → Canny → dilate → findContours(RETR_EXTERNAL) → approxPolyDP → largest convex 4-gon → ordered TL,TR,BR,BL | max corner error 2.5 px (0.1 % of diagonal) on a 1600×1200 synthetic photo; 102 ms; 100 repeat runs → +0 heap bytes |
| `03-warp-and-threshold` | getPerspectiveTransform → warpPerspective → adaptiveThreshold (Gaussian, block ≈ short side/40, C=10) | 1026×811 output (expected 1022×809); values exactly {0,255}; 95 % white under a 70-level lighting gradient; text lines kept |

`pipeline.js` is the reference implementation (`orderCorners`, `detectQuad`, `warpAndClean`,
`makeSyntheticPhoto`). Every Mat it creates is deleted in `finally`.

What "good" looks like here:
- Every `cv.*` object, including `contours.get(i)` and the Mat returned by `getPerspectiveTransform`, is deleted.
- Numbers are copied out of Mats (`Array.from(approx.data32S)`) **before** the Mat is deleted.
- Detection runs on a downscaled copy; corners are scaled back to full resolution before the warp.
- The examples use `cv.imshow` only for a main-thread preview. In the app's worker, use `matFromImageData` / `ImageData`.

Note: the heap-growth check catches large leaks (a whole image Mat per run). A leak of a few tiny
contour Mats per run can stay inside already-reserved memory; code review against the rules is still required.

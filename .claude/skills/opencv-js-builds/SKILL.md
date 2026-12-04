---
name: opencv-js-builds
description: "Choose, pin, measure and if necessary custom-build opencv.js (Emscripten, MODULARIZE/Promise readiness, SINGLE_FILE vs split .wasm, trimming to core+imgproc). Use when selecting the OpenCV.js version, when the file is too big for Netlify, or when readiness behaves oddly."
metadata:
  roster-id: S18
  owner: wasm-expert
  shared-by: [wasm-expert, netlify-deploy-engineer]
---
# Emscripten & OpenCV.js builds

## Sources of opencv.js
- `https://docs.opencv.org/<ver>/opencv.js` or `opencv-<ver>-docs.zip` from GitHub releases (official).
- npm `@techstark/opencv-js` (a redistribution of the official build). Measured sizes:
  - 4.12.0: **10.87 MB** raw, 3.51 MB gzip, 2.55 MB br
  - 5.0.0: **13.30 MB** raw, 3.75 MB gzip, 2.71 MB br

  Both are SINGLE_FILE (Wasm inlined as base64), with `MODULARIZE`, so `cv` can be a Promise.
- **Pin** one version under `vendor/opencv-<ver>/opencv.js`. Record its SHA-256 (`supply-chain-integrity`).

## Readiness differences
- Newer builds: the factory returns a Promise (`moduleRtn`). The UMD wrapper declares a local `var Module = {}`, so a **global `Module.onRuntimeInitialized` may be ignored**.
- Old 3.x/early 4.x builds: a thenable module, where `await` can loop forever. The `getCv()` loader in `opencv-js-api` handles both.
- After choosing a build, verify readiness and `cv.Mat` availability in a worker.

## Slim custom build (if the >10 MB Netlify risk materializes)
1. Follow https://docs.opencv.org/4.13.0/d4/da1/tutorial_js_setup.html (emsdk + `python ./platforms/js/build_js.py build_js`).
2. Edit `platforms/js/opencv_js.config.py` to whitelist only `core` and `imgproc` functions we use: cvtColor, resize, GaussianBlur, medianBlur, Canny, dilate, morphologyEx, getStructuringElement, findContours, contourArea, arcLength, approxPolyDP, isContourConvex, minAreaRect, getPerspectiveTransform, warpPerspective, adaptiveThreshold, threshold.
3. Disable dnn, objdetect, video, features2d, calib3d, photo.
4. Optionally build with `--simd`. Keep `SINGLE_FILE` unless we deliberately split.
5. Measure raw, gzip and br sizes, run the full test suite, and record the build flags in `docs/decisions.md`.

A **split build** (no SINGLE_FILE) gives `opencv.js` + `opencv_js.wasm`. Serve the `.wasm` as `application/wasm` from the same versioned folder.

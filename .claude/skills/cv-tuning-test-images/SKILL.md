---
name: cv-tuning-test-images
description: "Build and use a labelled test-image set to tune and regression-test page detection and cleanup (receipts, glare, low contrast, curled pages, busy backgrounds). Use when tuning parameters or checking CV quality."
metadata:
  roster-id: S13
  owner: opencv-js-expert
  shared-by: [opencv-js-expert, qa-test-engineer]
---
# CV parameter tuning & test images

## Test set (`tests/fixtures/images/`)
- 30+ photos you own or created (no copyrighted or personal documents). Strip GPS EXIF. Categories:
  - A4/Letter on a dark desk
  - receipts (long, thin, crumpled)
  - low contrast (white page on a white table)
  - glare
  - shadow across the page
  - rotated 30–60°
  - partially out of frame
  - busy background
  - small page far away
  - webcam-quality (720p)
- `labels.json`: `{ "file.jpg": { "corners": {tl,tr,br,bl}, "expect": "found"|"none" } }`. Coordinates are in original pixels.

## Metrics
- **Corner error** = max corner distance / image diagonal. Pass ≤ 0.02.
- **Detection rate** = the share of `found` images that pass. Target ≥ 90%.
- **False positives** = `none` images where a quad was reported. Target 0.
- **Cleanup**: visually compare against golden outputs. Optionally compute the % of white pixels in background regions.

## Tuning loop
1. Run the batch harness (in Playwright/Chromium, so it uses real opencv.js) to produce a CSV of metrics per image.
2. Change **one** parameter at a time: blur ksize, Canny lo/hi (or auto), dilate iterations, ε factor (0.015–0.03), min-area ratio, adaptive `blockSize` and `C`.
3. Keep a change only if the overall pass rate rises and no category regresses. Record the parameter values in `docs/decisions.md`.

Defaults to start from: blur 5×5; Canny auto (0.66/1.33·median); 1× dilate 3×3; ε 0.02·peri; min area 0.2; blockSize ≈ W/40 (odd, ≥ 11); C = 10.

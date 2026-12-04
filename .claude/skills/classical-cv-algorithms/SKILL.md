---
name: classical-cv-algorithms
description: "The computer-vision theory behind the scanner: Gaussian smoothing, Canny edge detection, contours, Douglas-Peucker polygon approximation, homography, adaptive vs Otsu thresholding, morphology. Use when choosing or explaining algorithms and parameters."
metadata:
  roster-id: S11
  owner: opencv-js-expert
  shared-by: [opencv-js-expert, technical-writer]
---
# Classical CV algorithms (why each step works)

1. **Grayscale**: page detection needs intensity edges, not color. It cuts the data to ¼.
2. **Gaussian blur** (5×5): a low-pass filter that suppresses noise and paper texture, so Canny doesn't fire on it.
3. **Canny**, in four stages: noise reduction → Sobel gradient magnitude and direction → non-maximum suppression (thin edges) → **hysteresis** with two thresholds. Above `hi` is a sure edge. Below `lo` is discarded. Between the two, a pixel is kept only if it is connected to a sure edge. Auto thresholds: `lo=0.66·median`, `hi=1.33·median`.
4. **Morphology** (dilate/close): bridges small gaps in the page outline so it forms one closed contour.
5. **Contours** (Suzuki border following): boundaries of white regions. `CHAIN_APPROX_SIMPLE` keeps only segment endpoints.
6. **Douglas-Peucker** (`approxPolyDP`): simplifies a curve to the fewest vertices within ε of the original. With ε ≈ 2% of the perimeter, a page outline collapses to 4 vertices. Convexity and a minimum area (≥20% of the frame) reject false quads.
7. **Homography** (`getPerspectiveTransform`): a 3×3 projective matrix solved from 4 point pairs (no 3 collinear). It maps the photographed quadrilateral to an upright rectangle. `warpPerspective` resamples with inverse mapping plus bilinear interpolation.
8. **Adaptive threshold**: the threshold per pixel is the Gaussian-weighted local mean minus `C` over a `blockSize` window. This handles shadows and uneven lighting, where a global (Otsu) threshold fails. Otsu picks one global threshold that minimizes intra-class variance, so it is fine for evenly lit pages.
9. **Median blur** (3×3): removes salt-and-pepper specks after thresholding without blurring strokes much.

Output size of the warp: `W = max(|tl-tr|, |bl-br|)`, `H = max(|tl-bl|, |tr-br|)`. This keeps the resolution of the larger side.

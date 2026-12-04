# Adaptive threshold (black-and-white cleanup)

**Source:** "Image Thresholding" (4.13.0): https://docs.opencv.org/4.13.0/d7/dd0/tutorial_js_thresholding.html

## From the docs

"In the previous section, we used a global value as threshold value. But it may not be good in all the
conditions where image has different lighting conditions in different areas. In that case, we go for adaptive
thresholding. In this, the algorithm calculate the threshold for a small regions of the image. So we get
different thresholds for different regions of the same image and it gives us better results for images with
varying illumination."

```
cv.adaptiveThreshold(src, dst, maxValue, adaptiveMethod, thresholdType, blockSize, C)
```
- `src`: **source 8-bit single-channel image** (convert to gray first).
- `maxValue`: value for pixels that pass (255).
- `adaptiveMethod`: `cv.ADAPTIVE_THRESH_MEAN_C` or `cv.ADAPTIVE_THRESH_GAUSSIAN_C`.
- `thresholdType`: must be `cv.THRESH_BINARY` or `cv.THRESH_BINARY_INV`.
- `blockSize`: neighbourhood size, "3, 5, 7, and so on" (odd, > 1).
- `C`: "constant subtracted from the mean or weighted mean. Normally, it is positive but may be zero or negative as well."

Global threshold for comparison: `cv.threshold(src, dst, thresh, maxval, type)`; with
`cv.THRESH_BINARY + cv.THRESH_OTSU` the threshold is chosen automatically (Otsu's binarization, same page).

## Scanner defaults

- `ADAPTIVE_THRESH_GAUSSIAN_C`, `THRESH_BINARY`, `blockSize` ≈ 1/40 of the short side rounded to odd
  (e.g. 21–31 for a 1000 px page), `C = 10`. Larger block = smoother background; larger C = whiter paper.
- The output contains only 0 and 255 (verified in example 03).

# Smoothing and Canny edge detection

**Sources:**
- "Smoothing Images" (4.13.0): https://docs.opencv.org/4.13.0/dd/d6a/tutorial_js_filtering.html
- "Canny Edge Detection" (4.13.0): https://docs.opencv.org/4.13.0/d7/de1/tutorial_js_canny.html
- "Changing Colorspaces" (cvtColor): https://docs.opencv.org/4.13.0/db/d64/tutorial_js_colorspaces.html

## cvtColor

`cv.cvtColor(src, dst, code, dstCn = 0)`. For our RGBA input (from ImageData) use `cv.COLOR_RGBA2GRAY`.
`cv.imread` also returns **RGBA** in OpenCV.js, not BGR as in Python.

## GaussianBlur (from the smoothing tutorial)

`cv.GaussianBlur(src, dst, ksize, sigmaX, sigmaY = 0, borderType = cv.BORDER_DEFAULT)`
- `ksize`: Gaussian kernel size. Width and height "can differ but they both must be positive and odd".
- Official example: `cv.GaussianBlur(src, dst, new cv.Size(3, 3), 0, 0, cv.BORDER_DEFAULT);`
- We blur before Canny with `5×5` so paper texture and text do not become edges.

## Canny (from the Canny tutorial)

"Canny Edge Detection is a popular edge detection algorithm. It was developed by John F. Canny in 1986.
It is a multi-stage algorithm": noise reduction (5×5 Gaussian), intensity gradient (Sobel),
non-maximum suppression, and hysteresis thresholding.

Hysteresis: "Any edges with intensity gradient more than maxVal are sure to be edges and those below
minVal are sure to be non-edges, so discarded. Those who lie between these two thresholds are classified
edges or non-edges based on their connectivity." So "it is very important that we have to select minVal
and maxVal accordingly to get the correct result."

Signature from the docs:

```
cv.Canny(image, edges, threshold1, threshold2, apertureSize = 3, L2gradient = false)
```
- `image`: 8-bit input image.
- `edges`: output edge map, single-channel 8-bit, same size as image.
- `threshold1`, `threshold2`: the two hysteresis thresholds.
- `L2gradient`: if true uses the more accurate L2 norm, otherwise `|Gx| + |Gy|`.

Official example: `cv.Canny(src, dst, 50, 100, 3, false);`

## Scanner defaults (tune with the fixture set)

- Downscale to ~1000 px long side first (faster, fewer spurious edges); scale corners back up later.
- `GaussianBlur 5×5` → `Canny(75, 200)` → `dilate` with a 3×3 kernel to close small gaps in the page border.

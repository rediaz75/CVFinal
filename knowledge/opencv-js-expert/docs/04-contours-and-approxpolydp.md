# Contours and approxPolyDP (finding the page quad)

**Sources:**
- "Contours: Getting Started" (4.13.0): https://docs.opencv.org/4.13.0/d5/daa/tutorial_js_contours_begin.html
- "Contour Features" (4.13.0): https://docs.opencv.org/4.13.0/dc/dcf/tutorial_js_contour_features.html

## findContours (from the docs)

- "Contours can be explained simply as a curve joining all the continuous points (along the boundary),
  having same color or intensity."
- "For better accuracy, use binary images. So before finding contours, apply threshold or canny edge detection."
- "In OpenCV, finding contours is like finding white object from black background. So remember, object to be
  found should be white and background should be black."
- "Since opencv 3.2 source image is not modified by this function."

```
cv.findContours(image, contours, hierarchy, mode, method, offset = new cv.Point(0, 0))
```
- `image`: 8-bit single-channel; non-zero pixels are treated as 1.
- `contours`: a `cv.MatVector` (each element is a Mat of points, type `CV_32SC2`).
- `hierarchy`: a `cv.Mat`.
- `mode`: e.g. `cv.RETR_EXTERNAL` (outer contours only: what we want for a page), `cv.RETR_LIST`, `cv.RETR_CCOMP`, `cv.RETR_TREE`.
- `method`: `cv.CHAIN_APPROX_SIMPLE` "removes all redundant points and compresses the contour, thereby saving
  memory"; `cv.CHAIN_APPROX_NONE` stores every boundary point.

## Contour features used by the scanner

- `cv.contourArea(cnt, oriented = false)`: area, used to pick the largest candidate and reject tiny ones.
- `cv.arcLength(curve, closed)`: perimeter, used to set epsilon.
- `cv.approxPolyDP(curve, approxCurve, epsilon, closed)`: "approximates a contour shape to another shape with
  less number of vertices depending upon the precision we specify. It is an implementation of
  Douglas-Peucker algorithm." `epsilon` is "the maximum distance between the original curve and its
  approximation". The docs' typical value is a percentage of the arc length.
- `cv.isContourConvex(contour)`: reject non-convex 4-gons.

## Page-finding recipe

```js
const contours = new cv.MatVector(), hierarchy = new cv.Mat();
cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
let best = null, bestArea = 0;
for (let i = 0; i < contours.size(); i++) {
  const cnt = contours.get(i);                 // NEW Mat: must be deleted
  const approx = new cv.Mat();
  try {
    const peri = cv.arcLength(cnt, true);
    cv.approxPolyDP(cnt, approx, 0.02 * peri, true);
    const area = cv.contourArea(approx);
    if (approx.rows === 4 && cv.isContourConvex(approx) && area > bestArea && area > minArea) {
      bestArea = area;
      best = Array.from(approx.data32S);          // copy the 8 ints out BEFORE deleting
    }
  } finally { cnt.delete(); approx.delete(); }
}
contours.delete(); hierarchy.delete();
```

`approx.data32S` holds `[x0,y0,x1,y1,x2,y2,x3,y3]` for a `CV_32SC2` 4-point Mat.

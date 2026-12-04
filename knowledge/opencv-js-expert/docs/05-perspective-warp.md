# Perspective warp

**Sources:**
- "Geometric Transformations of Images" (4.13.0): https://docs.opencv.org/4.13.0/dd/d52/tutorial_js_geometric_transformations.html
- `cv::getPerspectiveTransform` / `cv::warpPerspective` reference: https://docs.opencv.org/4.13.0/da/d54/group__imgproc__transform.html

## From the docs

"For perspective transformation, you need a 3x3 transformation matrix. Straight lines will remain straight
even after the transformation. To find this transformation matrix, you need 4 points on the input image and
corresponding points on the output image. **Among these 4 points, 3 of them should not be collinear.** Then
transformation matrix can be found by the function cv.getPerspectiveTransform. Then apply cv.warpPerspective
with this 3x3 transformation matrix."

```
cv.warpPerspective(src, dst, M, dsize, flags = cv.INTER_LINEAR, borderMode = cv.BORDER_CONSTANT, borderValue = new cv.Scalar())
cv.getPerspectiveTransform(src, dst)   // src, dst: 4x1 CV_32FC2 Mats of the quad vertices
```
- `M`: 3×3 matrix (`cv.CV_64FC1`).
- `dsize`: `new cv.Size(width, height)` of the output.
- `flags`: `cv.INTER_LINEAR` or `cv.INTER_NEAREST`, optionally `WARP_INVERSE_MAP`.

The official example builds the point Mats with `cv.matFromArray`:

```js
let srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [56, 65, 368, 52, 28, 387, 389, 390]);
let dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, 300, 0, 0, 300, 300, 300]);
let M = cv.getPerspectiveTransform(srcTri, dstTri);
cv.warpPerspective(src, dst, M, dsize, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());
src.delete(); dst.delete(); M.delete(); srcTri.delete(); dstTri.delete();
```

Note that `getPerspectiveTransform` **returns** a new Mat: that one must be deleted too.

## Scanner rules

- Order corners as TL, TR, BR, BL (smallest x+y is TL, largest x+y is BR, smallest y−x is TR, largest y−x is BL).
- Output width = max(|TR−TL|, |BR−BL|), height = max(|BL−TL|, |BR−TR|). Round, clamp to ≥ 1.
- Warp the **full-resolution** image with corners scaled up from the detection copy.

---
name: document-geometry
description: "Geometry utilities for document scanning: ordering 4 corners, computing output width/height, scaling points between the detection copy and full resolution, validating quads. Use when writing corner logic or the corner editor."
metadata:
  roster-id: S12
  owner: opencv-js-expert
  shared-by: [opencv-js-expert]
---
# Image geometry for documents

```js
// Order arbitrary 4 points as tl, tr, br, bl
export function orderCorners(p) {
  const s = q => q.x + q.y, d = q => q.y - q.x;
  const pick = (f, max) => p.reduce((a, b) => (max ? f(b) > f(a) : f(b) < f(a)) ? b : a);
  return { tl: pick(s,false), tr: pick(d,false), br: pick(s,true), bl: pick(d,true) };
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function outputSize({tl,tr,br,bl}) {
  return { W: Math.round(Math.max(dist(tl,tr), dist(bl,br))),
           H: Math.round(Math.max(dist(tl,bl), dist(tr,br))) };
}
export const scalePts = (c, k) => Object.fromEntries(Object.entries(c).map(([n,p]) => [n, {x:p.x*k, y:p.y*k}]));
```

## Rules
- Detection runs on a copy scaled by `s = min(1, 1000/maxSide)`. Divide the detected points by `s` to get **full-res** coordinates. Store the corners in full-res, original-image pixels.
- The corner editor works in display pixels. Convert with `displayScale = displayedWidth / naturalWidth`. Clamp the corners to the image bounds.
- **Validate a quad:** convex; area ≥ 20% of the image; each interior angle within 30°–150°; no two corners closer than 5% of the diagonal. If invalid, use the image corners and ask the user to adjust.
- `orderCorners` can tie on near-45° rotations. If two picks are the same point, fall back to sorting by angle around the centroid.
- **Paper presets** (optional): snap the aspect ratio to A4 (1:1.414), Letter (1:1.294) or a receipt (free) when within 3%.

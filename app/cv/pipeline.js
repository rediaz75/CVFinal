// Smart Document Scanner: computer-vision pipeline (classic script, loaded by scanner.worker.js via importScripts).
// Pure functions of (cv, Mat, ...). No DOM, no I/O. Every Mat, MatVector and contours.get(i) created here is deleted
// in a finally block; functions that return a Mat say so, and the caller deletes it.
//
//   detectPage(cv, rgba, opts)            -> { corners: [TL, TR, BR, BL] | null, method: 'edges'|'threshold'|null }
//   warpAndClean(cv, rgba, corners, opts) -> new cv.Mat (caller deletes): CV_8UC1 for 'bw'/'gray', CV_8UC4 for 'color'
//   orderCorners(points), defaultCorners(w, h), isValidQuad(corners, w, h), outputSize(corners, imgW, imgH)
//
// Method (see how-it-works.html): grayscale -> Gaussian blur -> Canny -> dilate -> external contours ->
// Douglas-Peucker (approxPolyDP) -> largest convex quadrilateral -> perspective transform -> adaptive threshold.
'use strict';

// Order 4 points as [TL, TR, BR, BL] (sum / difference rule).
function orderCorners(pts) {
  const s = pts.map((p) => p.x + p.y), d = pts.map((p) => p.y - p.x);
  const at = (arr, f) => pts[arr.indexOf(f(...arr))];
  const out = [at(s, Math.min), at(d, Math.min), at(s, Math.max), at(d, Math.max)];
  // Degenerate (e.g. a 45-degree diamond): fall back to angle sort around the centroid.
  if (new Set(out).size === 4) return out.map((p) => ({ x: p.x, y: p.y }));
  const cx = pts.reduce((a, p) => a + p.x, 0) / 4, cy = pts.reduce((a, p) => a + p.y, 0) / 4;
  const sorted = [...pts].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const start = sorted.indexOf(sorted.reduce((m, p) => (p.x + p.y < m.x + m.y ? p : m)));
  return [0, 1, 2, 3].map((k) => ({ ...sorted[(start + k) % 4] }));
}

// Fallback when no page is found: the image corners inset by 5%, so the user can drag them.
function defaultCorners(w, h) {
  const ix = Math.round(w * 0.05), iy = Math.round(h * 0.05);
  return [{ x: ix, y: iy }, { x: w - 1 - ix, y: iy }, { x: w - 1 - ix, y: h - 1 - iy }, { x: ix, y: h - 1 - iy }];
}

// Convex, inside the image (with a small tolerance), and not tiny.
function isValidQuad(c, w, h) {
  if (!Array.isArray(c) || c.length !== 4) return false;
  if (c.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < -2 || p.y < -2 || p.x > w + 2 || p.y > h + 2)) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], d = c[(i + 2) % 4];
    const cross = (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x);
    if (Math.abs(cross) < 1e-6) return false;
    if (sign === 0) sign = Math.sign(cross); else if (Math.sign(cross) !== sign) return false;
  }
  const area = Math.abs(c.reduce((a, p, i) => a + p.x * c[(i + 1) % 4].y - c[(i + 1) % 4].x * p.y, 0)) / 2;
  return area >= 0.01 * w * h;
}

// True width/height ratio of a photographed rectangle (Zhang & He, "Whiteboard scanning and image enhancement",
// Digital Signal Processing 17(2), 2007): estimates the focal length from the quad, assuming square pixels and the
// principal point at the image centre (u0, v0). Returns null when the estimate is degenerate.
function rectangleAspect([tl, tr, br, bl], u0, v0) {
  const m1 = [tl.x, tl.y, 1], m2 = [tr.x, tr.y, 1], m3 = [bl.x, bl.y, 1], m4 = [br.x, br.y, 1];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const k2 = dot(cross(m1, m4), m3) / dot(cross(m2, m4), m3);
  const k3 = dot(cross(m1, m4), m2) / dot(cross(m3, m4), m2);
  const n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]);
  if (![k2, k3, ...n2, ...n3].every(Number.isFinite)) return null;
  // Nearly parallel sides (no perspective): the plain side ratio is exact.
  if (Math.abs(n2[2]) < 1e-9 || Math.abs(n3[2]) < 1e-9) return Math.hypot(n2[0], n2[1]) / Math.hypot(n3[0], n3[1]);
  const f2 = -((n2[0] - u0 * n2[2]) * (n3[0] - u0 * n3[2]) + (n2[1] - v0 * n2[2]) * (n3[1] - v0 * n3[2])) / (n2[2] * n3[2]);
  if (!(f2 > 0)) return null;
  const f = Math.sqrt(f2);
  const len = (n) => Math.hypot((n[0] - u0 * n[2]) / f, (n[1] - v0 * n[2]) / f, n[2]);
  const r = len(n2) / len(n3);
  return Number.isFinite(r) && r > 0.05 && r < 20 ? r : null;
}

// Output size of the flattened page. With the image size, the aspect ratio is corrected for perspective
// (rectangleAspect); the longer measured side keeps its length. Falls back to the longest-side rule.
function outputSize([tl, tr, br, bl], imageW, imageH) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = Math.max(dist(tl, tr), dist(bl, br)), h = Math.max(dist(tl, bl), dist(tr, br));
  // The focal-length fit is ill-conditioned under weak perspective, where the longest-side rule is already accurate,
  // so correct only when opposite sides differ by more than 12%.
  const skew = Math.max(dist(tl, tr) / dist(bl, br), dist(bl, br) / dist(tl, tr), dist(tl, bl) / dist(tr, br), dist(tr, br) / dist(tl, bl));
  const r = imageW && imageH && skew > 1.12 ? rectangleAspect([tl, tr, br, bl], imageW / 2, imageH / 2) : null;
  // Only trust the estimate when it stays within a factor of 2 of the naive ratio (guards against bad focal fits).
  if (r && r / (w / h) < 2 && (w / h) / r < 2) {
    return w >= h ? { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(w / r)) }
      : { w: Math.max(1, Math.round(h * r)), h: Math.max(1, Math.round(h)) };
  }
  return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
}

// Largest convex 4-gon among the external contours of a binary Mat. Returns 8 numbers (x,y)*4 or null.
function largestQuad(cv, binary, minArea, maxArea = Infinity) {
  const contours = new cv.MatVector(), hierarchy = new cv.Mat();
  let best = null, bestArea = minArea;
  try {
    cv.findContours(binary, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i), approx = new cv.Mat(), hull = new cv.Mat();
      try {
        const peri = cv.arcLength(cnt, true);
        // Try a few Douglas-Peucker tolerances: noisy edges need a looser epsilon to collapse to 4 points.
        for (const eps of [0.02, 0.03, 0.05]) {
          cv.approxPolyDP(cnt, approx, eps * peri, true);
          if (approx.rows === 4) break;
        }
        if (approx.rows !== 4) {
          // Slightly rounded or clipped corners: approximate the convex hull instead.
          cv.convexHull(cnt, hull, false, true);
          const hp = cv.arcLength(hull, true);
          for (const eps of [0.02, 0.04, 0.06]) {
            cv.approxPolyDP(hull, approx, eps * hp, true);
            if (approx.rows === 4) break;
          }
        }
        const area = approx.rows === 4 ? cv.contourArea(approx) : 0;
        if (approx.rows === 4 && cv.isContourConvex(approx) && area > bestArea && area < maxArea) {
          bestArea = area; best = Array.from(approx.data32S);
        }
      } finally { cnt.delete(); approx.delete(); hull.delete(); }
    }
    return best;
  } finally { contours.delete(); hierarchy.delete(); }
}

// Find the page. Works on a downscaled copy (maxSide) for speed, returns corners in the INPUT's pixel coordinates.
function detectPage(cv, rgba, { maxSide = 1000, canny = [75, 200], minAreaFrac = 0.1 } = {}) {
  const mats = []; const t = (m) => (mats.push(m), m);
  try {
    const scale = Math.min(1, maxSide / Math.max(rgba.cols, rgba.rows));
    const small = t(new cv.Mat());
    cv.resize(rgba, small, new cv.Size(0, 0), scale, scale, cv.INTER_AREA);
    const gray = t(new cv.Mat()); cv.cvtColor(small, gray, cv.COLOR_RGBA2GRAY);
    const blur = t(new cv.Mat()); cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
    const minArea = minAreaFrac * small.cols * small.rows;
    // A quad covering ~the whole frame is the image border itself (e.g. a flat image), not a page.
    const maxArea = 0.97 * small.cols * small.rows;
    const kernel = t(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3)));

    // Strategy 1: Canny edges (closed with a dilation) -> contours -> quad.
    const edges = t(new cv.Mat()); cv.Canny(blur, edges, canny[0], canny[1]);
    cv.dilate(edges, edges, kernel);
    let best = largestQuad(cv, edges, minArea, maxArea), method = best ? 'edges' : null;

    // Strategy 2: a bright page on a darker desk -> Otsu threshold + morphological close -> contours -> quad.
    if (!best) {
      const bin = t(new cv.Mat());
      cv.threshold(blur, bin, 0, 255, cv.THRESH_BINARY | cv.THRESH_OTSU);
      const big = t(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(9, 9)));
      cv.morphologyEx(bin, bin, cv.MORPH_CLOSE, big);
      best = largestQuad(cv, bin, minArea, maxArea); method = best ? 'threshold' : null;
    }
    if (!best) return { corners: null, method: null };
    const pts = [0, 2, 4, 6].map((i) => ({ x: best[i] / scale, y: best[i + 1] / scale }));
    return { corners: orderCorners(pts), method };
  } finally { mats.forEach((m) => m.delete()); }
}

// Flatten the quad and clean it up. mode: 'bw' (adaptive threshold), 'gray' (contrast-normalized), 'color'.
// Returns a NEW Mat; the caller deletes it.
function warpAndClean(cv, rgba, corners, { mode = 'bw', blockSize, C = 10 } = {}) {
  const [tl, tr, br, bl] = corners;
  const { w, h } = outputSize(corners, rgba.cols, rgba.rows);
  const mats = []; const t = (m) => (mats.push(m), m);
  try {
    const src = t(cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y]));
    const dst = t(cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w - 1, 0, w - 1, h - 1, 0, h - 1]));
    const M = t(cv.getPerspectiveTransform(src, dst));
    const flat = t(new cv.Mat());
    cv.warpPerspective(rgba, flat, M, new cv.Size(w, h), cv.INTER_LINEAR, cv.BORDER_REPLICATE, new cv.Scalar());
    if (mode === 'color') { mats.splice(mats.indexOf(flat), 1); return flat; }   // hand ownership to the caller
    const gray = t(new cv.Mat()); cv.cvtColor(flat, gray, cv.COLOR_RGBA2GRAY);
    if (mode === 'gray') {
      const out = new cv.Mat();
      cv.normalize(gray, out, 0, 255, cv.NORM_MINMAX);
      return out;
    }
    // Black & white: block size about 1/40 of the short side (odd, >= 3) handles uneven light.
    const bs = blockSize ?? (Math.max(3, Math.round(Math.min(w, h) / 40)) | 1);
    const smooth = t(new cv.Mat()); cv.GaussianBlur(gray, smooth, new cv.Size(3, 3), 0);
    const bw = new cv.Mat();
    cv.adaptiveThreshold(smooth, bw, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, bs, C);
    // The page edge itself thresholds to a dashed black line: paint a thin white margin (~0.8% of the short side).
    const m = Math.max(2, Math.round(Math.min(w, h) * 0.008));
    cv.rectangle(bw, new cv.Point(0, 0), new cv.Point(w - 1, h - 1), new cv.Scalar(255), 2 * m);
    return bw;
  } finally { mats.forEach((m) => m.delete()); }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { detectPage, warpAndClean, orderCorners, defaultCorners, isValidQuad, outputSize, rectangleAspect };
}

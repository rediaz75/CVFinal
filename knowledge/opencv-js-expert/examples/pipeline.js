// Reference implementation of the scanner's CV steps, used by examples 02 and 03.
// Every Mat created here is deleted in a finally block.

// Order 4 points as [TL, TR, BR, BL].
function orderCorners(pts) {
  const s = pts.map((p) => p.x + p.y), d = pts.map((p) => p.y - p.x);
  const at = (arr, f) => pts[arr.indexOf(f(...arr))];
  return [at(s, Math.min), at(d, Math.min), at(s, Math.max), at(d, Math.max)];
}

// Find the page: returns 4 ordered corners in the input's pixel coordinates, or null.
function detectQuad(cv, rgba, { maxSide = 1000, canny = [75, 200], minAreaFrac = 0.1 } = {}) {
  const mats = []; const t = (m) => (mats.push(m), m);
  try {
    const scale = Math.min(1, maxSide / Math.max(rgba.cols, rgba.rows));
    const small = t(new cv.Mat());
    cv.resize(rgba, small, new cv.Size(0, 0), scale, scale, cv.INTER_AREA);
    const gray = t(new cv.Mat()); cv.cvtColor(small, gray, cv.COLOR_RGBA2GRAY);
    const blur = t(new cv.Mat()); cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
    const edges = t(new cv.Mat()); cv.Canny(blur, edges, canny[0], canny[1]);
    const kernel = t(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3)));
    cv.dilate(edges, edges, kernel);
    const contours = t(new cv.MatVector()); const hierarchy = t(new cv.Mat());
    cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    let best = null, bestArea = minAreaFrac * small.cols * small.rows;
    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i); const approx = new cv.Mat();
      try {
        cv.approxPolyDP(cnt, approx, 0.02 * cv.arcLength(cnt, true), true);
        const area = cv.contourArea(approx);
        if (approx.rows === 4 && cv.isContourConvex(approx) && area > bestArea) {
          bestArea = area; best = Array.from(approx.data32S);
        }
      } finally { cnt.delete(); approx.delete(); }
    }
    if (!best) return null;
    const pts = [0, 2, 4, 6].map((i) => ({ x: best[i] / scale, y: best[i + 1] / scale }));
    return orderCorners(pts);
  } finally { mats.forEach((m) => m.delete()); }
}

// Warp the quad flat and clean it to black and white. Returns a NEW Mat (caller deletes).
function warpAndClean(cv, rgba, corners, { blockSize, C = 10 } = {}) {
  const [tl, tr, br, bl] = corners;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = Math.max(1, Math.round(Math.max(dist(tl, tr), dist(bl, br))));
  const h = Math.max(1, Math.round(Math.max(dist(tl, bl), dist(tr, br))));
  const mats = []; const t = (m) => (mats.push(m), m);
  try {
    const src = t(cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y]));
    const dst = t(cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w - 1, 0, w - 1, h - 1, 0, h - 1]));
    const M = t(cv.getPerspectiveTransform(src, dst));
    const flat = t(new cv.Mat());
    cv.warpPerspective(rgba, flat, M, new cv.Size(w, h), cv.INTER_LINEAR, cv.BORDER_REPLICATE, new cv.Scalar());
    const gray = t(new cv.Mat()); cv.cvtColor(flat, gray, cv.COLOR_RGBA2GRAY);
    const bs = blockSize ?? (Math.max(3, Math.round(Math.min(w, h) / 40)) | 1);
    const bw = new cv.Mat();
    cv.adaptiveThreshold(gray, bw, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, bs, C);
    return bw;
  } finally { mats.forEach((m) => m.delete()); }
}

// Draw a synthetic "photo": dark textured desk, white page at `corners`, dark text lines on the page,
// and a smooth shading gradient (uneven light). Returns an RGBA Mat (caller deletes).
function makeSyntheticPhoto(cv, W, H, corners) {
  const img = new cv.Mat(H, W, cv.CV_8UC4, new cv.Scalar(60, 50, 45, 255));
  const page = cv.matFromArray(4, 1, cv.CV_32SC2, corners.flatMap((p) => [p.x, p.y]));
  const pv = new cv.MatVector(); pv.push_back(page);
  cv.fillPoly(img, pv, new cv.Scalar(235, 235, 230, 255));
  page.delete(); pv.delete();
  // text lines: interpolate along the page's left and right edges
  const [tl, tr, br, bl] = corners;
  const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  for (let k = 0.15; k < 0.9; k += 0.07) {
    const a = lerp(tl, bl, k), b = lerp(tr, br, k);
    const p1 = lerp(a, b, 0.12), p2 = lerp(a, b, 0.75 + 0.1 * Math.sin(k * 20));
    cv.line(img, new cv.Point(Math.round(p1.x), Math.round(p1.y)), new cv.Point(Math.round(p2.x), Math.round(p2.y)), new cv.Scalar(30, 30, 30, 255), 3);
  }
  // uneven lighting: darken toward the right by up to 70 levels
  const data = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, f = 70 * x / W;
    data[i] = Math.max(0, data[i] - f); data[i + 1] = Math.max(0, data[i + 1] - f); data[i + 2] = Math.max(0, data[i + 2] - f);
  }
  return img;
}

// Smart Document Scanner: scanner engine worker (CLASSIC worker; importScripts does not work in module workers).
// Loads opencv.js once, then answers requests from scanner-client.js. All cv.* calls in the app happen here.
//
// Protocol v1 (frozen, see docs/decisions.md D-06):
//   worker -> page, once:  {type:'ready', version}  or  {type:'init-error', error:{name, message}}
//   page -> worker:        {id, type:'detect'|'scan'|'stats', payload}
//     detect payload {blob}                       -> result {corners: [{x,y}*4] | null, method, width, height}
//     scan   payload {blob, corners, mode}         -> result {blob, thumb, width, height, mode}
//     stats  payload {}                            -> result {heapBytes}
//   worker -> page:        {id, ok:true, result} | {id, ok:false, error:{name, message}}
// Coordinates are pixels of the decoded, EXIF-oriented image, downscaled so the long side is <= MAX_SIDE.
'use strict';

const MAX_SIDE = 3000;      // bounds memory: a 3000x2250 RGBA Mat is ~27 MB on the Wasm heap
const THUMB_W = 320;

let loadError = null;
try {
  importScripts('vendor/opencv-4.12.0/opencv.js', 'cv/pipeline.js');
} catch (e) {
  loadError = e;
}

// opencv.js 4.12 exposes a thenable Module object: delete `then` before resolving, or the Promise never settles.
function getCv() {
  return new Promise((resolve, reject) => {
    if (loadError || !self.cv) return reject(loadError || new Error('opencv.js did not define cv'));
    const g = self.cv;
    const done = (m) => { if (!(m instanceof Promise) && typeof m.then === 'function') delete m.then; resolve(m); };
    if (g instanceof Promise) return g.then(done, reject);
    if (g.Mat) return done(g);
    g.onRuntimeInitialized = () => done(g);
  });
}

const ready = getCv();
ready.then(
  (cv) => {
    const m = /Version control:\s*(\S+)/.exec(cv.getBuildInformation());
    self.postMessage({ type: 'ready', version: m ? m[1] : 'unknown' });
  },
  (e) => self.postMessage({ type: 'init-error', error: { name: e.name || 'Error', message: String(e.message || e) } }),
);

// Blob -> ImageData (EXIF orientation applied by createImageBitmap's default 'from-image').
async function decode(blob) {
  let bmp = await createImageBitmap(blob);
  const big = Math.max(bmp.width, bmp.height);
  if (big > MAX_SIDE) {
    const s = MAX_SIDE / big, w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
    bmp.close();
    bmp = await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
  }
  const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d');
  g.drawImage(bmp, 0, 0); bmp.close();
  return g.getImageData(0, 0, c.width, c.height);
}

// Copy a Mat (1 or 4 channels) out of the Wasm heap into an ImageData. Does not delete `mat`.
function matToImageData(cv, mat) {
  if (mat.channels() === 4) return new ImageData(new Uint8ClampedArray(mat.data), mat.cols, mat.rows);
  const rgba = new cv.Mat();
  try {
    cv.cvtColor(mat, rgba, cv.COLOR_GRAY2RGBA);
    return new ImageData(new Uint8ClampedArray(rgba.data), rgba.cols, rgba.rows);
  } finally { rgba.delete(); }
}

async function encode(imageData, mode) {
  const c = new OffscreenCanvas(imageData.width, imageData.height);
  c.getContext('2d').putImageData(imageData, 0, 0);
  const blob = await c.convertToBlob(mode === 'color' ? { type: 'image/jpeg', quality: 0.9 } : { type: 'image/png' });
  const tw = Math.min(THUMB_W, imageData.width), th = Math.max(1, Math.round(imageData.height * tw / imageData.width));
  const tc = new OffscreenCanvas(tw, th), tg = tc.getContext('2d');
  tg.imageSmoothingQuality = 'high';
  tg.drawImage(c, 0, 0, tw, th);
  const thumb = await tc.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
  return { blob, thumb };
}

const handlers = {
  async detect({ blob }) {
    const cv = await ready;
    const img = await decode(blob);
    const rgba = cv.matFromImageData(img);
    try {
      const { corners, method } = detectPage(cv, rgba);
      return { corners, method, width: img.width, height: img.height };
    } finally { rgba.delete(); }
  },
  async scan({ blob, corners, mode = 'bw' }) {
    const cv = await ready;
    const img = await decode(blob);
    if (!isValidQuad(corners, img.width, img.height)) throw Object.assign(new Error('The corners do not form a valid page outline.'), { name: 'InvalidCorners' });
    let out;
    const rgba = cv.matFromImageData(img);
    try {
      const result = warpAndClean(cv, rgba, corners, { mode });
      try { out = matToImageData(cv, result); } finally { result.delete(); }
    } finally { rgba.delete(); }
    // All Mats are deleted before the (async) encode.
    const { blob: scanBlob, thumb } = await encode(out, mode);
    return { blob: scanBlob, thumb, width: out.width, height: out.height, mode };
  },
  async stats() {
    const cv = await ready;
    return { heapBytes: cv.HEAPU8.length };
  },
};

self.onmessage = async ({ data }) => {
  const { id, type, payload } = data || {};
  try {
    const fn = handlers[type];
    if (!fn) throw Object.assign(new Error(`Unknown request type: ${type}`), { name: 'BadRequest' });
    self.postMessage({ id, ok: true, result: await fn(payload || {}) });
  } catch (e) {
    self.postMessage({ id, ok: false, error: { name: e.name || 'Error', message: String(e.message || e) } });
  }
};

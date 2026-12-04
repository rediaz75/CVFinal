// Classic worker: importScripts works here (it does not in module workers).
importScripts('/vendor/opencv-4.12.0/opencv.js');
function getCv() {
  return new Promise((resolve) => {
    const g = self.cv;
    const done = (m) => { if (!(m instanceof Promise) && typeof m.then === 'function') delete m.then; resolve(m); };
    if (g instanceof Promise) return g.then(done);
    if (g && g.Mat) return done(g);
    g.onRuntimeInitialized = () => done(g);
  });
}
const ready = getCv().then((cv) => { self.postMessage({ type: 'ready', version: cv.getBuildInformation().match(/Version control:\s*(\S+)/)?.[1] ?? 'unknown' }); return cv; });

const handlers = {
  ping: async () => 'pong',
  // Sum the bytes of a transferred buffer with OpenCV (proves cv runs in the worker and the buffer arrived).
  sum: async ({ buffer, width, height }) => {
    const cv = await ready;
    const mat = cv.matFromArray(height, width, cv.CV_8UC1, new Uint8Array(buffer));
    try { return cv.sumElems ? cv.sumElems(mat)[0] : cv.mean(mat)[0] * width * height; } finally { mat.delete(); }
  },
  // Simulates a stuck cv call: a synchronous busy loop that never yields.
  hang: async () => { for (;;) {} },
};

self.onmessage = async ({ data: { id, type, payload } }) => {
  try {
    const result = await handlers[type](payload);
    self.postMessage({ id, ok: true, result });
  } catch (e) {
    self.postMessage({ id, ok: false, error: { name: e.name, message: String(e.message || e) } });
  }
};

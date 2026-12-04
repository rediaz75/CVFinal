// Loads opencv.js in a classic worker and runs one cv call. Reports how far it got.
self.onerror = (e) => { self.postMessage({ stage: 'error', message: String(e.message || e) }); };
try {
  importScripts('/vendor/opencv-4.12.0/opencv.js');
  self.postMessage({ stage: 'script-loaded' });
  const g = self.cv;
  const done = (cv) => { try { const m = new cv.Mat(2, 2, cv.CV_8UC1); m.delete(); self.postMessage({ stage: 'cv-works' }); } catch (e) { self.postMessage({ stage: 'error', message: String(e.message || e) }); } };
  if (g.Mat) done(g); else g.onRuntimeInitialized = () => done(g);
  setTimeout(() => self.postMessage({ stage: 'timeout' }), 8000);
} catch (e) { self.postMessage({ stage: 'error', message: String(e.message || e) }); }

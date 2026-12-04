// Classic worker: opencv.js + the reference pipeline from the opencv-js-expert knowledge (mounted at /cv/).
importScripts('/vendor/opencv-4.12.0/opencv.js', '/cv/get-cv.js', '/cv/pipeline.js');
const ready = getCv().then((cv) => (self.postMessage({ type: 'ready' }), cv));
self.onmessage = async ({ data: { id, bitmap } }) => {
  const cv = await ready;
  const c = new OffscreenCanvas(bitmap.width, bitmap.height), g = c.getContext('2d');
  g.drawImage(bitmap, 0, 0); bitmap.close();
  const rgba = cv.matFromImageData(g.getImageData(0, 0, c.width, c.height));
  try {
    const corners = detectQuad(cv, rgba);
    self.postMessage({ id, ok: true, corners, heap: cv.HEAPU8.length });
  } catch (e) { self.postMessage({ id, ok: false, error: String(e) }); } finally { rgba.delete(); }
};

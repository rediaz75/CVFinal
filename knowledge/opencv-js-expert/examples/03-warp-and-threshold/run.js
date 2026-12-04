// Run: node knowledge/opencv-js-expert/examples/03-warp-and-threshold/run.js
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r, logs } = await runPage({ dir: path.join(__dirname, '..'), page: '03-warp-and-threshold/index.html', withOpenCv: true });
  console.log(JSON.stringify(r));
  if (r.error) { console.log(logs.join('\n')); process.exit(1); }
  // Expected size from the ground-truth corners: max of opposite edge lengths.
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const T = [[420, 180], [1230, 260], [1320, 1050], [300, 980]];
  const ew = Math.max(d(T[0], T[1]), d(T[3], T[2])), eh = Math.max(d(T[0], T[3]), d(T[1], T[2]));
  check('output size matches the page (±1%)', Math.abs(r.outSize.w - ew) / ew < 0.01 && Math.abs(r.outSize.h - eh) / eh < 0.01, `${r.outSize.w}x${r.outSize.h} vs ${Math.round(ew)}x${Math.round(eh)}`);
  check('output is single-channel', r.channels === 1);
  check('output is pure black and white', JSON.stringify(r.uniqueValues) === '[0,255]', JSON.stringify(r.uniqueValues));
  check('paper is white despite uneven light', r.whiteFraction > 0.8 && r.whiteFraction < 0.99, `white ${r.whiteFraction}`);
  check('text lines survive as black rows', r.rowsThatAreMostlyBlack >= 10, `${r.rowsThatAreMostlyBlack} rows`);
})();

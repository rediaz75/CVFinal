// Run: node knowledge/opencv-js-expert/examples/02-find-page-quad/run.js
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r, logs } = await runPage({ dir: path.join(__dirname, '..'), page: '02-find-page-quad/index.html', withOpenCv: true });
  console.log(JSON.stringify(r));
  if (r.error) { console.log(logs.join('\n')); process.exit(1); }
  check('a 4-corner page was found', Array.isArray(r.found) && r.found.length === 4);
  check('every corner within 2% of the image diagonal', r.maxErrorPctOfDiagonal <= 2, `max error ${r.maxErrorPx}px = ${r.maxErrorPctOfDiagonal}%`);
  check('100 more detections did not grow the heap (no Mat leak)', r.heapGrowthOver100Runs === 0, `${r.heapGrowthOver100Runs} bytes`);
})();

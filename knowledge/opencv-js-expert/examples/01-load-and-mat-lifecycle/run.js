// Run: node knowledge/opencv-js-expert/examples/01-load-and-mat-lifecycle/run.js
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r, logs } = await runPage({ dir: path.join(__dirname, '..'), page: '01-load-and-mat-lifecycle/index.html', withOpenCv: true });
  console.log(JSON.stringify(r, null, 2));
  if (r.error) { console.log(logs.join('\n')); process.exit(1); }
  check('cv became ready', r.readyMs >= 0);
  check('Mat holds the data', JSON.stringify(r.matInfo.data) === '[1,2,3,4]');
  check('isDeleted() is true after delete()', r.isDeletedAfterDelete === true);
  check('using a deleted Mat throws', r.useAfterDelete !== 'no error', r.useAfterDelete);
  check('MatVector.get() returns a separate Mat', r.getReturnsSeparateObject);
  check('heap stays flat when every Mat is deleted', r.heapGrowthWithDelete === 0, `${r.heapGrowthWithDelete} bytes`);
  check('heap grows when Mats are not deleted', r.heapGrowthWithoutDelete > 0, `${r.heapGrowthWithoutDelete} bytes`);
  check('heap does not shrink after cleanup', r.heapAfterCleanup >= r.heapBytes + r.heapGrowthWithoutDelete);
})();

// Run: node knowledge/wasm-expert/examples/01-memory-grow-detach/run.js
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r } = await runPage({ dir: path.join(__dirname, '..'), page: '01-memory-grow-detach/index.html' });
  console.log(JSON.stringify(r));
  check('exported add(40, 2) === 42', r.add === 42);
  check('exports are add:function and mem:memory', JSON.stringify(r.exports) === '["add:function","mem:memory"]');
  check('grow(2) returns the previous size (1 page)', r.growReturnsPrevious === 1);
  check('memory is now 3 pages (192 KiB)', r.pagesAfter === 3);
  check('the old view is detached (length 0) after grow', r.oldViewLengthAfterGrow === 0);
  check('even grow(0) detaches', r.oldViewLengthAfterGrow0 === 0);
  check('data survives in the new buffer', r.dataKept === 99);
  check('growing past maximum throws RangeError', r.overMax === 'RangeError');
  check('there is no shrink()', r.hasShrink === false);
})();

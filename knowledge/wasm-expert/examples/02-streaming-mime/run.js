// Run: node knowledge/wasm-expert/examples/02-streaming-mime/run.js
// The server sends add.wasm as application/wasm and the same bytes as text/plain (.bin).
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r } = await runPage({ dir: path.join(__dirname, '..'), page: '02-streaming-mime/index.html', mime: { '.bin': 'text/plain' } });
  console.log(JSON.stringify(r, null, 1));
  check('application/wasm → streaming path works', r.correctMime.path === 'streaming' && r.correctMime.add === 5);
  check('text/plain → instantiateStreaming rejects with TypeError', /^TypeError/.test(r.wrongMime.streamingError || ''), r.wrongMime.streamingError);
  check('ArrayBuffer fallback still instantiates', r.wrongMime.path === 'arraybuffer-fallback' && r.wrongMime.add === 5);
})();

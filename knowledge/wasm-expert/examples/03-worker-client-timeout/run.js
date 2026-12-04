// Run: node knowledge/wasm-expert/examples/03-worker-client-timeout/run.js
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r, logs } = await runPage({ dir: path.join(__dirname, '..'), page: '03-worker-client-timeout/index.html', withOpenCv: true });
  console.log(JSON.stringify(r, null, 1));
  if (r.error) { console.log(logs.join('\n')); process.exit(1); }
  check('worker answers ping', r.ping === 'pong');
  check('opencv.js loaded in a classic worker via importScripts', r.ready && r.ready.type === 'ready', `version ${r.ready && r.ready.version}`);
  check('cv in the worker summed the transferred buffer', r.sum === 20000, String(r.sum));
  check('sender buffer is detached after transfer', r.senderByteLengthAfterTransfer === 0);
  check('hung job rejects with TimeoutError', /^TimeoutError/.test(r.hang), r.hang);
  check('main thread kept running during the hang', r.mainThreadTicksDuringHang >= 20, `${r.mainThreadTicksDuringHang} timer ticks`);
  check('a fresh worker was spawned and answers', r.pingAfterRespawn === 'pong' && r.spawns === 2);
})();

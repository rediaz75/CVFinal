// Run: node knowledge/indexeddb-expert/examples/02-atomic-save-blobs/run.js
// Phase 1 saves; then the SAME browser context loads the page again (a real reload) and reads it back.
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const s = await runPage({ dir: path.join(__dirname, '..'), page: '02-atomic-save-blobs/index.html', keepOpen: true });
  const r1 = s.result; console.log('phase1', JSON.stringify(r1));
  await s.page.goto(`${s.url}/02-atomic-save-blobs/index.html#after-reload`);
  await s.page.reload();
  await s.page.waitForFunction(() => window.result !== undefined);
  const r2 = await s.page.evaluate(() => window.result); console.log('phase2', JSON.stringify(r2));
  await s.close();
  check('save committed and storage usage grew by about 1 MB', r1.usageGrewBytes >= 1000000, `${r1.usageGrewBytes} bytes`);
  check('a failing request aborts the whole two-store transaction', r1.duplicate === 'ConstraintError', r1.duplicate);
  check('no orphan image after the rollback', r1.orphanImageExists === false);
  check('put after an await while a request is pending → TransactionInactiveError', r1.putWhileInactive === 'TransactionInactiveError', r1.putWhileInactive);
  check('put after the tx auto-committed → InvalidStateError', r1.putAfterCommit === 'InvalidStateError', r1.putAfterCommit);
  check('after reload the metadata is there', r2.title === 'Receipt');
  check('thumbnail comes back as a Blob with its type', r2.thumbIsBlob && r2.thumbType === 'image/webp');
  check('full image Blob has identical bytes (SHA-256)', r2.imageSha === r1.imageSha && r2.imageSize === 1 << 20, r2.imageSha.slice(0, 16) + '…');
})();

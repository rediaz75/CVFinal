// Run: node knowledge/frontend-engineer/examples/03-upload-decode-encode/run.js   (python3 make-exif-jpeg.py makes the input)
const path = require('path');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const { result: r } = await runPage({ dir: __dirname, setup: async (page) => {
    page.once('load', async () => { await page.waitForFunction(() => window.ready); await page.setInputFiles('#file', path.join(__dirname, 'sideways.jpg')); });
  } });
  console.log(JSON.stringify(r));
  check('default decode applies EXIF: 100×200 with red on top', r.fromImage.w === 100 && r.fromImage.h === 200 && r.fromImage.top === 'red', JSON.stringify(r.fromImage));
  // MEASURED: MDN documents 'none' as "ignoring any metadata about the orientation", but this Chromium still applies
  // EXIF for 'none' (the value appears to be deprecated; verify). Do not rely on 'none' to get raw sensor pixels.
  check("Chromium applies EXIF even with imageOrientation:'none'", r.none.w === 100 && r.none.h === 200, JSON.stringify(r.none));
  check('resizeWidth keeps the aspect ratio (50×100)', r.thumb.w === 50 && r.thumb.h === 100, JSON.stringify(r.thumb));
  check('convertToBlob gives image/webp in Chromium', r.encoded.webp === 'image/webp');
  check('unsupported type silently falls back to image/png (check blob.type!)', r.encoded.unsupportedFallsBackTo === 'image/png');
  check('object URL works, then fails after revokeObjectURL', r.fetchBeforeRevoke === true && r.fetchAfterRevoke === 'TypeError', r.fetchAfterRevoke);
})();

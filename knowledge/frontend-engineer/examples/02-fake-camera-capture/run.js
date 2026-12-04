// Run: node knowledge/frontend-engineer/examples/02-fake-camera-capture/run.js   (needs ffmpeg once: ./make-y4m.sh)
const path = require('path'); const fs = require('fs');
const { runPage, check } = require('../../../_tools/run-page');
(async () => {
  const y4m = path.join(__dirname, 'page.y4m');
  if (!fs.existsSync(y4m)) throw new Error('run make-y4m.sh first');
  const granted = await runPage({ dir: __dirname, launchArgs: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`] });
  // Same fake camera, but the server forbids it with Permissions-Policy (what our _headers would do on a page that
  // must not use the camera). getUserMedia must reject, and the UI must fall back to Upload Photo.
  const denied = await runPage({ dir: __dirname, headers: () => ({ 'Permissions-Policy': 'camera=()' }),
    launchArgs: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`] });
  console.log('granted', JSON.stringify(granted.result)); console.log('denied ', JSON.stringify(denied.result));
  const g = granted.result;
  check('127.0.0.1 is a secure context (camera allowed)', g.secureContext === true);
  check('frame comes from the y4m (640×480)', g.frame && g.frame.width === 640 && g.frame.height === 480, JSON.stringify(g.frame));
  check('the white page is in the middle, the desk is dark', g.centerLum > 240 && g.cornerLum < 70, `center ${g.centerLum}, corner ${g.cornerLum}`);
  check('frame encoded to a JPEG Blob', g.blob && g.blob.type === 'image/jpeg' && g.blob.bytes > 1000);
  check('track is ended after stop()', g.trackStateAfterStop === 'ended');
  check('camera blocked by Permissions-Policy → NotAllowedError (show Upload Photo)', denied.result.error === 'NotAllowedError', denied.result.error);
})();

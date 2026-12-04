// Run: node knowledge/netlify-deploy-engineer/examples/02-headers-served-locally/run.js
// Emulates Netlify locally: serves the QA mini-app with the headers from 01-validate-config/_headers applied per path,
// then scans a fixture in Chromium. Proves the real CSP/Permissions-Policy don't break opencv.js in the worker.
const path = require('path'); const fs = require('fs'); const http = require('http');
const { start, chromium, VENDOR, check } = require('../../../_tools/run-page');
const { parseHeaders, headersFor } = require('../01-validate-config/headers-parser');
const K = path.join(__dirname, '../../..');
(async () => {
  const rules = parseHeaders(fs.readFileSync(path.join(__dirname, '../01-validate-config/_headers'), 'utf8'));
  const srv = await start({ root: path.join(K, 'qa-test-engineer/examples/app'), headers: (p) => headersFor(rules, p),
    mounts: { '/vendor/': VENDOR + '/', '/cv/': path.join(K, 'opencv-js-expert/examples') + '/' } });
  const head = (p) => new Promise((res) => http.get(srv.url + p, (r) => { r.resume(); res(r.headers); }));
  const hIndex = await head('/index.html'), hWorker = await head('/worker.js'), hEngine = await head('/vendor/opencv-4.12.0/opencv.js');
  const browser = await chromium.launch(); const page = await browser.newPage(); const violations = [], errors = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${srv.url}/index.html`);
    await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 30000 });
    await page.setInputFiles('#file', path.join(K, 'qa-test-engineer/examples/fixtures/receipt.png'));
    await page.waitForFunction(() => document.querySelectorAll('#library li').length === 1, null, { timeout: 30000 });
    var item = await page.textContent('#library li');
  } finally { await browser.close(); await srv.close(); }
  console.log({ csp: hIndex['content-security-policy'].slice(0, 80) + '…', engineCache: hEngine['cache-control'], item, violations, errors });
  check('index.html is served with the CSP', /script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'/.test(hIndex['content-security-policy']));
  check('worker.js is served with the same CSP', hWorker['content-security-policy'] === hIndex['content-security-policy']);
  check('engine is served immutable', /immutable/.test(hEngine['cache-control']), hEngine['cache-control']);
  check('opencv.js runs in the worker under the production CSP and a scan is saved', item === 'upload · page found', item);
  check('no CSP violations or page errors', violations.length === 0 && errors.length === 0, JSON.stringify([...violations, ...errors]));
})();

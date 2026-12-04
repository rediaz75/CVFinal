// Shared harness for browser examples: serve a folder, open a page in headless Chromium,
// wait for `window.result` (set by the page), and return it together with console output.
//
//   const { runPage } = require('../../../_tools/run-page');
//   const r = await runPage({ dir: __dirname, page: 'index.html', withOpenCv: true });
//
// Options: dir, page, withOpenCv (mounts .cache/vendor at /vendor/), headers(urlPath), mime,
//          launchArgs (Chromium flags), timeout (ms), setup(page) hook, contextOptions.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('./chromium');
const { start } = require('./static-server');

const VENDOR = path.join(__dirname, '.cache', 'vendor');

async function runPage({ dir, page = 'index.html', withOpenCv = false, headers, mime, launchArgs = [],
  timeout = 60000, setup, contextOptions = {}, keepOpen = false } = {}) {
  if (withOpenCv && !fs.existsSync(path.join(VENDOR, 'opencv-4.12.0', 'opencv.js'))) {
    throw new Error('opencv.js missing: run `bash knowledge/_tools/get-opencv.sh` first');
  }
  const srv = await start({ root: dir, headers, mime, mounts: withOpenCv ? { '/vendor/': VENDOR + '/' } : {} });
  const browser = await chromium.launch({ args: launchArgs });
  const context = await browser.newContext(contextOptions);
  const p = await context.newPage();
  const logs = [];
  p.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  p.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  try {
    if (setup) await setup(p, srv.url);
    await p.goto(`${srv.url}/${page}`);
    try {
      await p.waitForFunction(() => window.result !== undefined, null, { timeout });
    } catch (e) {
      console.error('Timed out waiting for window.result. Page console:\n' + logs.join('\n'));
      throw e;
    }
    const result = await p.evaluate(() => window.result);
    if (keepOpen) return { result, logs, page: p, context, browser, url: srv.url, close: async () => { await browser.close(); await srv.close(); } };
    return { result, logs };
  } finally {
    if (!keepOpen) { await browser.close(); await srv.close(); }
  }
}

// Minimal assertion helper that prints PASS/FAIL lines and sets the exit code.
function check(label, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  — ' + detail : ''}`);
  if (!ok) process.exitCode = 1;
}

module.exports = { runPage, check, start, chromium, VENDOR };

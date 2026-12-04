// Playwright Test config for the QA knowledge examples.
// - Uses the PREINSTALLED Chromium (never `playwright install`); trace off (CLAUDE.md rule).
// - webServer starts our dependency-free static server with opencv.js and the CV reference code mounted.
const { defineConfig } = require('@playwright/test');
const path = require('path');
const y4m = path.join(__dirname, 'fixtures', 'page.y4m');
module.exports = defineConfig({
  testDir: './specs',
  timeout: 60_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4317',
    trace: 'off',
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`],
    },
  },
  webServer: {
    command: 'node ../../_tools/static-server.js app 4317 --mount /vendor/=../../_tools/.cache/vendor --mount /cv/=../../opencv-js-expert/examples',
    url: 'http://127.0.0.1:4317/index.html',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});

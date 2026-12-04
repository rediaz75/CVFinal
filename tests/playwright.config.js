// Playwright Test config for the Smart Document Scanner.
// - Runs on the PREINSTALLED Chromium (never `playwright install`), trace off.
// - webServer serves app/ with the SAME headers as Netlify (tests/tools/serve.js applies app/_headers),
//   so every test also runs under the production CSP.
const { defineConfig } = require('@playwright/test');
const path = require('path');
const PORT = 4317;
module.exports = defineConfig({
  testDir: './specs',
  outputDir: path.join(__dirname, '..', 'test-results'),
  timeout: 60_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'off', viewport: { width: 1200, height: 900 } },
  webServer: {
    command: `node tests/tools/serve.js ${PORT}`,
    cwd: path.join(__dirname, '..'),
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});

# Playwright Test: web server, actions, assertions, evaluate

**Sources (Playwright docs, v1.63):**
- "Web server": https://playwright.dev/docs/test-webserver
- "Actions" (upload files, keyboard): https://playwright.dev/docs/input
- "Assertions": https://playwright.dev/docs/test-assertions
- "Evaluating JavaScript": https://playwright.dev/docs/evaluating
- "Configuration (use)": https://playwright.dev/docs/test-use-options
- "Browsers": https://playwright.dev/docs/browsers
- "Downloads": https://playwright.dev/docs/downloads

## webServer
- "Playwright comes with a `webServer` option in the config file which gives you the ability to launch a local dev server
  before running your tests."
- Keys we use: `command`, `url` (ready when it returns "a 2xx, 3xx, 400, 401, 402, or 403 status code"),
  `reuseExistingServer: !process.env.CI`, `timeout` (default 60000). `port` is "Deprecated. Use url instead."
- Our server is `node knowledge/_tools/static-server.js <root> <port> --mount /vendor/=<dir>`: no dependencies, no
  caching (`Cache-Control: no-store`), correct `application/wasm`.

## Actions
- Upload: "You can select input files for upload using the `Locator.setInputFiles` method." Passing `[]` clears the
  selection. We clear between uploads so `change` fires again for the same file (example spec).
- Keyboard: `page.keyboard.press('Shift+ArrowDown')`, `'Control+z'`.

## Assertions
- "Prefer auto-retrying assertions whenever possible" (`await expect(locator).toHaveText(...)`, `toHaveCount`). For other
  conditions use `expect.poll` ("convert any synchronous expect to an asynchronous polling one") or `expect.toPass`.
- **Never `waitForTimeout`.** Wait for the app's own signal, for example `await expect(page.locator('#engine')).toHaveText('Ready')`
  while opencv.js loads in the worker.

## Config
- `use.colorScheme`, `use.reducedMotion` ("Emulates 'prefers-reduced-motion'"), `use.permissions`, and
  `use.launchOptions` ("Any options accepted by BrowserType.launch ... can be put into launchOptions"), which is where the
  fake camera flags go.
- Media features Playwright can't set (for example `prefers-reduced-transparency`) can be set through CDP:
  `Emulation.setEmulatedMedia({ features: [...] })` (Sable's example 01).

## Browsers (our rule)
- The docs say "Each version of Playwright needs specific versions of browser binaries" and show `npx playwright install`.
  **In this environment Chromium is preinstalled. Do not run `playwright install`.** Pin `@playwright/test` to the
  preinstalled version (1.63.0). Always run with `--trace off`.

## Downloads (export feature)
- "For every attachment downloaded by the page, `Page.download` event is emitted." "Downloaded files are deleted when the
  browser context that produced them is closed." So assert on `download.suggestedFilename()` and save it inside the test.

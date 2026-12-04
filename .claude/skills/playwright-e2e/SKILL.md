---
name: playwright-e2e
description: "End-to-end tests of the scanner in real Chromium with Playwright: file upload fixtures, fake camera via a y4m file, waiting for engine readiness, asserting detection/output, IndexedDB persistence across reloads, axe checks. Use when writing or running automated tests."
metadata:
  roster-id: S45
  owner: qa-test-engineer
  shared-by: [qa-test-engineer]
---
# Browser test automation (Playwright)

## Setup
- `@playwright/test`. In this cloud environment Chromium is preinstalled. Don't run `playwright install`. Pass `--trace off` unless debugging.
- Serve the site with `webServer: { command: 'npx serve -l 4173 .', port: 4173 }`.
- **Fake camera:**
  ```js
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                          '--use-file-for-fake-video-capture=tests/fixtures/page.y4m'] }
  ```
  Convert a test photo with `ffmpeg -loop 1 -i page.jpg -t 2 -pix_fmt yuv420p page.y4m`.

## Core tests
```js
test('upload → detect → save → persists after reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('engine-status')).toHaveText(/ready/i, { timeout: 30000 });
  await page.getByLabel('Upload photo').setInputFiles('tests/fixtures/images/a4-dark-desk.jpg');
  await expect(page.getByTestId('quad')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await expect(page.getByTestId('scan-card')).toHaveCount(1);
});
```
- Also cover:
  - manual corners when none are detected
  - mode switch
  - delete + undo
  - export download (`page.waitForEvent('download')`)
  - every error state from `states-and-error-ux`
  - axe (`@axe-core/playwright`) on each screen
- Use stable `data-testid` and accessible roles and names. Never use brittle CSS selectors.
- CI command: `npx playwright test --trace off`.

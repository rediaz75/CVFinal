// @ts-check
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const path = require('path');
const labels = require('../fixtures/labels.json');

const maxCornerError = (found, truth) => Math.max(...found.map((p, i) => Math.hypot(p.x - truth[i][0], p.y - truth[i][1])));

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('#engine')).toHaveText('Ready');          // wait for the worker's opencv.js, not a sleep
});

test('upload → page detected → saved → still there after reload', async ({ page }) => {
  await page.locator('#file').setInputFiles(path.join(__dirname, '../fixtures/receipt.png'));
  await expect(page.getByRole('status')).toHaveText('Scan saved');
  const item = page.getByRole('list', { name: 'Scans' }).getByRole('listitem');
  await expect(item).toHaveCount(1);
  const corners = JSON.parse(await item.getAttribute('data-corners'));
  const diag = Math.hypot(...labels['receipt.png'].size);
  expect(maxCornerError(corners, labels['receipt.png'].corners) / diag).toBeLessThan(0.02);   // ≤ 2% of the diagonal

  await page.reload();                                                     // persistence: IndexedDB survives reload
  await expect(page.getByRole('list', { name: 'Scans' }).getByRole('listitem')).toHaveText(['upload · page found']);
});

test('camera (fake device from page.y4m) → page detected', async ({ page }) => {
  await page.getByRole('button', { name: 'Scan with Camera' }).click();
  await expect(page.getByRole('status')).toHaveText('Scan saved');
  const corners = JSON.parse(await page.getByRole('listitem').first().getAttribute('data-corners'));
  expect(maxCornerError(corners, labels['page.y4m'].corners)).toBeLessThan(8);              // px, 640×480 frame
});

// The Wasm heap starts at 128 MiB and only grows when it runs out. A leaked 1200×900 RGBA Mat is ~4.3 MB, so we need
// enough scans to exceed the reserved headroom (40 × 4.3 MB ≈ 170 MB) or a leak stays invisible. Mutation-tested:
// with rgba.delete() removed from the worker this test FAILS; with it, it passes.
test('40 scans do not grow the worker heap after warm-up (no Mat leak)', async ({ page }) => {
  test.setTimeout(120_000);
  const file = path.join(__dirname, '../fixtures/receipt.png');
  await page.locator('#file').setInputFiles(file);
  await expect(page.getByRole('listitem')).toHaveCount(1);
  const warm = await page.evaluate(() => window.lastHeap);
  for (let i = 2; i <= 40; i++) {
    await page.locator('#file').setInputFiles([]);                        // reset so 'change' fires again
    await page.locator('#file').setInputFiles(file);
    await expect(page.getByRole('listitem')).toHaveCount(i);
  }
  expect(await page.evaluate(() => window.lastHeap)).toBe(warm);
});

test('no WCAG 2.x A/AA violations on the home screen (axe)', async ({ page }) => {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

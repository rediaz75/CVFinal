// The scanner engine: loading/ready/error states, no Mat leaks, main thread stays responsive, worker-only cv.
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('engine shows "Getting the scanner ready…" then "Scanner ready" (classic worker, opencv.js 4.12.0)', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#engine')).toHaveText(/Getting the scanner ready…|Scanner ready/);
  await expect(page.locator('#engine')).toHaveText('Scanner ready');
  expect(await page.evaluate(() => window.scannerApp.scanner.version)).toBe('4.12.0');
  expect(await page.evaluate(() => typeof window.cv)).toBe('undefined');      // no OpenCV on the main thread
});

test('engine fails to load → error banner with Try Again → recovers', async ({ page, context }) => {
  let block = true;
  await context.route('**/vendor/opencv-4.12.0/opencv.js', (route) => (block ? route.fulfill({ status: 404, body: 'gone' }) : route.continue()));
  await page.goto('/');
  await expect(page.locator('#engine')).toHaveAttribute('data-state', 'error');
  await expect(page.getByRole('alert')).toContainText("The scanner couldn't start");
  block = false;
  await page.getByRole('alert').getByRole('button', { name: 'Try Again' }).click();
  await expect(page.locator('#engine')).toHaveText('Scanner ready');
  await expect(page.getByRole('alert')).toBeHidden();
});

// The Wasm heap starts at 128 MiB and grows only when it runs out; a leaked full-size Mat is several MB, so ~40 scans
// are needed before a leak shows. Mutation-checked: removing `rgba.delete()` in scanner.worker.js makes this fail.
test('40 detect+scan rounds do not grow the worker heap after warm-up (no Mat leak)', async ({ page }) => {
  test.setTimeout(240_000);
  await openApp(page);
  const r = await page.evaluate(async () => {
    const { scanner } = window.scannerApp;
    const blob = await (await fetch('samples/page.jpg')).blob();
    const heaps = [];
    for (let i = 0; i < 40; i++) {
      const d = await scanner.detect(blob);
      await scanner.scan(blob, d.corners, ['bw', 'gray', 'color'][i % 3]);
      heaps.push((await scanner.stats()).heapBytes);
    }
    return heaps;
  });
  console.log(`heap after scans 1, 3, 40: ${[r[0], r[2], r[39]].map((b) => (b / 2 ** 20).toFixed(0) + ' MiB').join(', ')}`);
  expect(r[39]).toBe(r[2]);
});

test('main thread stays responsive during a scan (no long task over 100 ms in app code)', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    window.longTasks = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.longTasks.push(Math.round(e.duration)))).observe({ type: 'longtask' });
  });
  await page.getByRole('button', { name: 'Printed page' }).click();
  await expect(page.locator('#adjust-status')).toHaveText('Page found');
  await page.getByRole('button', { name: 'Save Scan' }).click();
  await expect(page.locator('#status')).toHaveText('Scan saved');
  const tasks = await page.evaluate(() => window.longTasks);
  console.log(`long tasks during detect+scan+save: ${JSON.stringify(tasks)}`);
  expect(tasks.filter((d) => d > 100)).toEqual([]);
});

test('privacy: the whole flow makes same-origin requests only', async ({ page, baseURL }) => {
  const foreign = [];
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith(baseURL) && !u.startsWith('blob:') && !u.startsWith('data:')) foreign.push(u); });
  const violations = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
  await openApp(page);
  await page.getByRole('button', { name: 'Receipt' }).click();
  await page.getByRole('button', { name: 'Save Scan' }).click();
  await expect(page.locator('#status')).toHaveText('Scan saved');
  await page.getByRole('list', { name: 'Library' }).getByRole('listitem').first().getByRole('button').click();
  await page.getByRole('button', { name: 'Done' }).click();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'How it works' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How it works');
  await nav.getByRole('link', { name: 'Resources' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resources');
  expect(foreign).toEqual([]);
  expect(violations).toEqual([]);
});

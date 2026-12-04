// End-to-end scan flow with the two sample photos shipped in app/samples/ (synthetic, see tests/tools/make-samples.py).
const { test, expect } = require('@playwright/test');
const path = require('path');
const { SAMPLES, labels, openApp, editorCorners, maxCornerError, flatPng } = require('./helpers');

// Reads the image currently shown in the viewer and measures it. (It draws the loaded <img>: fetching its blob: URL
// would be blocked by the app's own CSP, connect-src 'self', which is correct.)
async function viewerImageStats(page) {
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#viewer-img')).toHaveAttribute('src', /^blob:/);   // `complete` is also true with no src
  return page.evaluate(async () => {
    const img = document.querySelector('#viewer-img');
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let white = 0, binary = 0, gray = 0;
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i];
      if (v === 255) white++;
      if ((v === 0 || v === 255) && d[i + 1] === v && d[i + 2] === v) binary++;
      if (d[i] === d[i + 1] && d[i + 1] === d[i + 2]) gray++;
    }
    const n = d.length / 4;
    return { w: c.width, h: c.height, whiteFrac: white / n, binaryFrac: binary / n, grayFrac: gray / n };
  });
}

for (const [sample, button] of [['receipt.jpg', 'Receipt'], ['page.jpg', 'Printed page']]) {
  test(`sample ${sample}: detect → corners within 2% → save → B/W scan with true aspect`, async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: button }).click();
    await expect(page.locator('#view-adjust')).toBeVisible();
    await expect(page.locator('#adjust-status')).toHaveText('Page found');

    const truth = labels[sample];
    const corners = await editorCorners(page);
    const diag = Math.hypot(...truth.size);
    const err = maxCornerError(corners, truth.corners);
    console.log(`${sample}: max corner error ${err.toFixed(1)} px = ${(100 * err / diag).toFixed(2)}% of diagonal`);
    expect(err / diag).toBeLessThan(0.02);

    await page.getByRole('button', { name: 'Save Scan' }).click();
    await expect(page.locator('#status')).toHaveText('Scan saved');
    const item = page.getByRole('list', { name: 'Library' }).getByRole('listitem');
    await expect(item).toHaveCount(1);
    await expect(item.first()).toContainText(button === 'Receipt' ? 'Sample receipt' : 'Sample page');

    await item.first().getByRole('button').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const s = await viewerImageStats(page);
    const aspect = s.w / s.h;
    console.log(`${sample}: output ${s.w}×${s.h}, aspect ${aspect.toFixed(3)} (true ${truth.aspect.toFixed(3)}), white ${(100 * s.whiteFrac).toFixed(1)}%`);
    expect(Math.abs(aspect - truth.aspect) / truth.aspect).toBeLessThan(0.03);   // warp: aspect within 3%
    expect(s.binaryFrac).toBe(1);                                                 // B/W: every pixel is 0 or 255
    expect(s.whiteFrac).toBeGreaterThan(0.85);                                    // clean paper (text included)
  });
}

test('upload a photo with the file picker; Grayscale and Color modes', async ({ page }) => {
  await openApp(page);
  for (const [mode, label] of [['gray', 'Grayscale'], ['color', 'Color']]) {
    await page.locator('#file-upload').setInputFiles(path.join(SAMPLES, 'page.jpg'));
    await expect(page.locator('#adjust-status')).toHaveText('Page found');
    await page.getByRole('radio', { name: label }).check();
    await page.getByRole('button', { name: 'Save Scan' }).click();
    await expect(page.locator('#status')).toHaveText('Scan saved');
    const first = page.getByRole('list', { name: 'Library' }).getByRole('listitem').first();
    await expect(first).toContainText(label);
    await expect(first).toContainText('page');                                   // name comes from the file name
    await first.getByRole('button').click();
    const s = await viewerImageStats(page);
    if (mode === 'gray') expect(s.grayFrac).toBe(1); else expect(s.grayFrac).toBeLessThan(1);
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
  await expect(page.getByRole('list', { name: 'Library' }).getByRole('listitem')).toHaveCount(2);
});

test('no page found → default corners, warning hint, can still save', async ({ page }) => {
  await openApp(page);
  await page.locator('#file-upload').setInputFiles({ name: 'blank.png', mimeType: 'image/png', buffer: flatPng(400, 300, [128, 128, 128]) });
  await expect(page.locator('#adjust-status')).toHaveText('No page found');
  await expect(page.locator('#hint')).toHaveText('No page edges found. Drag the corners to the page edges.');
  const c = await editorCorners(page);
  expect(c[0]).toEqual({ x: 20, y: 15 });                                         // 5% inset
  await page.getByRole('button', { name: 'Save Scan' }).click();
  await expect(page.locator('#status')).toHaveText('Scan saved');
});

test('non-image file is rejected with a clear message', async ({ page }) => {
  await openApp(page);
  await page.locator('#file-upload').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.locator('#status')).toHaveText("That file isn't an image. Choose a JPEG, PNG or HEIC photo.");
  await expect(page.locator('#view-library')).toBeVisible();
});

test('corner editor: keyboard moves a corner; crossing corners disables Save; Cancel returns to the library', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Receipt' }).click();
  await expect(page.locator('#adjust-status')).toHaveText('Page found');
  const before = (await editorCorners(page))[0];
  const tl = page.locator('#editor .handle').nth(0);
  await tl.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  const after = (await editorCorners(page))[0];
  expect(after.x).toBeGreaterThan(before.x);
  expect(after.y).toBeGreaterThan(before.y + 20);

  // Drag top-left past bottom-right with the mouse: the outline crosses over, Save is disabled.
  const box = await page.locator('#adjust-img').boundingBox();
  const h = await tl.boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 2, box.y + box.height - 2, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Save Scan' })).toBeDisabled();
  await expect(page.locator('#hint')).toContainText('cross over');

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('#view-library')).toBeVisible();
  await expect(page.locator('#status')).toHaveText('Scan cancelled');
});

test('viewer: rename, download, show original, delete with confirmation', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Receipt' }).click();
  await page.getByRole('button', { name: 'Save Scan' }).click();
  await expect(page.locator('#status')).toHaveText('Scan saved');
  const items = page.getByRole('list', { name: 'Library' }).getByRole('listitem');
  await items.first().getByRole('button').click();

  await page.getByLabel('Name').fill('Coffee receipt');
  await page.getByRole('button', { name: 'Rename' }).click();
  await expect(page.locator('#viewer-title')).toHaveText('Coffee receipt');
  await expect(items.first()).toContainText('Coffee receipt');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download' }).click()]);
  expect(download.suggestedFilename()).toBe('Coffee receipt.png');

  await page.getByLabel('Show original photo').check();
  await expect(page.locator('#viewer-img')).toHaveAttribute('alt', 'Original photo of Coffee receipt');

  await page.getByRole('button', { name: 'Delete' }).click();
  const confirm = page.getByRole('dialog', { name: 'Delete “Coffee receipt”?' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Cancel' }).click();               // Cancel keeps it
  await expect(items).toHaveCount(1);
  await page.getByRole('button', { name: 'Delete' }).click();
  await confirm.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('#status')).toHaveText('Scan deleted');
  await expect(items).toHaveCount(0);
  await expect(page.getByText('No scans yet.')).toBeVisible();
});

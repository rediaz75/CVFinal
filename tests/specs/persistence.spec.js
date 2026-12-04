// IndexedDB persistence, blocked upgrade / blocked reset across tabs, and the Reset App Data button.
// Raw indexedDB calls below are TEST code simulating "another tab"; the app itself only uses db.js.
const { test, expect } = require('@playwright/test');
const { openApp, scanSample } = require('./helpers');

const library = (page) => page.getByRole('list', { name: 'Library' }).getByRole('listitem');

test('library survives a reload and a new tab; originals and results are Blobs with name and date', async ({ page, context }) => {
  await openApp(page);
  await scanSample(page, 'receipt.jpg');
  await scanSample(page, 'page.jpg');
  await page.reload();
  await openApp(page);
  await expect(library(page)).toHaveCount(2);
  await expect(library(page).first()).toContainText('Sample page');            // newest first

  const tab2 = await context.newPage();
  await openApp(tab2);
  await expect(library(tab2)).toHaveCount(2);
  const stored = await tab2.evaluate(async () => {
    const { listScans, getScan } = window.scannerApp.db;
    const [meta] = await listScans();
    const full = await getScan(meta.id);
    return { name: full.name, createdAt: typeof full.createdAt, original: full.original instanceof Blob && full.original.type,
      result: full.result instanceof Blob && full.result.type, thumb: full.thumb instanceof Blob };
  });
  expect(stored).toEqual({ name: 'Sample page', createdAt: 'number', original: 'image/jpeg', result: 'image/png', thumb: true });
});

test('a newer version opened in another tab: this tab closes its connection and asks to reload', async ({ page, context }) => {
  await openApp(page);
  await scanSample(page, 'receipt.jpg');
  const other = await context.newPage();
  await other.goto('/how-it-works.html');                                      // same origin, no app code
  const result = await other.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('docscanner', 2);                               // simulates a future app version
    let blocked = false;
    req.onblocked = () => { blocked = true; };
    req.onsuccess = () => { req.result.close(); resolve({ opened: true, blocked }); };
    req.onerror = () => resolve({ opened: false, error: req.error.name });
  }));
  expect(result).toEqual({ opened: true, blocked: false });                    // the app tab did not block the upgrade
  await expect(page.getByRole('alert')).toContainText('Reload to continue');
  await expect(page.getByRole('alert').getByRole('button', { name: 'Reload' })).toBeVisible();
});

test('Reset App Data while another tab holds the database: shows "Close other Scanner tabs", then finishes', async ({ page, context }) => {
  await openApp(page);
  await scanSample(page, 'receipt.jpg');
  const other = await context.newPage();
  await other.goto('/how-it-works.html');
  // Another tab that keeps a connection open and ignores versionchange (an old or misbehaving tab).
  await other.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('docscanner');
    req.onsuccess = () => { window.stuck = req.result; window.stuck.onversionchange = () => {}; resolve(); };
  }));

  await page.getByRole('button', { name: 'Reset App Data' }).click();
  const confirm = page.getByRole('dialog', { name: 'Reset app data?' });
  await expect(confirm).toContainText('This deletes 1 scan');
  await confirm.getByRole('button', { name: 'Reset App Data' }).click();
  await expect(page.getByRole('alert')).toContainText('Close other Scanner tabs');   // blocked, not a silent hang

  await other.evaluate(() => window.stuck.close());                             // user closes the other tab
  await page.waitForEvent('load');                                              // reset completes, app reloads
  await openApp(page);
  await expect(library(page)).toHaveCount(0);
  await expect(page.getByText('No scans yet.')).toBeVisible();
  const dbs = await page.evaluate(async () => (await window.scannerApp.db.listScans()).length);
  expect(dbs).toBe(0);
});

test('Reset App Data: Cancel keeps everything; confirm deletes the database and reloads', async ({ page }) => {
  await openApp(page);
  await scanSample(page, 'page.jpg');
  await page.getByRole('button', { name: 'Reset App Data' }).click();
  await page.getByRole('dialog', { name: 'Reset app data?' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(library(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Reset App Data' }).click();
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('dialog', { name: 'Reset app data?' }).getByRole('button', { name: 'Reset App Data' }).click(),
  ]);
  await openApp(page);
  await expect(library(page)).toHaveCount(0);
});

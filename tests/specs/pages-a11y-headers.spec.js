// How it works + Resources pages, accessibility (axe, WCAG 2.2 AA tags), and the headers the server applies from app/_headers.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { openApp } = require('./helpers');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Wait for finite animations (e.g. the sheet fade-in) to finish: mid-fade colors are blends and fail contrast.
const settle = (page) => page.evaluate(() => Promise.all(document.getAnimations()
  .filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
const axe = async (page) => {
  await settle(page);
  return (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations
    .map((v) => `${v.id}: ${v.help} — ${v.nodes.map((n) => `${n.target.join(' ')} ${(n.any[0] && n.any[0].message) || ''}`).join(' | ')}`);
};

test('How it works and Resources are linked from the app and explain/link the stack', async ({ page }) => {
  await openApp(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'How it works' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How it works');
  for (const h of ['OpenCV.js: the computer-vision toolbox', 'WebAssembly: near-native speed in the browser', 'IndexedDB: your scan library, on this device']) {
    await expect(page.getByRole('heading', { name: h })).toBeVisible();
  }
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Resources' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resources');
  const hrefs = await page.locator('main a').evaluateAll((as) => as.map((a) => a.href));
  for (const needed of [
    'https://github.com/rediaz75/CVFinal', 'docs/user-guide.md', 'docs/README.md', 'docs.opencv.org', 'webassembly.org',
    'Web_Workers_API', 'IndexedDB_API', 'Web/API/Blob', 'Storage_quotas', 'Guides/CSP', 'human-interface-guidelines',
    'docs.netlify.com/manage/routing/headers', 'file-based-configuration', 'playwright.dev']) {
    expect(hrefs.some((h) => h.includes(needed)), `link containing ${needed}`).toBe(true);
  }
  expect(hrefs.every((h) => h.startsWith('https://'))).toBe(true);
});

test('no axe WCAG A/AA violations: home, adjust, viewer, confirm, How it works, Resources', async ({ page }) => {
  await openApp(page);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Receipt' }).click();
  await expect(page.locator('#adjust-status')).toHaveText('Page found');
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Save Scan' }).click();
  await page.getByRole('list', { name: 'Library' }).getByRole('listitem').first().getByRole('button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('dialog', { name: /Delete/ })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  for (const p of ['/how-it-works.html', '/resources.html']) {
    await page.goto(p);
    expect(await axe(page)).toEqual([]);
  }
});

test('dark mode home screen has no axe contrast violations', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' });
  const page = await ctx.newPage();
  await openApp(page);
  expect(await axe(page)).toEqual([]);
  await ctx.close();
});

test('served headers match app/_headers (CSP on page and worker, immutable engine, revalidating HTML)', async ({ request }) => {
  const [html, worker, engine] = await Promise.all(['/', '/scanner.worker.js', '/vendor/opencv-4.12.0/opencv.js'].map((p) => request.head(p)));
  const csp = html.headers()['content-security-policy'];
  expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).not.toMatch(/https?:\/\//);
  expect(worker.headers()['content-security-policy']).toBe(csp);
  expect(engine.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  expect(engine.headers()['content-type']).toMatch(/javascript/);
  expect(html.headers()['cache-control']).toContain('max-age=0');
  expect(html.headers()['x-content-type-options']).toBe('nosniff');
  expect(html.headers()['permissions-policy']).toContain('camera=(self)');
  expect((await request.head('/_headers')).status()).toBe(404);
});

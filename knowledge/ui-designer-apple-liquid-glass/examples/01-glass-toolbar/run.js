// Run: node knowledge/ui-designer-apple-liquid-glass/examples/01-glass-toolbar/run.js [--screenshot out.png]
// Renders the toolbar under default, dark, reduced-motion, reduced-transparency and more-contrast settings.
const path = require('path');
const { start, chromium, check } = require('../../../_tools/run-page');
(async () => {
  const srv = await start({ root: __dirname });
  const browser = await chromium.launch();
  const out = {};
  async function render(name, { colorScheme = 'light', reducedMotion = 'no-preference', features = [] } = {}, shot) {
    const ctx = await browser.newContext({ colorScheme, reducedMotion, viewport: { width: 390, height: 844 }, deviceScaleFactor: shot ? 2 : 1 });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    if (features.length) await cdp.send('Emulation.setEmulatedMedia', { features });
    await page.goto(`${srv.url}/index.html`);
    await page.waitForFunction(() => window.result);
    out[name] = await page.evaluate(() => window.result);
    if (shot) await page.screenshot({ path: shot });
    await ctx.close();
  }
  const shotArg = process.argv.indexOf('--screenshot');
  await render('default', {}, shotArg > 0 ? process.argv[shotArg + 1] : undefined);
  await render('dark', { colorScheme: 'dark' });
  await render('reducedMotion', { reducedMotion: 'reduce' });
  await render('reducedTransparency', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  await render('moreContrast', { features: [{ name: 'prefers-contrast', value: 'more' }] });
  await browser.close(); await srv.close();
  console.log(JSON.stringify(out, null, 1));
  check('glass uses backdrop blur + saturate by default', /blur\(24px\) saturate\(1\.8\)/.test(out.default.backdrop), out.default.backdrop);
  check('glass fill is translucent', /rgba\(255, 255, 255, 0\.72\)/.test(out.default.background), out.default.background);
  check('dark mode switches the glass fill', out.dark.background !== out.default.background, out.dark.background);
  check('reduced transparency → opaque, no blur', out.reducedTransparency.backdrop === 'none' && /rgb\(249, 249, 251\)/.test(out.reducedTransparency.background));
  check('more contrast → opaque, no blur', out.moreContrast.backdrop === 'none');
  check('reduced motion → transition ≈ 0', out.reducedMotion.transitionMs < 1 && out.default.transitionMs === 220, `${out.reducedMotion.transitionMs} ms vs ${out.default.transitionMs} ms`);
  check('every button is at least 44×44', out.default.buttonSizes.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(out.default.buttonSizes));
  check('every button has an accessible name', out.default.allLabelled);
})();

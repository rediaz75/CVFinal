// Run: node knowledge/frontend-engineer/examples/01-corner-editor/run.js
// Real mouse drags (Playwright), keyboard nudges, undo, and screen→image coordinate mapping (display scale 1/4).
const { start, chromium, check } = require('../../../_tools/run-page');
(async () => {
  const srv = await start({ root: __dirname });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.goto(`${srv.url}/index.html`); await page.waitForFunction(() => window.result === 'ready');
  const r = {};
  try {
    const tl = page.getByRole('button', { name: 'Top-left corner' });
    const box = await tl.boundingBox(); const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    // Drag 25 screen px right and 10 down, moving FAST so the pointer leaves the 44px handle mid-drag.
    await page.mouse.move(cx, cy); await page.mouse.down();
    await page.mouse.move(cx + 60, cy + 30, { steps: 1 });    // jump outside the handle: capture keeps events coming
    await page.mouse.move(cx + 25, cy + 10, { steps: 2 });
    await page.mouse.up();
    r.afterDrag = await page.evaluate(() => editor.corners[0]);
    // Keyboard: focus TL, ArrowRight ×3, Shift+ArrowDown ×1
    await tl.focus(); for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight'); await page.keyboard.press('Shift+ArrowDown');
    r.afterKeys = await page.evaluate(() => editor.corners[0]);
    r.valuetext = await tl.getAttribute('aria-valuetext');
    // Undo 4 keyboard steps → back to the drag result
    for (let i = 0; i < 4; i++) await page.keyboard.press('Control+z');
    r.afterUndo = await page.evaluate(() => editor.corners[0]);
    // Make the quad self-intersecting: drag top-left past the bottom-right → Done disabled with a reason
    const br = await page.getByRole('button', { name: 'Bottom-right corner' }).boundingBox();
    const b2 = await tl.boundingBox();
    await page.mouse.move(b2.x + 22, b2.y + 22); await page.mouse.down(); await page.mouse.move(br.x + 40, br.y + 30, { steps: 5 }); await page.mouse.up();
    r.doneDisabled = await page.isDisabled('#done'); r.status = await page.textContent('#status');
    r.clampedInside = await page.evaluate(() => editor.corners.every((c) => c.x >= 0 && c.x < 1600 && c.y >= 0 && c.y < 1200));
  } finally { await browser.close(); await srv.close(); }
  console.log(JSON.stringify(r));
  check('drag of +25,+10 screen px = +100,+40 image px (scale 4)', r.afterDrag.x === 300 && r.afterDrag.y === 190, JSON.stringify(r.afterDrag));
  check('arrow keys nudge 1 px, Shift+arrow 10 px', r.afterKeys.x === 303 && r.afterKeys.y === 200, JSON.stringify(r.afterKeys));
  check('handle exposes its position to assistive tech', r.valuetext === 'x 303, y 200');
  check('Ctrl+Z undoes step by step', r.afterUndo.x === 300 && r.afterUndo.y === 190);
  check('crossed corners disable Done and explain why', r.doneDisabled && /corners cross/.test(r.status));
  check('corners are clamped inside the image', r.clampedInside);
})();

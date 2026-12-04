// Run: node knowledge/ux-designer-apple-hig/examples/02-delete-undo-and-confirm/run.js
// Drives the page with the KEYBOARD ONLY, like a Full Keyboard Access / screen-reader user.
const { start, chromium, check } = require('../../../_tools/run-page');
(async () => {
  const srv = await start({ root: __dirname });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${srv.url}/index.html`);
  await page.waitForFunction(() => window.result === 'ready');
  const items = () => page.$$eval('#list li', (els) => els.map((e) => e.textContent));
  const r = {};
  try {
    // 1. Delete one: no dialog, status announces, Undo restores.
    await page.keyboard.press('Tab');                      // focus "Delete Receipt"
    r.firstFocus = await page.evaluate(() => document.activeElement.textContent);
    await page.keyboard.press('Enter');
    r.dialogOpenAfterDelete1 = await page.evaluate(() => document.getElementById('confirm').open);
    r.statusAfterDelete = await page.textContent('#status');
    r.itemsAfterDelete = await items();
    await page.click('#undo');
    r.itemsAfterUndo = await items();
    r.statusRole = await page.getAttribute('#status', 'role');
    // 2. Delete all: modal opens with Cancel focused; Esc cancels; focus returns to the opener.
    await page.focus('#delAll'); await page.keyboard.press('Enter');
    r.dialogOpen = await page.evaluate(() => document.getElementById('confirm').open);
    r.focusInDialog = await page.evaluate(() => document.activeElement.textContent);
    r.dialogName = await page.evaluate(() => document.getElementById(document.getElementById('confirm').getAttribute('aria-labelledby')).textContent);
    await page.keyboard.press('Escape');
    r.afterEsc = { open: await page.evaluate(() => document.getElementById('confirm').open), items: (await items()).length };
    r.focusReturned = await page.evaluate(() => document.activeElement.id);
    // 3. Confirm via keyboard: Tab to "Delete All", Enter.
    await page.evaluate(() => (window.lastClose = undefined));
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.lastClose !== undefined);   // the 'close' event is dispatched async
    r.afterConfirm = { items: (await items()).length, status: await page.textContent('#status'), returnValue: await page.evaluate(() => window.lastClose) };
  } finally { await browser.close(); await srv.close(); }
  console.log(JSON.stringify(r, null, 1));
  check('single delete shows no alert (HIG: common undoable action)', r.dialogOpenAfterDelete1 === false);
  check('status announces the deletion with Undo', /Scan deleted\./.test(r.statusAfterDelete) && r.statusRole === 'status');
  check('Undo restores the scan', JSON.stringify(r.itemsAfterUndo) === '["Receipt","Letter","Invoice"]');
  check('Delete All opens a modal with a clear title', r.dialogOpen && r.dialogName === 'Delete all 3 scans?');
  check('Cancel is focused by default, not the destructive button', r.focusInDialog === 'Cancel');
  check('Esc cancels and nothing is deleted', r.afterEsc.open === false && r.afterEsc.items === 3);
  check('focus returns to the button that opened the dialog', r.focusReturned === 'delAll', r.focusReturned);
  check('keyboard-only confirm deletes all and announces it', r.afterConfirm.items === 0 && r.afterConfirm.status === 'All scans deleted');
})();

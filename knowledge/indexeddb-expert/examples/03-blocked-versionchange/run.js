// Run: node knowledge/indexeddb-expert/examples/03-blocked-versionchange/run.js
// Two tabs of the same origin. Scenario 1: tab A ignores versionchange → tab B's upgrade is BLOCKED until A closes.
// Scenario 2: tab A closes on versionchange (the team rule) → tab B upgrades with no blocked event.
const path = require('path');
const { start, chromium, check } = require('../../../_tools/run-page');
(async () => {
  const srv = await start({ root: path.join(__dirname, '..') });
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const url = `${srv.url}/03-blocked-versionchange/index.html`;
  const tab = async () => { const p = await ctx.newPage(); await p.goto(url); await p.waitForFunction(() => window.result === 'ready'); return p; };
  try {
    // ---- Scenario 1
    let A = await tab(), B = await tab();
    await A.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('example03'); q.onsuccess = q.onerror = r; }));
    await A.evaluate(() => openV(1, { closeOnVersionChange: false }));
    const bOpen = B.evaluate(() => openV(2, { closeOnVersionChange: true }));
    await B.waitForFunction(() => events.some((e) => e.startsWith('blocked')), null, { timeout: 5000 });
    const bWhileBlocked = await B.evaluate(() => [...events]);
    await A.evaluate(() => closeDb());                     // the user closes the old tab's connection
    const v = await bOpen;
    const s1 = { A: await A.evaluate(() => events), B: await B.evaluate(() => events), bWhileBlocked, bVersion: v };
    console.log('scenario 1', JSON.stringify(s1));
    await A.close(); await B.close();

    // ---- Scenario 2
    A = await tab(); B = await tab();
    await A.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase('example03'); q.onsuccess = q.onerror = r; }));
    await A.evaluate(() => openV(1, { closeOnVersionChange: true }));
    const v2 = await B.evaluate(() => openV(2, { closeOnVersionChange: true }));
    const s2 = { A: await A.evaluate(() => events), B: await B.evaluate(() => events), bVersion: v2 };
    console.log('scenario 2', JSON.stringify(s2));

    check('S1: tab A got versionchange (and ignored it)', s1.A.some((e) => e.startsWith('versionchange ignored (new=2)')));
    check('S1: tab B got blocked (old=1 new=2) and had NOT opened yet', JSON.stringify(s1.bWhileBlocked) === '["blocked old=1 new=2"]', JSON.stringify(s1.bWhileBlocked));
    check('S1: once A closed, B upgraded to v2', s1.bVersion === 2);
    check('S2: tab A closed itself on versionchange', s2.A.some((e) => e.startsWith('versionchange → close')));
    check('S2: tab B upgraded with no blocked event', s2.bVersion === 2 && !s2.B.some((e) => e.startsWith('blocked')), JSON.stringify(s2.B));
  } finally { await browser.close(); await srv.close(); }
})();

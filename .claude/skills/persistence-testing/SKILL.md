---
name: persistence-testing
description: "Test IndexedDB behavior: reload/restart persistence, schema migrations from every old version, multi-tab blocked upgrades, quota exhaustion, eviction/cleared-data recovery, atomicity of saves. Use when testing db.js or releasing a schema change."
metadata:
  roster-id: S46
  owner: qa-test-engineer
  shared-by: [qa-test-engineer]
---
# Persistence & storage testing

## Cases
1. **Reload persistence:** save → `page.reload()` → the item is present. Use a fresh context per test so there is no leakage.
2. **Browser restart:** with a `launchPersistentContext(userDataDir)`, save → close → relaunch → the item is present.
3. **Migrations:** for each old version N, seed the DB with v-N code or a fixture script (`page.evaluate` that opens version N and writes records). Then load the current app and assert the data and indexes.
4. **Multi-tab upgrade:**
   - page A opens v1
   - page B loads v2
   - A receives `versionchange` and shows the Reload banner
   - B completes the upgrade
   - with a deliberately non-closing A, B shows the "close other tabs" banner
5. **Atomicity:** inject a failure (for example `put` an invalid key into `history`) and assert that neither `scans` nor `images` got the record.
6. **Quota:** use the DevTools "Simulate custom storage quota" manually, or CDP `Storage.overrideQuotaForOrigin` in Chromium **(verify)**. Assert the "Storage full" alert and no partial save.
7. **Cleared data:** delete the DB while the app is open, and assert the `db-closed` handling and recovery on reload.
8. **TransactionInactiveError guard:** a unit test that `saveScan` does no awaits between `transaction()` and its requests (code review + test).

Inspect state in tests with `page.evaluate(() => new Promise(r => { const q = indexedDB.open('docscanner'); q.onsuccess = () => r(Array.from(q.result.objectStoreNames)); }))`.

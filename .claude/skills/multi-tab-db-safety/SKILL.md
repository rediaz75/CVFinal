---
name: multi-tab-db-safety
description: "Keep IndexedDB working when the app is open in several tabs or a new version deploys: onversionchange close, onblocked messaging, VersionError, deleteDatabase blocking, BroadcastChannel refresh. Use when writing openDB or any schema/upgrade code."
metadata:
  roster-id: S27
  owner: indexeddb-expert
  shared-by: [indexeddb-expert]
---
# Multi-tab safety

```js
req.onblocked = () => emit('db-blocked');   // UI: "Close other tabs of Document Scanner to finish updating."
req.onsuccess = () => {
  const db = req.result;
  db.onversionchange = () => { db.close(); emit('db-outdated'); }; // UI: "A new version is ready - Reload"
  db.onclose = () => emit('db-closed');     // storage cleared/evicted underneath us
};
req.onerror = () => req.error?.name === 'VersionError' ? emit('db-outdated') : fail(req.error);
```

## Rules
- **Every** connection installs `onversionchange` → `close()`. If not, a newer tab's upgrade stays **blocked** until this tab closes.
- `onblocked` must show a visible banner. Never wait silently.
- `indexedDB.deleteDatabase()` is blocked by open connections in the same way. Close our own connection first, and ask the user to close other tabs.
- Optional: a `BroadcastChannel('docscanner')` posts `{type:'library-changed'}` after a save or delete, so other tabs refresh their grid.
- Test: open tab A on v1, deploy v2, open tab B. B must upgrade after A closes itself, and A must show the Reload banner (`persistence-testing`).

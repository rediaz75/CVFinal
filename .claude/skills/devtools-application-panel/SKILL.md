---
name: devtools-application-panel
description: "Use Chrome DevTools to inspect and repair the app's storage: Application panel → IndexedDB (view, refresh, delete entries/stores/database), Storage (usage, Clear site data, simulate quota), Service workers. Use when debugging storage or writing user fix-it instructions."
metadata:
  roster-id: S28
  owner: indexeddb-expert
  shared-by: [indexeddb-expert, qa-test-engineer, technical-writer]
---
# Chrome DevTools: Application panel

Source: https://developer.chrome.com/docs/devtools/storage/indexeddb, plus `docs/05-troubleshooting-hangs-devtools.md`.

Open DevTools with F12, Ctrl+Shift+I or Cmd+Option+I, then the **Application** tab.

## IndexedDB
- **Storage → IndexedDB** lists `docscanner - <origin>`. Click the DB to see its **version**. Expand it to see stores and indexes.
- Click a store to see the rows, **Total entries** and the **Key generator value** (for the autoIncrement `history`). Click a value cell to expand it. Click an index to sort by it.
- The data is **not live**. Use **Refresh** (store) or **Refresh database**.
- You can't edit values in the panel. Run JS in the **Console** or **Sources → Snippets**, which run in the page context.
- **Delete:** select a row → **Delete Selected**; **Clear object store**; **Delete database**. If a delete seems stuck, another tab holds a connection, so close it.

## Storage pane (older name: Clear storage)
- Shows usage vs quota by type.
- **Clear site data** with **IndexedDB** checked wipes the library. Export first.
- **Simulate custom storage quota** reproduces `QuotaExceededError`.

## Other
- **Service workers** (only if we add one): **Unregister**, **Update on reload**.
- Hard reload: with DevTools open, right-click reload → **Empty Cache and Hard Reload**.

## Console checks
```js
await indexedDB.databases(); await navigator.storage.estimate(); await navigator.storage.persisted();
```

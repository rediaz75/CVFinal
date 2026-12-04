# onblocked, onversionchange and multiple tabs

**Sources:**
- MDN `blocked` event: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event
- MDN `versionchange` event: https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/versionchange_event
- MDN "Using IndexedDB" → "Version changes while a web app is open in another tab":
  https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB#version_changes_while_a_web_app_is_open_in_another_tab

## From MDN

- `blocked`: "executed when an open connection to a database is blocking a versionchange transaction on the same
  database."
- `versionchange`: "fired when a database structure change (upgradeneeded event send on an IDBOpenDBRequest or
  IDBFactory.deleteDatabase) was requested elsewhere (most probably in another window/tab on the same computer)."
- "When you call open() with a greater version than the actual version of the database, all other open databases
  must explicitly acknowledge the request before you can start making changes to the database (an onblocked event is
  fired until they are closed or reloaded)."
- MDN's own handler:
  ```js
  db.onversionchange = (event) => {
    db.close();
    console.log("A new version of this page is ready. Please reload or close this tab!");
  };
  ```
  "If you don't do this then the upgrade won't happen until the user closes the tab."
- "You should also listen for VersionError errors to handle the situation where already opened apps may initiate
  code leading to a new attempt to open the database, but using an outdated version."

## Team rules (db.js)

1. Every connection sets `db.onversionchange = () => { db.close(); notifyUi('outdated') }`. The UI shows
   "A newer version of Scanner is open in another tab. Reload to continue." (Wren's copy).
2. Every `open()` sets `onblocked` and shows "Close other Scanner tabs to finish updating." The open still completes
   once the other tab closes. Do not reject on `blocked`.
3. `VersionError` → this tab is older than the database; ask the user to reload.
4. `deleteDatabase()` is also blocked by open connections, so close our own connection first.

Verified in `examples/03-blocked-versionchange`: with two pages, page B's v2 open is blocked while page A ignores
`versionchange`; when page A closes on `versionchange`, the upgrade goes through with no `blocked` event.

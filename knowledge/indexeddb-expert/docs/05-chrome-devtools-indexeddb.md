# Chrome DevTools: view and change IndexedDB data

**Source:** Chrome DevTools "View and change IndexedDB data" (Kayce Basques, last updated 2019-03-18; the panel names
are still current in Chrome): https://developer.chrome.com/docs/devtools/storage/indexeddb

## View (quoted steps)

1. "Click the **Application** tab to open the **Application** panel. Expand the **IndexedDB** menu to see which
   databases are available." Each entry reads `<db name> - <origin>`. Under it are object stores, and under those, indexes.
2. "Click a database to see its origin and version number."
3. "Click an object store to see its key-value pairs." **Total entries** is the record count. **Key generator value**
   "is the next available key" (only shown when the store uses a key generator, i.e. `autoIncrement`).
4. "Click a cell in the **Value** column to expand that value."
5. "Click an index ... to sort the object store according to the values of that index."

## Refresh

"IndexedDB values in the **Application** panel do not update in real-time. Click **Refresh** when viewing an object
store to refresh its data, or view a database and click **Refresh database** to refresh all data."

## Edit

"IndexedDB keys and values are not editable from the **Application** panel." Instead, run JavaScript in DevTools: use
**Snippets** ("a way to store and run blocks of JavaScript code within DevTools") or the Console.

## Delete

- One record: select it ("DevTools highlights it blue"), then "Press the `Delete` key or click **Delete Selected**".
- All records in a store: view the store, click **Clear object store**.
- A database: view the database, click **Delete database**.
- All IndexedDB for the origin: "Open the **Clear storage** pane. Make sure that the **IndexedDB** checkbox is enabled.
  Click **Clear site data**." (Newer Chrome calls this pane **Storage**, under Application.)

## Gotchas for the troubleshooting guide (our own notes)

- **Delete database** waits while another tab holds an open connection (same rule as `blocked` upgrades). Close other
  tabs of the app first.
- The **Storage** pane also shows usage by type and lets you set **Simulate custom storage quota**, so QA can reproduce
  `QuotaExceededError` without filling the disk (verify the control's name in the current Chrome).
- Each Netlify deploy preview URL is a separate origin with its own IndexedDB.

# open(), onupgradeneeded and versions

**Sources:**
- MDN `IDBFactory.open()`: https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/open
- MDN `upgradeneeded` event: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event
- MDN "Using IndexedDB": https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
- MDN `IDBDatabase.createObjectStore()`: https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/createObjectStore
- MDN `IDBObjectStore.createIndex()`: https://developer.mozilla.org/en-US/docs/Web/API/IDBObjectStore/createIndex

## open()

- "The `open()` method ... returns an `IDBOpenDBRequest` object immediately, and performs the open operation
  asynchronously. If the operation is successful, a `success` event is fired on the request object ... with its
  `result` attribute set to the new `IDBDatabase` object". It "may trigger `upgradeneeded`, `blocked` or
  `versionchange` events."
- `open(name, version)`: "If the version is not provided and the database exists, then a connection to the database
  will be opened without changing its version."
- "Version numbers are integers, so the values passed are subject to rounding—for example, values of 2.1 and 2.4 are
  both rounded to 2." Opening with a **lower** version than the stored one fails with `VersionError`.

## upgradeneeded

- "The `upgradeneeded` event is fired when an attempt was made to open a database with a version number higher than
  its current version." It is an `IDBVersionChangeEvent` with `oldVersion` and `newVersion` (`oldVersion` is 0 for a
  brand-new database).
- `createObjectStore()` "can be called *only* within a versionchange transaction". `createIndex()` "must be called
  only from a VersionChange transaction mode callback", otherwise it throws `InvalidStateError`.
- In `onupgradeneeded`, the running upgrade transaction is `event.target.transaction`. Use it to reach existing
  stores (for example to add an index or migrate records).

## Object store and index options

- `createObjectStore(name, { keyPath, autoIncrement })`: `keyPath` names the property used as the key (it "should be
  unique to every object"). `autoIncrement` generates keys.
- `createIndex(name, keyPath, { unique, multiEntry })`: `unique` — "If true, the index will not allow duplicate values
  for a single key. Defaults to false." `multiEntry` — "If true, the index will add an entry in the index for each
  array element when the keyPath resolves to an array." (Use it for `tags`.)

## Team pattern: one step per version, keyed on oldVersion

```js
req.onupgradeneeded = (e) => {
  const db = req.result, tx = req.transaction;   // tx = the versionchange transaction
  if (e.oldVersion < 1) {                          // v1: initial schema
    const scans = db.createObjectStore('scans', { keyPath: 'id' });
    scans.createIndex('createdAt', 'createdAt');
    db.createObjectStore('images', { keyPath: 'id' });
  }
  if (e.oldVersion < 2) {                          // v2: tags index + data migration
    const scans = tx.objectStore('scans');
    scans.createIndex('tags', 'tags', { multiEntry: true });
    scans.openCursor().onsuccess = (ev) => {
      const cur = ev.target.result; if (!cur) return;
      if (!Array.isArray(cur.value.tags)) cur.update({ ...cur.value, tags: [] });
      cur.continue();
    };
  }
};
```
A new user (oldVersion 0) runs every step; a v1 user runs only the v2 step. (A `switch` with deliberate
fall-through is the same idea.) Never edit an old `case`. Add a new one for each version. Verified in `examples/01-open-and-migrate`.

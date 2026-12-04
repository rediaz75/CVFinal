---
name: indexeddb-migrations
description: "Version and migrate the IndexedDB schema safely: integer versions, onupgradeneeded fall-through blocks keyed on oldVersion, data-preserving store changes, VersionError handling. Use whenever stores or indexes change."
metadata:
  roster-id: S23
  owner: indexeddb-expert
  shared-by: [indexeddb-expert]
---
# Schema versioning & migrations

```js
req.onupgradeneeded = (e) => {
  const db = req.result, tx = req.transaction;      // versionchange transaction
  if (e.oldVersion < 1) { /* create v1 stores + indexes */ }
  if (e.oldVersion < 2) { tx.objectStore('scans').createIndex('title', 'title'); }
  // if (e.oldVersion < 3) { ... }   // append only - never edit an old block
};
```

## Rules
- `onupgradeneeded` is the **only** place to create or delete stores and indexes.
- Versions are integers (2.4 rounds to 2). Always `DB_VERSION + 1`. **Never decrease** it.
- Changing a store's keyPath or autoIncrement means create a new store → copy with a cursor inside the same versionchange transaction → delete the old store.
- Data backfills (for example adding a default field) run inside the upgrade transaction, with cursors on `tx.objectStore(...)`. Keep them fast and avoid huge Blob reads.
- Prefer adding **optional fields with defaults in code** over migrations. Only store and index shape changes need a version bump.
- Handle `VersionError` on open (old code, newer DB): tell the user "This tab is out of date" and reload.
- **Test every migration** from each previous version with seeded data (`persistence-testing`).

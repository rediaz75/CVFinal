# Storage quotas, eviction and persist()

**Sources:**
- MDN "Storage quotas and eviction criteria": https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- MDN `StorageManager.estimate()`: https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate
- MDN `StorageManager.persist()`: https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist

## Best-effort vs persistent (quoted)

- "Best-effort: this is the way that data is stored by default. Best-effort data persists as long as the origin is
  below its quota, the device has enough storage space, and the user doesn't choose to delete the data via their
  browser's settings."
- "Persistent: an origin can opt-in to store its data in a persistent way. Data stored this way is only evicted, or
  deleted, if the user chooses to".
- "In Firefox, when a site chooses to use persistent storage, the user is notified with a UI popup".
- "research from the Chrome team shows that data is very rarely deleted by the browser."
- Private browsing: "browsers may apply different quotas, and stored data is usually deleted when the private browsing
  mode ends."

## How much (quoted)

- Chromium (Chrome, Edge): "an origin can store up to 60% of the total disk size in both persistent and best-effort modes."
- Firefox best-effort: the smaller of 10% of disk or "10 GiB, which is the group limit". Persistent: "up to 50% of the
  total disk size, capped at 8 TiB".
- Safari/WebKit browser apps: "each origin can store up to around 60% of total disk"; other embedding apps about 15%.
- "Attempting to store more than an origin's quota using IndexedDB, Cache, or OPFS, for example, fails with a
  `QuotaExceededError` exception."
- Eviction under storage pressure: "Browsers use a Least Recently Used (LRU) policy" and it "skips over origins that
  have been granted data persistence".

## APIs

- `navigator.storage.estimate()` → `{ usage, quota }` in bytes. `quota` is "a conservative approximation". Use it for the
  Settings storage meter.
- `navigator.storage.persist()` "requests permission to use persistent storage, and returns a Promise that resolves to
  true if permission is granted ... The browser may or may not honor the request". "This method is not available in
  Web Workers". `navigator.storage.persisted()` checks the current state. Both need a secure context.

## Team rules

- Call `persist()` after the user's **first successful save** (a user gesture context, so it is more likely to be granted).
- Catch `QuotaExceededError` on the save transaction (`tx.onabort` → `tx.error.name`), and show the "Storage is full"
  state with a link to the library to delete old scans.
- Every deploy preview is a different origin, so it has a different, empty library.

Verified in `examples/02-atomic-save-blobs` (estimate() usage rises after storing Blobs).

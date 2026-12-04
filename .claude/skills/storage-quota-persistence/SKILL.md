---
name: storage-quota-persistence
description: "Manage browser storage limits for the scan library: per-origin quotas, navigator.storage.estimate/persist/persisted, QuotaExceededError, best-effort eviction, Incognito, per-origin libraries. Use when building the storage meter, save error handling or data-safety features."
metadata:
  roster-id: S26
  owner: indexeddb-expert
  shared-by: [indexeddb-expert, security-privacy-reviewer]
---
# Storage quota & persistence

From MDN *Storage quotas and eviction criteria*:

- **Quota is per origin** and shared by IndexedDB, Cache API and OPFS:
  - Chrome/Edge: up to 60% of total disk
  - Firefox: best-effort min(10% disk, 10 GiB), persistent up to 50%
  - Safari 17+: ~60% for browsers
- `navigator.storage.estimate()` → `{usage, quota}`. This is an estimate, so show it in Settings as a meter.
- Exceeding the quota → `QuotaExceededError`, which aborts the transaction. Catch it and tell the user how to free space.
- **Best-effort** data can be evicted under storage pressure. Whole origins are evicted, LRU first, all data at once. Safari also deletes script-created data of sites with no interaction in 7 days of use.
- Call `navigator.storage.persist()` after the user saves their first scan (Chrome and Safari decide silently; Firefox prompts). Show the status from `persisted()`.
- **Incognito/private:** a smaller quota, and data is wiped when the session ends. Detect it heuristically (a small quota) and warn.
- **Every origin has its own library:** production URL ≠ Deploy Preview URL ≠ custom domain ≠ localhost.
- Data lifetime is the user's choice. Provide **Export** and **Delete all data**.

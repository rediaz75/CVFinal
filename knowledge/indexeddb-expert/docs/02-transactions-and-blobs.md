# Transactions, object stores and Blobs

**Sources:**
- MDN "Using IndexedDB" (transactions section): https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
- MDN `IDBDatabase.transaction()`: https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction
- MDN `IDBTransaction` `complete` event: https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event
- MDN "IndexedDB key characteristics and basic terminology": https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology

## Scope and mode

- `db.transaction(storeNames, mode, { durability })`. "Specify only the object stores that you need to access."
- "To read the records of an existing object store, the transaction can either be in readonly or readwrite mode. To
  make changes to an existing object store, the transaction must be in readwrite mode."
- "You can concurrently run multiple readonly transactions with overlapping scopes, but you can have only one
  readwrite transaction for an object store."
- `durability`: `"strict"` "is recommended where the risk of data loss outweighs the impact of its use on performance
  and power"; `"relaxed"` "offers better performance ... recommended for ephemeral data such as caches". We use
  **strict** for saving scans.

## Lifetime (the auto-commit trap)

"Transactions are tied very closely to the event loop. If you make a transaction and return to the event loop
without using it then the transaction will become inactive. The only way to keep the transaction active is to make a
request on it. ... As long as there are pending requests the transaction remains active. ... If you start seeing
TRANSACTION_INACTIVE_ERR error codes then you've messed something up."

**Rule:** never `await` non-IDB work (fetch, `blob.arrayBuffer()`, `convertToBlob`, a timer) between requests
of one transaction. Prepare every Blob first, then open the transaction and issue all `put`s synchronously.
Measured in example 02 (Chromium), there are two failure modes:
- A request is still pending when you `await` something else, then call `put` → **`TransactionInactiveError`**
  (the transaction is alive but not active).
- No request is pending, so the transaction auto-commits during the `await` → **`InvalidStateError`** ("The
  transaction has finished"). A later `put` silently belongs to nothing, so you must catch both.

## Errors, abort, complete

- "the default behavior of an error is to abort the transaction in which it occurred. Unless you handle the error by
  first calling `stopPropagation()` ... the entire transaction is rolled back." "If you don't handle an error event or
  if you call `abort()` on the transaction, then the transaction is rolled back and an `abort` event is fired".
- `complete` "is fired when the transaction has successfully committed". **Resolve your save promise on
  `tx.oncomplete`, not on the request's `onsuccess`**: a request can succeed and the transaction still abort later.

## Blobs

- Terminology page: "Blobs and files can be stored". Values are stored with the structured clone algorithm, so a
  record like `{ id, createdAt, thumb: Blob }` can be stored as is. No base64 is needed.
- Team layout: `scans` holds small metadata plus a thumbnail Blob (fast library grid). `images` holds full-size Blobs by
  the same `id`. Both are written in **one** readwrite transaction, so a scan is never half-saved.

Verified in `examples/02-atomic-save-blobs` (atomic two-store save, rollback on a duplicate key, Blob survives a
reload with identical bytes, inactive-transaction error reproduced).

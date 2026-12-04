# What to test for this app: CV accuracy, Mat leaks, persistence

**Sources:**
- OpenCV.js tutorials (delete rules): https://docs.opencv.org/4.13.0/de/d06/tutorial_js_basic_ops.html
- MDN `WebAssembly.Memory.grow()` (memory only grows): https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/grow
- MDN "Using IndexedDB": https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
- MDN "Storage quotas and eviction criteria": https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

## CV accuracy
- Keep fixtures **labelled**: `fixtures/labels.json` stores ground-truth corners. Assert the max corner error is
  ≤ 2 % of the image diagonal (or a pixel bound for small frames). Never assert exact pixels.
- Generate synthetic fixtures with a script (reproducible). Add real photos (receipts, glare, low contrast, busy desk)
  with hand-labelled corners as the set grows (skill cv-tuning-test-images).

## Mat leaks (measured lesson)
- The Wasm heap only grows, and opencv.js reserves **128 MiB** at start. A leak test that runs too few scans passes
  even with a leak. Measured: with `rgba.delete()` removed, **20 scans did not grow the heap** (82 MB of leaks fit in the
  headroom), but **40 scans grew it 128 → 256 MiB**. Size the loop so `scans × leaked bytes per scan` exceeds the
  reserved headroom, and **mutation-test** the leak test (remove a `delete()` and confirm it fails).

## Persistence
- Same browser context + `page.reload()` = real persistence test (IndexedDB is per profile).
- A fresh context = new user (empty DB).
- Test multi-tab upgrades with two pages in one context (indexeddb-expert example 03).
- Quota: use DevTools "Simulate custom storage quota" manually, or stub `navigator.storage.estimate` in unit tests; assert
  the "Storage is full" state appears on `QuotaExceededError`.

## Tests must check the result the user sees
- Measured lesson from our own spec: the status said "Scan saved" while the library rendered **nothing** (a bug in the
  render code). A test that only checked the status would have passed. Always assert the user-visible outcome (the
  library item, the corner values, the stored Blob).

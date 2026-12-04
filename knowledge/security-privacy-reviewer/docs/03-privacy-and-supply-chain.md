# Privacy by design and supply-chain integrity

**Sources:**
- Apple HIG "Privacy": https://developer.apple.com/design/human-interface-guidelines/privacy
- MDN "Storage quotas and eviction criteria" (data stays per origin on the device): https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- MDN "Using IndexedDB" → Security (same-origin): https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB#security
- npm package used to obtain the official build: https://www.npmjs.com/package/@techstark/opencv-js (4.12.0-release.1)

## Privacy (quoted HIG rules → our audit checks)
| HIG | Audit check |
|---|---|
| "Request access only to data that you actually need." | Only the camera, and only video (`audio: false`). |
| "Avoid requesting permission at launch" | No `getUserMedia` call before the user taps **Scan**. |
| "Be transparent about how your app collects and uses people's data." | `docs/privacy.md` + one line in the app: "Photos stay on this device." |
| (MDN) "IndexedDB uses the same-origin principle" | Scans never leave the origin. CSP `connect-src 'self'` and no analytics make sure. |

Release audit: (1) DevTools → Network during a full scan shows **no requests except same-origin static files**. (2) `grep`
the repo for `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket` and third-party hosts. (3) Export and **Delete all**
work, and Delete all really empties both stores.

## Supply chain
- opencv.js is the only third-party runtime code. It is pinned at `vendor/opencv-4.12.0/opencv.js` and never edited.
- `SOURCE.md` records: origin (npm `@techstark/opencv-js@4.12.0-release.1`, `dist/opencv.js`), size (**10,872,779 bytes**), and **SHA-256 `bd0c3e6448043de04f6a64a12cb7b759f78c3ab8f7c35c9f2e0f71c88bb17103`** (measured when downloaded for
  these examples).
- CI or pre-deploy runs `examples/03-verify-vendor/verify-vendor.js`, which fails if any vendored file's hash differs from its
  `SOURCE.md`.
- Dev dependencies (Playwright, axe) are pinned exact versions with a lockfile. They never ship to the site.

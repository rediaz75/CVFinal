# Privacy notes

Where does the data go? Nowhere: it stays on the device.

| Data | Where it lives | Leaves the device? |
|---|---|---|
| Photos you pick or take | Memory, then IndexedDB (`docscanner` → `images.original`) | No |
| Scans and thumbnails | IndexedDB (`images.result`, `scans.thumb`) | No; **Download** saves a copy only when you ask |
| Scan names, dates, corners, cleanup mode | IndexedDB (`scans`, `settings`) | No |

## How this is enforced

- The CSP in `app/_headers` allows only same-origin scripts, workers, fetches and images (`connect-src 'self'`,
  `img-src 'self' blob: data:`), and no third-party hosts.
- The only fetches are same-origin static files: the engine and the sample photos.
- No analytics, no third-party scripts, no fonts from other sites, no cookies.
- **Take Photo** uses the file input's `capture` attribute, so the browser's own camera UI takes the photo. The app
  never opens a live camera stream. `Permissions-Policy` limits the camera to this site and blocks the microphone and
  geolocation.
- `tests/specs/engine.spec.js` ("privacy") checks that a full scan, the viewer and both info pages make no off-origin
  requests and trigger no CSP violations.

## Deleting data

- **Delete** removes one scan.
- **Reset App Data** deletes the whole database.
- Clearing site data in the browser removes everything.

## Supply chain

`app/vendor/opencv-4.12.0/opencv.js` is pinned, with its SHA-256 in `SOURCE.md`. Check it with
`node tests/tools/verify-vendor.js app/vendor`. Dev dependencies (Playwright, axe) are used for tests only and are
not published.

---
name: privacy-by-design
description: "Guarantee the scanner is private by design: all processing and storage on-device, no network calls with image data, no telemetry or third-party scripts, camera minimization, user-controlled deletion and export. Use when reviewing features, dependencies or releases."
metadata:
  roster-id: S50
  owner: security-privacy-reviewer
  shared-by: [security-privacy-reviewer]
---
# Privacy by design

## Invariants (release blockers if violated)
1. Images, scans and metadata **never leave the device**. The only network traffic is same-origin GETs for static files.
2. **No analytics, no third-party scripts, fonts or CDNs at runtime**, no error-reporting services.
3. Camera is active only on the Capture screen. Tracks are stopped immediately after capture or when leaving. No audio.
4. Storage is local (IndexedDB) and visible to the user (storage meter). It can be exported and fully deleted from inside the app.
5. No accounts, no cookies, no API keys.

## Verification
- **HAR audit:** record DevTools Network for the full flow. Every request is same-origin GET for a static file. Zero POST/PUT, zero `blob:` uploads, zero third-party hosts.
- `connect-src 'self'` in the CSP (`security-headers-csp`).
- `grep` the codebase for `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `navigator.sendBeacon`, external URLs. Each hit must be justified.
- Strip EXIF/GPS from test fixtures. Never store location. Optionally strip EXIF from kept originals, since re-encoding via canvas does this.

## User-facing
Add a short privacy note in Settings and the README: "Everything happens on your device. Your scans are stored in this browser only. Clearing site data deletes them."

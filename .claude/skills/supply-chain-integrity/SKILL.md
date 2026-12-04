---
name: supply-chain-integrity
description: "Keep third-party code trustworthy: pin and vendor opencv.js with a recorded SHA-256 and source URL, avoid runtime CDNs, minimize dev dependencies, lockfiles, and verify checksums in CI before deploy. Use when adding or upgrading any dependency."
metadata:
  roster-id: S51
  owner: security-privacy-reviewer
  shared-by: [security-privacy-reviewer]
---
# Supply-chain integrity

- **opencv.js is the only runtime dependency.** It is vendored at `vendor/opencv-<ver>/opencv.js`.
- Record in `vendor/opencv-<ver>/SOURCE.md`: origin URL (official docs build, GitHub release asset, or npm package + version), download date, byte size, **SHA-256**, license (Apache-2.0 for OpenCV 4.5+), and build flags if custom-built.
  ```bash
  sha256sum vendor/opencv-*/opencv.js
  ```
- CI/test step: recompute the hash and compare it with `SOURCE.md`. Fail on mismatch.
- **No runtime CDN loads.** If a CDN fallback is ever approved, use Subresource Integrity (`integrity="sha384-..." crossorigin`) on the script, which can't be used with `importScripts`. That is one more reason to self-host.
- Dev dependencies (Playwright, axe, optional Vite) are pinned with a lockfile (`package-lock.json`). Review new packages for necessity. Prefer none.
- **Upgrade procedure:**
  1. New version folder
  2. Hash + SOURCE.md
  3. Full test suite + leak test
  4. Size check vs the Netlify 10 MB risk
  5. Update the `importScripts` path
  6. Remove the old folder in a later release

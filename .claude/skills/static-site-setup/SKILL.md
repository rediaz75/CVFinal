---
name: static-site-setup
description: "Structure the project as a pure static site for Netlify: folder layout, relative/absolute paths, pinned vendor folder, optional Vite build to dist/, local dev server, manifest and favicons. Use when creating the project skeleton or changing build tooling."
metadata:
  roster-id: S44
  owner: frontend-engineer
  shared-by: [frontend-engineer, netlify-deploy-engineer]
---
# Static-site project setup

```
/
├─ index.html  app.js  scanner-client.js  db.js
├─ scanner.worker.js        (classic worker)
├─ cv/pipeline.js           (imported by the worker via importScripts or inlined)
├─ ui/  styles/  assets/icons/
├─ vendor/opencv-<ver>/opencv.js
├─ manifest.webmanifest  favicon.svg  icons/192.png  icons/512.png
├─ _headers  netlify.toml
└─ tests/ (Playwright, fixtures)   docs/   design/
```

## Rules
- **No build is required.** `netlify.toml` → `[build] publish = "."`. If Vite is adopted: `publish = "dist"`, and copy `vendor/` and `scanner.worker.js` **unbundled** (`public/`), because the worker uses `importScripts`.
- Use **root-absolute** URLs for the worker and vendor (`/scanner.worker.js`, `/vendor/...`), so they resolve the same from any page.
- Local dev: `npx serve .` or `python3 -m http.server`. Use a server, not `file://`, because workers, modules and IndexedDB need an http(s) origin. `localhost` counts as secure for the camera.
- `.gitignore`: `node_modules/`, `dist/`, `test-results/`, `playwright-report/`.
- `package.json` only for dev tools (Playwright, optional Vite, axe). Zero runtime dependencies besides the vendored opencv.js.
- Optional PWA: a manifest for "Add to Home Screen". A Service Worker only if the team commits to maintaining it (doc 5, case H).

---
name: netlify-static-hosting
description: "Deploy the scanner as a static site on Netlify: publish directory, netlify.toml, deploy previews and their separate origins, atomic deploys and cache invalidation, reading deploy logs, Netlify CLI, the over-10 MB file risk. Use when deploying or debugging hosting."
metadata:
  roster-id: S48
  owner: netlify-deploy-engineer
  shared-by: [netlify-deploy-engineer]
---
# Netlify static hosting

Reference: `docs/04-netlify-deployment.md`.

```toml
# netlify.toml
[build]
  publish = "."          # or "dist" if Vite is used
  # command = ""         # none needed for plain static files
```
- Connect the GitHub repo. **`main` → production.** PRs → **Deploy Previews**, each at its own URL, so each is a **separate origin with its own IndexedDB**.
- **Atomic deploys:** every deploy invalidates the CDN cache for that context. Static assets are served fresh-for-a-year at the CDN until the next deploy. The browser default is `max-age=0, must-revalidate`.
- **File size:** Netlify support says files over 10 MB "are not well-supported by our CDN and may fail to upload". opencv.js is ~10.9–13.3 MB. Watch the deploy log's upload step. If it fails or is flaky, escalate to `wasm-expert` for a slim build (`opencv-js-builds`).
- **CLI** (optional): `npx netlify-cli deploy --dir=.`, then `--prod` (requires login, done by the user).
- Custom headers come from `_headers` in the publish dir or `[[headers]]` in `netlify.toml` (`wasm-http-delivery`, `security-headers-csp`). They apply only to files Netlify serves itself.
- **Rollback:** Netlify UI → Deploys → pick a previous deploy → **Publish deploy**. Remember that an older app can then meet a newer DB version, which is handled by `VersionError` UX.
- No environment variables or secrets are needed. If anyone adds one, that violates the fixed decisions.

## Post-deploy checklist
`docs/04-netlify-deployment.md` §4.8.

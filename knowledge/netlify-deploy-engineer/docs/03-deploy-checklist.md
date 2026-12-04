# Deploy checklist (derived from the notes above)

**Sources:** Netlify "Custom headers" https://docs.netlify.com/manage/routing/headers/ ·
Netlify "Deploy overview" https://docs.netlify.com/deploy/deploy-overview/ ·
Netlify "Caching overview" https://docs.netlify.com/build/caching/caching-overview/ ·
Chrome DevTools "Network features reference" https://developer.chrome.com/docs/devtools/network/reference

1. `node knowledge/netlify-deploy-engineer/examples/01-validate-config/validate.js` passes (`netlify.toml` parses; `_headers`
   parses; no ignored headers; CSP present; versioned vendor path has `immutable`).
2. `node knowledge/netlify-deploy-engineer/examples/03-deploy-size-check/size-check.js <publish dir>` shows no file over 10 MB,
   or the risk is accepted in `docs/decisions.md`, with a passing test deploy on record.
3. `vendor/opencv-<ver>/SOURCE.md` SHA-256 matches the file (security-privacy-reviewer).
4. Deploy Preview opened. Check in DevTools → Network: `opencv.js` is 200 then served from the disk cache on reload,
   `content-encoding: br` or `gzip`, and `cache-control: ... immutable`. The console has no CSP violations.
5. Smoke test on the preview URL: upload → scan → save → reload → still in the library.
6. Merge to `main` (production deploy is atomic). Re-run step 4 on the production URL.
7. Remember: every preview is a new origin with an empty library. Don't report "my scans disappeared" on previews as a bug.

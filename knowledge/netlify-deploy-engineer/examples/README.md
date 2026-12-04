# Netlify worked examples (run and verified)

```bash
node knowledge/netlify-deploy-engineer/examples/01-validate-config/validate.js
```

```bash
node knowledge/netlify-deploy-engineer/examples/02-headers-served-locally/run.js
```

```bash
node knowledge/netlify-deploy-engineer/examples/03-deploy-size-check/size-check.js <publish-dir>
```

| Example | Shows | Verified output (2026-12-04) |
|---|---|---|
| `01-validate-config` | A complete `_headers` (CSP from security-privacy-reviewer, Permissions-Policy, nosniff, immutable `/vendor/*`, `.wasm` type) and a no-build `netlify.toml`; `headers-parser.js` implements the documented syntax (comments, wildcards, `:placeholders`, multi-value); `validate.js` parses the TOML with Python `tomllib` and checks 14 team rules | 14/14 pass |
| `02-headers-served-locally` | Emulates Netlify: serves the QA mini app with those headers per path, then scans a fixture in Chromium | CSP on page **and** worker; engine `public, max-age=31536000, immutable`; scan saved under the production CSP; 0 violations. 5/5 pass |
| `03-deploy-size-check` | Raw / gzip-9 / brotli-11 sizes of every file, with a warning over 10 MB (exit code 2) | `vendor/opencv-4.12.0/opencv.js` 10.87 MB raw, 3.51 MB gzip, 2.55 MB brotli → **WARN** (the known M0 risk) |

Lessons from running example 02 (both fixed):
- The first run had a CSP violation: the app used an inline `<style>`, and our CSP has no `'unsafe-inline'`. All CSS must be
  in files. This only shows up when you test with the real headers.
- Header names are case-insensitive. Our local server first sent `no-store` and `immutable` together, because `Cache-Control`
  and `cache-control` were different keys. Normalise header names before merging.

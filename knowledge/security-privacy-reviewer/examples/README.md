# Security and privacy worked examples (run and verified)

```bash
node knowledge/security-privacy-reviewer/examples/01-csp-wasm-opencv/run.js
```

```bash
node knowledge/security-privacy-reviewer/examples/02-csp-pure-wasm/run.js
```

```bash
bash knowledge/security-privacy-reviewer/examples/03-verify-vendor/run.sh
```

| Example | Shows | Verified output (2026-12-04, headless Chromium, opencv.js 4.12.0) |
|---|---|---|
| `01-csp-wasm-opencv` | Page **and** classic worker served with 4 candidate CSPs; worker loads opencv.js and makes a Mat | `'self'` and `'self' 'wasm-unsafe-eval'` fail at `importScripts` ("Evaluating a string as JavaScript violates ... 'unsafe-eval'"); `'unsafe-eval'` (with or without `'wasm-unsafe-eval'`) works. 4/4 pass |
| `02-csp-pure-wasm` | What each keyword controls, with a 53-byte module | `'self'`: CompileError + EvalError; `'wasm-unsafe-eval'`: Wasm ok, `new Function` still EvalError; `'unsafe-eval'`: both ok. 4/4 pass |
| `03-verify-vendor` | `verify-vendor.js` checks every file in `vendor/*/` against `SOURCE.md` (size + SHA-256) and flags unlisted files | pinned file passes; one appended byte fails with the expected and actual hash |

What "good" looks like: the CSP is **measured** against the exact pinned build, not copied from a blog; it allows only
`'self'` origins; and the vendored engine is checked byte for byte before every deploy.

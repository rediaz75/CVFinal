# Content Security Policy for a Wasm app

**Sources:**
- MDN "Content Security Policy (CSP)": https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
- MDN CSP `script-src` (unsafe-eval, wasm-unsafe-eval): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src

## From MDN (quoted)
- "The `'unsafe-eval'` source expression controls several script execution methods that create code from strings. If a page has
  a CSP header and `'unsafe-eval'` isn't specified with the `script-src` directive, the following methods are blocked": `eval()`,
  `Function()` and string arguments to `setTimeout`/`setInterval`, among others.
- "The `'wasm-unsafe-eval'` source expression controls WebAssembly execution. If a page has a CSP header and
  `'wasm-unsafe-eval'` isn't specified in the `script-src` directive, WebAssembly is blocked from loading and executing".
- "The `'wasm-unsafe-eval'` source expression is more specific than `'unsafe-eval'` which permits both compilation (and
  instantiation) of WebAssembly and, for example, the use of the `eval` operation". "If the `'unsafe-eval'` source keyword is
  used, then this overrides any occurrence of `'wasm-unsafe-eval'`".

## Measured for our pinned build (examples 01 and 02, Chromium, 2026-12-04)
| `script-src` | plain `.wasm` | `new Function` | opencv.js 4.12 in a worker |
|---|---|---|---|
| `'self'` | CompileError | EvalError | **fails at importScripts**: "Evaluating a string as JavaScript violates ... 'unsafe-eval' is not an allowed source" |
| `'self' 'wasm-unsafe-eval'` | ok | EvalError | **fails** (same message) |
| `'self' 'unsafe-eval'` | ok | ok | **works** |
| `'self' 'wasm-unsafe-eval' 'unsafe-eval'` | ok | ok | **works** |

**Conclusion:** opencv.js 4.12 (Emscripten + embind) evaluates strings while it loads, so the app needs `'unsafe-eval'`.
`'wasm-unsafe-eval'` alone is not enough. We list both: `'wasm-unsafe-eval'` documents intent and becomes the only one needed
if a future build drops string eval. Re-run example 01 whenever opencv.js is upgraded.

## Workers get their own CSP
A dedicated worker created from a URL uses the CSP delivered **with the worker script's response**, not the page's. Our
`_headers` rule applies to `/*`, so `scanner.worker.js` gets the same policy. Example 01 serves both with the header.

## Policy we hand to netlify-deploy-engineer
```
Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'; worker-src 'self';
  img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; style-src 'self'; font-src 'self';
  object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```
- No third-party hosts anywhere (CLAUDE.md: no runtime requests to third parties). `connect-src 'self'` also blocks
  exfiltration by `fetch`.
- `blob:` for images (object URLs of scans) and media (camera preview uses `srcObject`, which needs no URL; `blob:` covers
  fallbacks).
- No `'unsafe-inline'`: all scripts and styles are files.

---
name: security-headers-csp
description: "Security headers for the static scanner on Netlify: a CSP that allows WebAssembly (wasm-unsafe-eval, unsafe-eval for embind) and blob: images, Permissions-Policy camera=(self), nosniff, referrer policy, frame-ancestors, optional COOP/COEP. Use when writing _headers or debugging blocked scripts."
metadata:
  roster-id: S49
  owner: security-privacy-reviewer
  shared-by: [security-privacy-reviewer, netlify-deploy-engineer]
---
# Web security headers (CSP etc.)

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'; worker-src 'self'; img-src 'self' blob: data:; media-src 'self' blob: mediastream:; connect-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  Permissions-Policy: camera=(self), microphone=(), geolocation=()
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
```

## Why each piece is needed
- `'wasm-unsafe-eval'`: compiling the OpenCV Wasm module.
- `'unsafe-eval'`: the embind glue in the inspected builds (4.12, 5.0) contains `new Function(...)`. Try removing it on the final build. Keep it only if `cv` fails to initialize without it.
- `worker-src 'self'`: our classic worker.
- `img-src blob: data:`: object URLs for scans and thumbnails.
- `media-src mediastream: blob:`: the camera preview.
- `connect-src 'self'`: enforces that **no data can be sent anywhere else**. This is the privacy backstop.
- `style-src 'unsafe-inline'`: only if inline styles are used for handle positions. Prefer SVG attributes or CSSOM so this can be dropped.

## Optional
`Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp`. Only for a threaded Wasm build (SharedArrayBuffer). Not needed by default.

## Testing
- Load the deployed site and check the Console for CSP violations during the full flow (load, camera, scan, save, export).
- Use `Content-Security-Policy-Report-Only` first on a Deploy Preview, then enforce.

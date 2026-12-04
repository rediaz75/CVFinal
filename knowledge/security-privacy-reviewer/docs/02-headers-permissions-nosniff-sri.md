# Other security headers: Permissions-Policy, nosniff, referrer, SRI

**Sources:**
- MDN `Permissions-Policy: camera`: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/camera
- MDN `X-Content-Type-Options`: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options
- MDN "Subresource Integrity": https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity
- MDN "Secure contexts": https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts

## Permissions-Policy
- Syntax: `Permissions-Policy: camera=<allowlist>`. "The default allowlist for `camera` is `self`."
- We set it explicitly and turn off what we don't use:
  `Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=(), usb=()`
- Measured (frontend-engineer example 02): `camera=()` makes `getUserMedia` reject with `NotAllowedError`, so the policy really
  is enforced.

## X-Content-Type-Options: nosniff
- "Blocks a request if the request destination is of type `style` and the MIME type is not `text/css`, or of type `script` and
  the MIME type is not a JavaScript MIME type." This protects `importScripts('/vendor/.../opencv.js')` from being served or
  interpreted as anything else.

## Subresource Integrity (and why we use a checksum instead)
- SRI "enables browsers to verify that resources they fetch (for example, from a CDN) are delivered without unexpected
  manipulation" via `integrity="sha384-..."`. "Currently the allowed prefixes are `sha256`, `sha384`, and `sha512`."
- `importScripts()` has no `integrity` option, and we never load from a CDN (opencv.js is vendored, same origin). So we verify
  the **SHA-256 at build/deploy time** against `vendor/opencv-<ver>/SOURCE.md` (example 03), instead of in the browser.

## Secure context
- `getUserMedia`, `navigator.storage.persist()` and `estimate()` need a secure context: "a page loaded using HTTPS or the
  `file:///` URL scheme, or a page loaded from `localhost`" (MDN getUserMedia). Netlify serves HTTPS.

## Other headers we set
`Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` (legacy twin of `frame-ancestors 'none'`),
`Cross-Origin-Opener-Policy: same-origin`. We do **not** set COEP: we don't need SharedArrayBuffer (single-thread opencv.js).

# 4. Deploying on Netlify (static site): Serving `opencv.js` and WebAssembly

Sources: [Netlify Custom headers](https://docs.netlify.com/manage/routing/headers/), [Netlify Caching overview](https://docs.netlify.com/build/caching/caching-overview/), [Netlify support forum: files over 10 MB](https://answers.netlify.com/t/deploy-stage-takes-a-long-time-throws-an-error-but-then-works-anyway/84372), [MDN `WebAssembly.instantiateStreaming`](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static).

## 4.1 Site layout

No build step is required. Plain HTML/JS can be published as-is. If the team adds a bundler (for example Vite), the same rules apply to its `dist/` output.

```
/ (publish directory)
├── index.html
├── app.js, db.js, ui.css
├── scanner.worker.js            # classic worker, importScripts() opencv
├── vendor/
│   └── opencv-4.13.0/
│       └── opencv.js            # pinned, versioned path => safe to cache "immutable"
├── _headers                     # Netlify custom headers (or [[headers]] in netlify.toml)
└── netlify.toml                 # publish = ".", optional headers
```

## 4.2 File size: the main deployment risk

Measured locally on the npm redistribution `@techstark/opencv-js` of the official build. The WASM is embedded base64 in one `.js` file:

| Build | Raw | gzip -9 | Brotli (Node default) |
|---|---|---|---|
| 4.12.0 | **10.87 MB** | 3.51 MB | 2.55 MB |
| 5.0.0 | **13.30 MB** | 3.75 MB | 2.71 MB |

The `docs.opencv.org/4.13.0/opencv.js` file could not be downloaded from the research sandbox. Expect it in the same ~10–13 MB range, and **measure it before deploying**.

**Netlify guidance:** a Netlify support engineer states: *"Files over 10 MB in size are not well-supported by our CDN and may fail to upload to our system, causing your entire deploy to fail."* This is a forum statement, not a documented hard limit; other users report successful uploads of 10–26 MB files. The stock `opencv.js` sits **right at or above** that line.

**Plan (in order):**

1. **Try the stock pinned file first.** Deploy early (day 1) with just `index.html` + `vendor/opencv-*/opencv.js` and confirm that the deploy succeeds and the file serves with compression (§4.5).
2. **If the deploy is flaky or fails, use a custom slim build.** Follow [Build OpenCV.js](https://docs.opencv.org/4.13.0/d4/da1/tutorial_js_setup.html) (Emscripten + `build_js.py`) and trim the exported functions in `platforms/js/opencv_js.config.py` to `core` + `imgproc` only. We need cvtColor, GaussianBlur, Canny, dilate, findContours, approxPolyDP, arcLength, contourArea, isContourConvex, getPerspectiveTransform, warpPerspective, adaptiveThreshold, threshold, resize and medianBlur. Dropping dnn/objdetect/video/features2d/calib3d should shrink it substantially **(verify actual size)**.
3. **Alternative:** build without `SINGLE_FILE`, so you get `opencv.js` + `opencv_js.wasm` and two smaller files. The `.wasm` must then be served as `application/wasm` (§4.4).
4. **Last resort (breaks "served from our own site"):** load a pinned copy from a public npm CDN. Only do this if the course rules allow it.

Do **not** commit huge files repeatedly with changes. Keep the vendor file versioned and unchanged so Netlify's deploy diffing skips re-uploading it.

## 4.3 Headers file (`_headers` in the publish directory)

Netlify syntax: a path line, then indented `Header: value` lines. `#` starts a comment. Wildcards `*` and `:placeholders` are allowed. Repeated header names are concatenated.

```
# Long-lived, never-changing vendor files (path contains the version)
/vendor/*
  Cache-Control: public, max-age=31536000, immutable
  Cross-Origin-Resource-Policy: same-origin

# Separate .wasm (only if we ship a non-SINGLE_FILE build)
/vendor/*.wasm
  Content-Type: application/wasm

# App shell: always revalidate so new deploys are picked up immediately
/*
  Cache-Control: public, max-age=0, must-revalidate
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(self)
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'; worker-src 'self'; img-src 'self' blob: data:; media-src 'self' blob: mediastream:; connect-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'
```

Equivalent `netlify.toml` form:

```toml
[build]
  publish = "."

[[headers]]
  for = "/vendor/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

Notes:

- **Rule ordering:** when several path rules match, Netlify merges their headers. **(verify)** that `/vendor/*` ends up with only the immutable `Cache-Control` and not a concatenation with the `/*` one. Inspect the real response in DevTools → Network after the first deploy. If they merge, scope the `/*` rule to the HTML and app files instead, for example `/`, `/index.html`, `/*.js` outside vendor.
- **Headers Netlify ignores:** you cannot set `Content-Encoding`, `Content-Length`, `Accept-Ranges`, `Age`, `Connection`, `Date`, `Server`, `Transfer-Encoding` and a few others. **Don't upload pre-compressed `.br`/`.gz` files and try to label them.** Let Netlify compress.
- **Custom headers only apply to files Netlify serves itself**, not to functions or proxies. That is fine for a static site.
- Headers are global for all deploy contexts. Branch-specific headers need the copy-a-file-in-build-command workaround from the docs.

## 4.4 MIME types

- `.js` → `text/javascript` / `application/javascript`. Netlify's default is fine. With `X-Content-Type-Options: nosniff`, scripts and workers **must** have a JS MIME type, which they will.
- `.wasm` → **`application/wasm`**. `WebAssembly.instantiateStreaming()` / `compileStreaming()` **reject any other Content-Type**. Emscripten falls back to the slower ArrayBuffer path or fails, depending on the build. The single-file build has no `.wasm` request, so this only matters if we split the files. Set it explicitly in `_headers` (above) and verify in DevTools.
- Do not put `.wasm` behind a SPA catch-all redirect (`/* /index.html 200`). A missing file would then come back as `text/html` and give confusing "incorrect response MIME type" / "expected magic word" errors. If we add a SPA redirect, make sure real files win (Netlify serves existing files before redirects by default unless the rule is forced with `!`).

## 4.5 Caching behaviour on Netlify

From the caching docs:

- Static assets are cached on Netlify's edge **and invalidated automatically on every deploy** (atomic deploys). Within a deploy, static responses are treated as fresh for up to a year at the CDN.
- **Defaults sent to the browser** if you set nothing:
  - `Cache-Control: public, max-age=0, must-revalidate`
  - CDN: `Netlify-CDN-Cache-Control: public, s-maxage=31536000, must-revalidate`

  So by default the browser **revalidates `opencv.js` on every page load** (a 304 round-trip, or a full re-download if the ETag changed after a deploy).
- Recommendation: put opencv in a **versioned path** and mark it `immutable` with a 1-year `max-age` (above). To upgrade OpenCV, change the folder name (`opencv-4.13.0` → `opencv-4.14.0`) and the `importScripts` URL. Keep `index.html`, `app.js` and the worker on the default `max-age=0, must-revalidate` so a deploy takes effect on the next reload.
- **Compression:** Netlify compresses text assets (gzip/Brotli) on the fly. Verify after deploy with DevTools → Network → `opencv.js` → *Response Headers* → `content-encoding: br` and a transfer size of ~2.5–3.5 MB, not ~11–13 MB.
- **Optional offline support:** a small Service Worker can cache-first the vendor file and app shell with the Cache API, for an offline-capable PWA. It adds a "stale service worker" failure mode (doc 5), so only add it if the team will maintain it.

## 4.6 HTTPS, camera and cross-origin isolation

- Netlify serves every site over **HTTPS**. `getUserMedia` (webcam) requires a secure context, so it works on `*.netlify.app` and custom domains. On a local dev machine, `http://localhost` also counts as secure.
- `Permissions-Policy: camera=(self)` allows the camera for our own origin only.
- **Threads/SIMD builds:** if we ever ship a *threaded* OpenCV.js (needs `SharedArrayBuffer`), the page must be **cross-origin isolated**:

  ```
  /*
    Cross-Origin-Opener-Policy: same-origin
    Cross-Origin-Embedder-Policy: require-corp
  ```

  The default single-threaded build does **not** need this, so skip it unless we switch builds.

## 4.7 CSP and WebAssembly

- Compiling WebAssembly under a CSP requires `'wasm-unsafe-eval'` in `script-src`.
- The OpenCV.js builds inspected (4.12, 5.0) also contain `new Function(...)` (embind-generated glue), which needs `'unsafe-eval'`. Test the CSP in the console before deploying. If it blocks something, `cv` never becomes ready, which looks like a "hang" (doc 5). Simplest choice for a class project: start with no CSP, then add the one above and test.

## 4.8 Deployment checklist

- [ ] `publish` directory set (`.` or `dist`). No build command is needed for plain static files.
- [ ] `vendor/opencv-<ver>/opencv.js` deployed. The deploy log shows no upload errors.
- [ ] Network tab: `opencv.js` has `content-encoding: br` or `gzip`, `cache-control: public, max-age=31536000, immutable`, and status 200 on the first load / from the cache on the second.
- [ ] `.wasm` (if any): `content-type: application/wasm`.
- [ ] Worker loads, and `ready` arrives within a few seconds on desktop and within ~10 s on a mid-range phone over 4G.
- [ ] Camera works on the `https://…netlify.app` URL.
- [ ] Remember: Deploy Preview URLs are different origins, so each has its own IndexedDB library.

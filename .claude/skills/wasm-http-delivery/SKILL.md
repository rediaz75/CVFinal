---
name: wasm-http-delivery
description: "Serve opencv.js and any .wasm correctly over HTTP on Netlify: MIME types (application/wasm), compression, versioned immutable caching, _headers rules. Use when configuring headers, upgrading OpenCV.js or debugging load errors."
metadata:
  roster-id: S21
  owner: netlify-deploy-engineer
  shared-by: [netlify-deploy-engineer, wasm-expert]
---
# HTTP delivery of Wasm

Reference: `docs/04-netlify-deployment.md`.

```
# _headers
/vendor/*
  Cache-Control: public, max-age=31536000, immutable
/vendor/*.wasm
  Content-Type: application/wasm
```

- Put each opencv version in its **own folder** (`/vendor/opencv-4.13.0/`). To upgrade, use a new folder and change the `importScripts` URL. Never overwrite a file served as immutable.
- The app shell (`/`, `*.html`, app JS, the worker) keeps Netlify's default `Cache-Control: public, max-age=0, must-revalidate`, so deploys take effect on the next load.
- **Compression:** Netlify compresses on the fly. You can't set `Content-Encoding` yourself, so don't upload `.br`/`.gz` variants. Verify that `content-encoding: br|gzip` is present.
- `.js` needs a JS MIME type (required with `nosniff`). `.wasm` must be `application/wasm`, or streaming compile throws "Incorrect response MIME type".
- Don't let a SPA catch-all (`/* /index.html 200`) shadow vendor files. An HTML response instead of Wasm causes "expected magic word 00 61 73 6d".
- Verify after each deploy:
  ```bash
  curl -sI -H 'Accept-Encoding: br' https://<site>/vendor/opencv-<ver>/opencv.js
  ```
  Check the status, content-type, content-encoding and cache-control. Then cross-check in DevTools → Network.

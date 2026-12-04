# opencv.js 4.12.0 (pinned, never edited in place)

Origin: npm package `@techstark/opencv-js@4.12.0-release.1`, file `package/dist/opencv.js`
(a redistribution of the official OpenCV.js build; WebAssembly embedded as base64 in this one file).
Fetched with `bash knowledge/_tools/get-opencv.sh 4.12.0` (runs `npm pack @techstark/opencv-js@4.12.0-release.1`).

- Package page: https://www.npmjs.com/package/@techstark/opencv-js
- Upstream project: https://github.com/opencv/opencv (OpenCV.js docs: https://docs.opencv.org/4.12.0/d5/d10/tutorial_js_root.html)
- License: Apache-2.0 (OpenCV 4.5+)

| file | bytes | hash |
|---|---|---|
| opencv.js | 10872779 | sha256:bd0c3e6448043de04f6a64a12cb7b759f78c3ab8f7c35c9f2e0f71c88bb17103 |

Verify: `node tests/tools/verify-vendor.js app/vendor`

Notes:
- The file is just over Netlify's 10 MB "not well supported" line. See `docs/decisions.md` (D-04) and the README.
- The build's global `cv` is a thenable: delete `cv.then` before resolving a Promise with it.
- Under CSP it needs `'unsafe-eval'` in addition to `'wasm-unsafe-eval'`.

# Troubleshooting

Short fixes first, then the developer view. The background research is in
[hangs and DevTools](05-troubleshooting-hangs-devtools.md).

## The status pill never says "Scanner ready"

1. Wait up to 30 seconds on a slow connection. After 30 seconds the app shows an error banner with **Try Again**.
2. Click **Try Again**. This starts a fresh scanner engine (Web Worker).
3. In DevTools → **Network**, check that `vendor/opencv-4.12.0/opencv.js` returns 200 and about 10.9 MB.
   - A 404 or a short file on Netlify points to the over-10 MB upload risk. See the README.
4. In DevTools → **Console**, look for "Content Security Policy" errors. The engine needs
   `script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'` on both the page and `scanner.worker.js`.

## A save or an update waits forever

Another tab holds the library open. The app shows "Close other Scanner tabs to finish." Close them. If no other tab
is open:

1. Click **Reset App Data** under **Settings**.
2. If that is blocked too, open DevTools → **Application** → **IndexedDB** → `docscanner` → **Delete database**.
3. Or use **Application** → **Storage** → **Clear site data**.

## The page outline is wrong

Drag the corners. Detection works best with a light page on a darker, plain background. A cluttered or white desk can
hide the page edges.

## Run the checks a developer would run

```bash
node tests/tools/check-deploy-config.js
```

```bash
node tests/tools/verify-vendor.js app/vendor
```

```bash
npx playwright test -c tests/playwright.config.js --trace off
```

# Smart Document Scanner

Turn a photo of a receipt or page into a flat, clean, black-and-white scan, right in your browser. Nothing is uploaded.
The app finds the page edges with OpenCV.js (WebAssembly) in a background Web Worker, flattens the page with a
perspective warp, cleans it up with an adaptive threshold, and keeps every scan in the browser's IndexedDB, so your
library survives a refresh.

- Static site, no build step, no server, no API keys, no third-party requests.
- Publish folder: [`app/`](app/). Only that folder goes to Netlify.
- Two sample photos (synthetic) are built in: click **Receipt** or **Printed page** on the home screen.

## What's in the repository

| Path | What it is |
|---|---|
| `app/index.html`, `app/app.js`, `app/ui/` | The app: upload or take a photo, adjust corners, library, viewer, **Reset App Data** |
| `app/how-it-works.html`, `app/resources.html` | "How it works" in plain words, and every link the project relies on |
| `app/cv/pipeline.js` | Computer vision: `detectPage`, `warpAndClean` (runs only in the worker) |
| `app/scanner.worker.js`, `app/scanner-client.js` | Classic Web Worker that loads OpenCV.js once, plus its client with timeouts and restart |
| `app/db.js` | The only IndexedDB code: versioned schema, atomic saves, blocked-upgrade handling, reset |
| `app/styles/tokens.css`, `app/styles/app.css` | Design tokens (light, dark, reduced transparency, increased contrast) and components |
| `app/vendor/opencv-4.12.0/` | Pinned `opencv.js` and `SOURCE.md` (origin and SHA-256) |
| `app/samples/` | `receipt.jpg` and `page.jpg`, synthetic photo-like samples |
| `app/_headers`, `netlify.toml` | Netlify headers (CSP, caching, `.wasm` MIME type) and config |
| `tests/` | Playwright end-to-end tests, the local server, and deploy and vendor checks |
| `docs/` | User guide, troubleshooting, decision log, research notes |

## Run it locally

You need Node.js 18 or later. The OpenCV.js engine is already committed, so there is nothing to download.

1. Start the local server. It serves `app/` with the same headers Netlify applies from `app/_headers`:

   ```bash
   node tests/tools/serve.js 4317
   ```

2. Open `http://127.0.0.1:4317/` in Chrome, Edge, Firefox or Safari.
3. Click **Receipt** under "No photo handy? Try a sample", check the corners, and click **Save Scan**.

Opening `app/index.html` straight from disk (`file://`) does not work: browsers block workers and modules there.

## Run the tests

The tests use Playwright with the Chromium that is already installed on your machine. Install the two pinned dev
dependencies once:

```bash
npm ci
```

If your machine has no Playwright browser yet, install one with `npx playwright install chromium`. Skip this step if
Chromium is already installed.

Run the end-to-end suite (20 tests: both samples end to end, upload, modes, corner editor, viewer, persistence, blocked
reset, outdated tab, engine failure and retry, the 40-scan memory leak test, main-thread responsiveness, privacy,
accessibility and served headers):

```bash
npx playwright test -c tests/playwright.config.js --trace off
```

Check the deploy configuration and the headers the server actually sends:

```bash
node tests/tools/check-deploy-config.js
```

Check the vendored engine against its recorded SHA-256:

```bash
node tests/tools/verify-vendor.js app/vendor
```

To regenerate the two sample photos (deterministic), run `python3 -I tests/tools/make-samples.py`. It needs Pillow and
NumPy.

## Deploy to Netlify

The repository is deploy-ready: `netlify.toml` publishes `app/` with no build command, and `app/_headers` sets the
headers.

### Option A: connect the GitHub repository (recommended)

1. Sign in to Netlify and choose **Add new project** (called **Add new site** in older dashboards) →
   **Import an existing project** → **GitHub**.
2. Pick the `rediaz75/CVFinal` repository and the `main` branch.
3. Leave the build command empty. Netlify reads `publish = "app"` from `netlify.toml`.
4. Click **Deploy**. Every push to `main` then deploys to production, and pull requests get Deploy Previews.

### Option B: Netlify CLI

```bash
npx netlify-cli login
```

```bash
npx netlify-cli deploy --dir=app
```

```bash
npx netlify-cli deploy --dir=app --prod
```

The first `deploy` makes a draft URL to check; `--prod` publishes.

### After the first deploy, check these

1. Open the site. The status pill changes from "Getting the scanner ready…" to **Scanner ready**.
2. In DevTools → **Network**, `vendor/opencv-4.12.0/opencv.js` returns 200 with
   `Cache-Control: public, max-age=31536000, immutable`, and the page has a `Content-Security-Policy` header.
3. Scan the **Receipt** sample, reload, and check that the scan is still in the library.
4. DevTools → **Console** shows no Content Security Policy errors.

### Known risk: the engine file is over 10 MB

`opencv.js` 4.12.0 is 10.87 MB, with its WebAssembly embedded in the one file. Netlify support says files over 10 MB
"are not well-supported by our CDN and may fail to upload". It usually works, but if the deploy log shows an upload
error, or the file returns 404 or a truncated body, the fallback is a slimmer custom OpenCV.js build (core + imgproc
only) in a new `app/vendor/opencv-<version>-slim/` folder. See [the decision log](docs/decisions.md) (D-04) and
[the Netlify research notes](docs/04-netlify-deployment.md).

### Notes

- HTTPS is required for the camera. Netlify provides it automatically.
- Each Deploy Preview URL is a different origin, so it has its own, separate scan library.
- Netlify ignores `_headers` rules for headers such as `Content-Encoding`. Ours contains none, and the deploy check
  verifies this.

## How it works

1. You upload or take a photo, or pick a sample.
2. The worker decodes it and finds the page: grayscale → Gaussian blur → Canny edges → contours → Douglas-Peucker
   polygon approximation → the largest convex quadrilateral. A threshold-based detector is the fallback.
3. You adjust the four corners if needed (drag them, or use the arrow keys).
4. A perspective warp flattens the page, with a perspective-correct aspect ratio. An adaptive threshold makes it
   black and white (or choose **Grayscale** or **Color**).
5. The original photo, the result and a thumbnail are saved together in one IndexedDB transaction.

For plain-language background, open **How it works** in the app. For the full design, see the
[research notes](docs/README.md), the [decision log](docs/decisions.md) and the [user guide](docs/user-guide.md).

## Privacy

All processing and storage happen on your device. The Content Security Policy allows same-origin requests only
(`connect-src 'self'`), the app has no analytics, and a test checks that a full scan makes no third-party requests.
See [privacy notes](docs/privacy.md).

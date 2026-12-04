# Smart Document Scanner

Turn a photo of a receipt or page into a clean, flat, black-and-white scan, right in your browser. Nothing is uploaded:
the app finds the page edges with OpenCV.js (WebAssembly) in a background worker and keeps your scans in the browser's
IndexedDB.

<!-- docs-lint: links-relative-to-repo-root -->
<!-- Worked example of the README's top. Rules applied: say what it does in one paragraph, second person, active
     voice, one command per code block, numbered steps for sequences, descriptive link text. -->

## Run it locally

You need Node.js 18 or later.

1. Download the pinned engine (about 11 MB, once):

   ```bash
   bash knowledge/_tools/get-opencv.sh
   ```

2. Start a local server from the repository root:

   ```bash
   node knowledge/_tools/static-server.js . 4173
   ```

3. Open `http://localhost:4173` in Chrome, Edge, Firefox, or Safari.

## How it works

1. You take or upload a photo.
2. A web worker finds the largest four-sided outline (Canny edges, contours, polygon approximation).
3. A perspective warp flattens the page, and an adaptive threshold makes it black and white.
4. The scan and a thumbnail are saved together in one IndexedDB transaction.

For the full design, see the [research notes](docs/README.md) and the [team of agents](docs/expert-roster.md).

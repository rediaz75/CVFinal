# Static site structure (no build step needed)

**Sources:**
- MDN "JavaScript modules": https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
- MDN `Worker()` constructor (classic vs module workers): https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker
- Netlify "File-based configuration": https://docs.netlify.com/build/configure-builds/file-based-configuration/

## Layout (agreed in CLAUDE.md / architecture-contract)
```
/index.html            app shell, <script type="module" src="/app.js">
/app.js                ES module: routing, screens
/ui/*.js               components (capture, corner-editor, library, settings)
/styles/tokens.css     Sable    /styles/app.css  components
/db.js                 IndexedDB (only place that touches it)
/scanner-client.js     talks to the worker
/scanner.worker.js     CLASSIC worker: importScripts('/vendor/opencv-4.12.0/opencv.js')
/vendor/opencv-4.12.0/opencv.js + SOURCE.md (SHA-256)
/_headers, /netlify.toml
```
- Main thread uses ES modules (`<script type="module">`, `import`). They are deferred by default and in strict mode.
- The worker must be **classic** because opencv.js is not an ES module and `importScripts` "cannot be used in module workers"
  (MDN importScripts). See the wasm-expert knowledge.
- Root-relative paths (`/vendor/...`) work the same locally and on Netlify. Serve locally with
  `node knowledge/_tools/static-server.js . 4173`. Do not use `file://`: modules and workers need HTTP.

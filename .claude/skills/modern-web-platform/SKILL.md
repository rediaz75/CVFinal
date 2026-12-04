---
name: modern-web-platform
description: "Modern JavaScript, HTML and CSS conventions for this framework-free static app: ES modules on the main thread, classic worker for opencv.js, async/await, semantic HTML, custom properties. Use when writing any app code."
metadata:
  roster-id: S16
  owner: frontend-engineer
  shared-by: [frontend-engineer, opencv-js-expert, wasm-expert, indexeddb-expert]
---
# Modern JavaScript / HTML / CSS

- **No framework is required.** The main thread uses native ES modules (`<script type="module" src="app.js">`). Vite is optional, for dev server and bundling only. The output must remain static files.
- **The worker is classic** (`new Worker('/scanner.worker.js')`), because `importScripts` is needed for UMD `opencv.js`. Don't convert it to a module worker.
- Use `async/await`, `AbortController` for cancellable operations, `structuredClone`, and optional chaining. Target evergreen Chrome, Edge, Firefox, Safari 16.4+ **(verify)**.
- **HTML:** semantic elements (`header`, `main`, `nav`, `button`, `dialog`, `figure`). Every control is a real `<button>` or `<input>`. Use `<dialog>` for sheets and alerts.
- **CSS:** custom properties from the design tokens, `@layer` for base/components/utilities, logical properties, `clamp()` for fluid type, container queries for the library grid, `prefers-color-scheme` and `prefers-reduced-motion`.
- **Errors:** never swallow them. Surface them to the UI state (`states-and-error-ux`) and to `console.error` with context.
- **Style:** small pure functions. JSDoc types on public APIs (`ScannerClient`, `db.js`). No globals except `self.cv` in the worker.

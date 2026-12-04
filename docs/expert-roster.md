# Expert Roster: Smart Document Scanner

The team of expert agents needed to **design, build, test and deploy** the Smart Document Scanner.

**Fixed decisions** (every agent works within these):

- Everything runs **in the browser**. The site is deployed on **Netlify as a static site**. There are **no servers, no API keys, and no build-time secrets**.
- **OpenCV.js** does the computer vision.
- **WebAssembly** makes it fast, and the work runs in a **Web Worker**.
- **IndexedDB** keeps the scan library.

Background research for every role is in the other files in [`docs/`](README.md).

## 1. The team at a glance

| # | Agent ID | Name | Status | One-line job |
|---|---|---|---|---|
| 1 | `orchestrator` | **Maren** | **Required** | Runs the team: breaks the project into tasks, assigns them to the right expert, enforces the fixed decisions, sequences handoffs, and signs off each milestone. |
| 2 | `meta-agent` | **Theo** | Requested | Designs and maintains the agents themselves: writes each agent's definition and prompt, sets handoff contracts, reviews how the team is working, and fixes gaps or overlaps. |
| 3 | `opencv-js-expert` | **Iris** | **Required** | Owns the computer-vision pipeline: page detection, corner ordering, perspective warp and black-and-white cleanup, tuned on real receipts and pages. |
| 4 | `wasm-expert` | **Otto** | **Required** | Owns the WebAssembly runtime: loading opencv.js, readiness, the Web Worker and its message protocol, `cv.Mat` memory discipline, and build size (custom slim build if needed). |
| 5 | `indexeddb-expert` | **Nell** | **Required** | Owns the scan library: schema, versioned migrations, atomic transactions, Blob storage, quotas and persistence, multi-tab safety, and export/repair. |
| 6 | `ui-designer-apple-liquid-glass` | **Sable** | Requested | Designs the visual layer in Apple's Liquid Glass style: materials, translucency, typography, color, icons and motion, as a token-based design system. |
| 7 | `ux-designer-apple-hig` | **Wren** | Requested | Designs the experience to Apple's Human Interface Guidelines: flows (capture → adjust → save → library), interaction patterns, error/empty/loading states, and accessibility. |
| 8 | `frontend-engineer` | **Milo** | Needed | Builds the app shell in plain HTML/CSS/JS: the camera and upload, the corner-adjust editor, the library grid and settings, wired to the worker and the database. |
| 9 | `qa-test-engineer` | **Petra** | Needed | Proves it works: Playwright end-to-end tests in real Chromium, a CV image test set, memory-leak and reload-persistence tests, and cross-browser and phone checks. |
| 10 | `netlify-deploy-engineer` | **Dash** | Needed | Ships it: static publish setup, `_headers`/`netlify.toml`, caching and MIME types, the >10 MB file-size risk, deploy previews, and the release checklist. |
| 11 | `security-privacy-reviewer` | **Vera** | Needed | Keeps it safe and private: CSP that still allows Wasm, camera permissions, "no image ever leaves the device" verification, dependency pinning and integrity. |
| 12 | `technical-writer` | **Ellis** | Needed | Writes what people read: README, user guide, the "fix it in Chrome DevTools" troubleshooting page, and the course write-up of the CV method. |

### Roles we deliberately do **not** need

Leaving these out is part of the brief: keep only what a browser-only static app needs.

| Not needed | Why |
|---|---|
| Backend / API engineer | There is no server code. All processing is client-side. |
| Database administrator (SQL/NoSQL server) | Storage is IndexedDB on the user's device, owned by `indexeddb-expert`. |
| Cloud / DevOps / Kubernetes / Docker engineer | Netlify static hosting replaces all infrastructure. `netlify-deploy-engineer` covers it. |
| Auth / identity engineer | There are no accounts and no API keys. The library is per browser origin. |
| ML / model-training engineer | Classic CV (edges, contours, homography, thresholding). No models to train or host. |
| Native iOS/Android developer | It is a web app. Apple *style* comes from Sable and Wren, not native code. |
| Data / analytics engineer | Nothing leaves the device. There is no telemetry pipeline. |

## 2. Role details and skills

Skill IDs (`S01`…) refer to the shared-skills matrix in §3.

### 1. `orchestrator`: Project lead (required)
**Job:** Runs the team: plans, assigns, sequences, integrates and signs off.
- **S01** Project planning & task decomposition: milestones, dependency graph, critical path (CV + Netlify size test first)
- **S02** Architecture ownership: holds the main thread ↔ worker ↔ IndexedDB contract and the fixed decisions
- **S03** Agent coordination & handoffs: who owns what, review gates, conflict resolution
- **S04** Requirements & acceptance criteria: definition of done for each feature
- **S05** Risk management: top risks are opencv.js > 10 MB on Netlify, Mat leaks, blocked DB upgrades
- **S06** Git workflow & code review: branches, commits, pushes to `main`
- **S07** Technical writing: decision log, status reports

### 2. `meta-agent`: Team architect
**Job:** Builds and tunes the agents themselves.
- **S03** Agent coordination & handoffs: defines the message and handoff formats between agents
- **S08** Agent design & prompt engineering: role definitions, system prompts, tool permissions, personas (Sable, Wren)
- **S09** Agent evaluation: checks outputs against acceptance criteria, finds gaps, overlaps and drift
- **S04** Requirements & acceptance criteria: turns them into per-agent checklists
- **S07** Technical writing: agent cards and the team operating manual

### 3. `opencv-js-expert`: Computer vision (required)
**Job:** Turns a photo into a flat, crisp scan.
- **S10** OpenCV.js API: `imread`/`matFromImageData`, `cvtColor`, `GaussianBlur`, `Canny`, `findContours`, `approxPolyDP`, `getPerspectiveTransform`, `warpPerspective`, `adaptiveThreshold`, `imshow`
- **S11** Classical CV algorithms: edge detection, contours, Douglas-Peucker, homography, adaptive vs Otsu thresholding, morphology
- **S12** Image geometry: corner ordering, output size from the quad, coordinate scaling between the small detect copy and full-res warp
- **S13** CV parameter tuning & test images: receipts, glare, low contrast, curled pages, busy backgrounds
- **S14** `cv.Mat` memory discipline: `delete()` everything, including `contours.get(i)`
- **S15** Image I/O in the browser: `createImageBitmap`, EXIF orientation, `OffscreenCanvas`, `ImageData`, `convertToBlob`
- **S16** JavaScript (modern ES)

### 4. `wasm-expert`: WebAssembly & worker runtime (required)
**Job:** Makes OpenCV.js load reliably, run fast, and never freeze or leak.
- **S17** WebAssembly fundamentals: modules, linear memory, grow-only heap, streaming compile, SIMD/threads trade-offs
- **S18** Emscripten & OpenCV.js builds: `MODULARIZE`/Promise readiness, `SINGLE_FILE`, custom slim build (`build_js.py`, `opencv_js.config.py`)
- **S14** `cv.Mat` memory discipline: leak detection, the `using`/`Symbol.dispose` option, heap monitoring
- **S19** Web Workers: classic worker + `importScripts`, message protocol with ids, transferables, timeouts, terminate/respawn
- **S20** Web performance profiling: DevTools Performance/Memory, Task Manager, main-thread long tasks
- **S15** Image I/O in the browser: `OffscreenCanvas`/`ImageBitmap` inside the worker
- **S21** HTTP delivery of Wasm: MIME `application/wasm`, compression, caching (with the Netlify engineer)
- **S16** JavaScript (modern ES)

### 5. `indexeddb-expert`: Storage (required)
**Job:** Makes the scan library fast, safe and still there after a refresh.
- **S22** IndexedDB API: object stores, indexes, cursors, `getAll`, key paths and generators
- **S23** Schema versioning & migrations: `onupgradeneeded` fall-through, `VersionError`
- **S24** Transactions: atomic multi-store saves, lifetime rules (`TransactionInactiveError`), durability, error/abort handling
- **S25** Blob storage strategy: metadata+thumb vs full images split, PNG/WebP encoding, object URLs
- **S26** Storage quota & persistence: `navigator.storage.estimate()`/`persist()`, `QuotaExceededError`, eviction
- **S27** Multi-tab safety: `onversionchange` → `close()`, `onblocked` UX, `deleteDatabase`
- **S28** Chrome DevTools Application panel: IndexedDB inspection, Storage → Clear site data
- **S16** JavaScript (modern ES)

### 6. `ui-designer-apple-liquid-glass`: **Sable**
**Job:** Gives the app a polished Apple Liquid Glass look that works in a browser.
- **S29** Apple Liquid Glass visual language: translucent layered materials, depth, specular highlights, rounded geometry
- **S30** Design systems & tokens: color, type scale (SF-style system font stack), spacing, radii, elevation, light/dark
- **S31** CSS implementation of materials: `backdrop-filter`, gradients, shadows, with fallbacks when blur isn't supported
- **S32** Iconography & imagery: SF Symbols-style icon set, thumbnails, empty-state art
- **S33** Motion design: spring-like transitions, `prefers-reduced-motion`
- **S34** Accessibility (visual): contrast over translucent glass, focus rings, dark mode, text size
- **S35** Responsive layout: phone-first capture screen, tablet/desktop library grid
- **S36** Design handoff: specs, tokens as CSS custom properties, component states

### 7. `ux-designer-apple-hig`: **Wren**
**Job:** Makes the app feel obvious and trustworthy, following Apple's Human Interface Guidelines.
- **S37** Apple Human Interface Guidelines: navigation, sheets, toolbars, controls, feedback, platform conventions
- **S38** User flows & information architecture: capture/upload → auto-detect → adjust corners → choose mode → save → library → view/export/delete
- **S39** Interaction design for capture: live edge overlay, shutter, draggable corner handles, undo
- **S40** States & error UX: loading engine, no page found, blocked upgrade, storage full, offline, out-of-date tab
- **S34** Accessibility: VoiceOver/screen reader labels, keyboard and touch targets, focus order
- **S35** Responsive layout: thumb zones on phones, pointer on desktop
- **S41** Usability testing: task scripts and heuristic review with real receipts
- **S36** Design handoff: annotated flows and component behavior specs
- **S07** Technical writing: UX copy and microcopy

### 8. `frontend-engineer`: App builder
**Job:** Turns the designs into a working static web app connected to the worker and the database.
- **S16** JavaScript (modern ES), HTML, CSS: no framework required, optional Vite
- **S42** Camera & media capture: `getUserMedia` (`facingMode: 'environment'`), `<input capture>`, frame grabbing, permission handling
- **S43** Interactive canvas/SVG editor: corner handles, magnifier loupe, pointer events
- **S19** Web Workers: uses the `wasm-expert`'s client API, with progress and cancel
- **S25** Blob storage strategy: object URL lifecycle in the library grid
- **S31** CSS implementation of materials: builds Sable's tokens and glass components
- **S34** Accessibility: semantic HTML, ARIA, keyboard
- **S35** Responsive layout
- **S44** Static-site project setup: folder layout, relative paths, `vendor/` pinning
- **S06** Git workflow & code review

### 9. `qa-test-engineer`: Quality
**Job:** Proves every feature works, keeps working, and fails gracefully.
- **S45** Browser test automation: Playwright on real Chromium, file-upload and fake-camera tests, `--trace off`
- **S13** CV parameter tuning & test images: a labelled image set with expected corners, pixel-diff checks of output
- **S14** `cv.Mat` memory discipline: the "scan 20× and the heap must plateau" leak test
- **S46** Persistence & storage testing: reload survives, multi-tab upgrade, quota simulation (DevTools "Simulate custom storage quota")
- **S20** Web performance profiling: time-to-ready, scan latency budgets on phone-class CPUs
- **S34** Accessibility testing: automated checks plus keyboard/screen-reader passes
- **S47** Cross-browser & device testing: Chrome, Edge, Safari/iOS, Firefox, Android
- **S28** Chrome DevTools Application panel: reproduces and documents user fixes
- **S04** Requirements & acceptance criteria

### 10. `netlify-deploy-engineer`: Deployment
**Job:** Gets the static site live on Netlify, fast and correctly configured.
- **S48** Netlify static hosting: publish directory, deploy previews, atomic deploys, deploy logs, Netlify CLI
- **S21** HTTP delivery of Wasm: `_headers`/`netlify.toml`, `Cache-Control: immutable` on versioned vendor paths, MIME types, compression checks
- **S18** Emscripten & OpenCV.js builds: works with `wasm-expert` if the stock file fails the >10 MB upload
- **S49** Web security headers: CSP (`'wasm-unsafe-eval'`, `'unsafe-eval'`), `Permissions-Policy: camera=(self)`, `nosniff`, optional COOP/COEP
- **S44** Static-site project setup
- **S06** Git workflow & code review: `main` → production deploys
- **S20** Web performance profiling: transfer size and first-load timing on throttled 4G

### 11. `security-privacy-reviewer`: Security & privacy
**Job:** Guarantees the app is private by design: no images, data or keys ever leave the device.
- **S49** Web security headers: owns the CSP and reviews every relaxation
- **S50** Privacy by design: verifies there are no network calls carrying image data (`connect-src 'self'`), there is no telemetry, and storage is local only
- **S42** Camera & media capture: permission prompts, stopping tracks, indicator behavior
- **S51** Supply-chain integrity: pinned opencv.js version and checksum, no runtime third-party CDNs
- **S26** Storage quota & persistence: data lifetime, Incognito behavior, the user-facing "delete all data" path
- **S09** Agent evaluation: security review gate before each release

### 12. `technical-writer`: Documentation
**Job:** Explains the app to users, graders and future maintainers.
- **S07** Technical writing: README, user guide, release notes
- **S11** Classical CV algorithms: explains the method clearly for the course report
- **S28** Chrome DevTools Application panel: the step-by-step "app is stuck" guide with screenshots
- **S40** States & error UX: in-app help and error message wording, with Wren
- **S37** Apple Human Interface Guidelines: keeps the docs' tone and terminology consistent with the UI

## 3. Shared-skills matrix

Which agents share each skill. **Bold** marks the skill **owner** (the final authority when agents disagree).

| ID | Skill | Agents that share it |
|---|---|---|
| S01 | Project planning & task decomposition | **orchestrator** |
| S02 | Architecture ownership (thread/worker/DB contract) | **orchestrator** |
| S03 | Agent coordination & handoffs | **orchestrator**, meta-agent |
| S04 | Requirements & acceptance criteria | **orchestrator**, meta-agent, qa-test-engineer |
| S05 | Risk management | **orchestrator** |
| S06 | Git workflow & code review | **orchestrator**, frontend-engineer, netlify-deploy-engineer |
| S07 | Technical writing | **technical-writer**, orchestrator, meta-agent, Wren |
| S08 | Agent design & prompt engineering | **meta-agent** |
| S09 | Agent evaluation / review gates | **meta-agent**, security-privacy-reviewer |
| S10 | OpenCV.js API | **opencv-js-expert** |
| S11 | Classical CV algorithms | **opencv-js-expert**, technical-writer |
| S12 | Image geometry (corners, homography sizing) | **opencv-js-expert** |
| S13 | CV parameter tuning & test images | **opencv-js-expert**, qa-test-engineer |
| S14 | `cv.Mat` memory discipline | **wasm-expert**, opencv-js-expert, qa-test-engineer |
| S15 | Browser image I/O (ImageBitmap, OffscreenCanvas, ImageData) | **opencv-js-expert**, wasm-expert |
| S16 | Modern JavaScript / HTML / CSS | **frontend-engineer**, opencv-js-expert, wasm-expert, indexeddb-expert |
| S17 | WebAssembly fundamentals | **wasm-expert** |
| S18 | Emscripten & OpenCV.js builds | **wasm-expert**, netlify-deploy-engineer |
| S19 | Web Workers & message protocol | **wasm-expert**, frontend-engineer |
| S20 | Web performance profiling | **wasm-expert**, qa-test-engineer, netlify-deploy-engineer |
| S21 | HTTP delivery of Wasm (MIME, caching, compression) | **netlify-deploy-engineer**, wasm-expert |
| S22 | IndexedDB API | **indexeddb-expert** |
| S23 | Schema versioning & migrations | **indexeddb-expert** |
| S24 | IndexedDB transactions | **indexeddb-expert** |
| S25 | Blob storage strategy & object URLs | **indexeddb-expert**, frontend-engineer |
| S26 | Storage quota, eviction & persistence | **indexeddb-expert**, security-privacy-reviewer |
| S27 | Multi-tab / blocked-upgrade safety | **indexeddb-expert** |
| S28 | Chrome DevTools Application panel (IndexedDB, Storage, Clear site data) | **indexeddb-expert**, qa-test-engineer, technical-writer |
| S29 | Apple Liquid Glass visual language | **Sable** |
| S30 | Design systems & tokens | **Sable** |
| S31 | CSS implementation of glass materials | **Sable**, frontend-engineer |
| S32 | Iconography & imagery | **Sable** |
| S33 | Motion design | **Sable** |
| S34 | Accessibility | **Wren**, Sable, frontend-engineer, qa-test-engineer |
| S35 | Responsive layout | **Wren**, Sable, frontend-engineer |
| S36 | Design handoff | **Sable**, Wren |
| S37 | Apple Human Interface Guidelines | **Wren**, technical-writer |
| S38 | User flows & information architecture | **Wren** |
| S39 | Capture interaction design | **Wren** |
| S40 | States & error UX | **Wren**, technical-writer |
| S41 | Usability testing | **Wren** |
| S42 | Camera & media capture | **frontend-engineer**, security-privacy-reviewer |
| S43 | Interactive canvas/SVG editor | **frontend-engineer** |
| S44 | Static-site project setup | **frontend-engineer**, netlify-deploy-engineer |
| S45 | Browser test automation (Playwright) | **qa-test-engineer** |
| S46 | Persistence & storage testing | **qa-test-engineer** |
| S47 | Cross-browser & device testing | **qa-test-engineer** |
| S48 | Netlify static hosting | **netlify-deploy-engineer** |
| S49 | Web security headers (CSP, Permissions-Policy) | **security-privacy-reviewer**, netlify-deploy-engineer |
| S50 | Privacy by design | **security-privacy-reviewer** |
| S51 | Supply-chain integrity (pinned vendor files) | **security-privacy-reviewer** |

## 4. Key handoffs

| From → To | What is handed over |
|---|---|
| meta-agent → all | Agent definitions, handoff formats, review checklists |
| orchestrator → all | Task assignments, acceptance criteria, architecture contract |
| Wren → Sable | Flows, wireframes and states, so Sable can apply the visual design |
| Sable + Wren → frontend-engineer | Tokens, component specs and interaction specs |
| opencv-js-expert → wasm-expert | Pure pipeline functions (`detectPage`, `warpAndClean`) with Mat-ownership rules |
| wasm-expert → frontend-engineer | `ScannerClient` API (`detect`, `scan`, `restart`, readiness events) |
| indexeddb-expert → frontend-engineer | `db.js` API (`openDB`, `saveScan`, `listScans`, `deleteScan`, settings, history) and DB events (`db-blocked`, `db-outdated`) |
| wasm-expert ↔ netlify-deploy-engineer | opencv.js build choice and size, versioned vendor path, headers |
| security-privacy-reviewer → netlify-deploy-engineer | Final CSP and headers |
| qa-test-engineer → orchestrator | Test reports. Release go/no-go. |
| all → technical-writer | Behavior, errors and fixes to document |

## 5. Suggested build order (critical path)

1. **Day 1 spike:**
   - netlify-deploy-engineer + wasm-expert: deploy a page that only loads pinned opencv.js from Netlify. Confirm the upload succeeds, the file is compressed, and `cv` becomes ready.
   - Wren + Sable: start the flows and the token system in parallel.
2. **Core:**
   - opencv-js-expert: the pipeline, tuned on the test image set.
   - wasm-expert: the worker and the client.
   - indexeddb-expert: `db.js` v1.
3. **App:** frontend-engineer integrates the capture, the corner editor, the library and settings.
4. **Hardening:**
   - qa-test-engineer: end-to-end tests, the leak test, and persistence and multi-tab tests.
   - security-privacy-reviewer: the CSP and the privacy audit.
5. **Release:**
   - netlify-deploy-engineer: production deploy and the deploy checklist.
   - technical-writer: user guide and troubleshooting page.
   - orchestrator: sign-off.

# Agent knowledge

Each agent in `.claude/agents/` has its own folder here, and its **Before you answer** section tells it to read the
whole folder before working and to prefer it over memory.

- `docs/`: reference notes taken from the official documentation. Every note starts with a **Source** line linking the
  page (and section) it quotes, and marks our own measurements as measured, with date and version.
- `examples/`: two to four small worked examples that show what good looks like. Code examples were run in this
  repository (headless Chromium for anything browser-side); the README in each `examples/` folder gives the command and
  the verified result.

| Folder | Notes | Example entries | Main sources |
|---|---|---|---|
| [`frontend-engineer/`](frontend-engineer/) | 4 | 4 | MDN, docs.netlify.com |
| [`indexeddb-expert/`](indexeddb-expert/) | 5 | 5 | MDN, developer.chrome.com (DevTools IndexedDB) |
| [`meta-agent/`](meta-agent/) | 3 | 3 | code.claude.com (subagent and skill frontmatter) |
| [`netlify-deploy-engineer/`](netlify-deploy-engineer/) | 3 | 4 | docs.netlify.com, developer.chrome.com, answers.netlify.com |
| [`opencv-js-expert/`](opencv-js-expert/) | 6 | 6 | docs.opencv.org, emscripten.org, github.com/opencv |
| [`orchestrator/`](orchestrator/) | 3 | 5 | code.claude.com (subagents, skills) |
| [`qa-test-engineer/`](qa-test-engineer/) | 3 | 7 | playwright.dev, MDN, deque.com (axe), webrtc.github.io |
| [`security-privacy-reviewer/`](security-privacy-reviewer/) | 3 | 4 | MDN, Apple, npmjs.com |
| [`technical-writer/`](technical-writer/) | 3 | 4 | Google developer style guide, Apple HIG, Chrome DevTools, Netlify, MDN |
| [`ui-designer-apple-liquid-glass/`](ui-designer-apple-liquid-glass/) | 4 | 4 | Apple HIG, MDN |
| [`ux-designer-apple-hig/`](ux-designer-apple-hig/) | 4 | 4 | Apple HIG, MDN |
| [`wasm-expert/`](wasm-expert/) | 3 | 6 | webassembly.org, MDN |

## Running the examples

From the repo root:

```bash
bash knowledge/_tools/run-all.sh
```

Last full run: **28 passed, 0 failed** (2026-12-04, about 1 minute).

What it needs and does:

- Node, Python 3 with PyYAML, ffmpeg, and the preinstalled Chromium and Playwright. It never runs `playwright install`.
- `knowledge/_tools/get-opencv.sh` downloads opencv.js 4.12.0 once into `knowledge/_tools/.cache/` (git-ignored) and checks
  its SHA-256 (`bd0c3e64…17103`). Examples mount it at `/vendor/`. The app's real copy is pinned by the wasm-expert under
  `vendor/opencv-<ver>/`.
- The QA example installs its pinned devDependencies with `npm ci` from its `package-lock.json`.
- Generated files (fake-camera `.y4m` videos, `node_modules/`, Playwright output) are git-ignored and rebuilt on demand.

## Shared tools (`_tools/`)

| File | Purpose |
|---|---|
| `static-server.js` | Dependency-free static server with per-path headers, MIME overrides and `/vendor/` mounts |
| `run-page.js` | Serve a folder, open a page in headless Chromium, wait for `window.result`, return it with console logs |
| `chromium.js` | Loads the preinstalled Playwright Chromium |
| `get-opencv.sh` | One-time, checksum-verified opencv.js download into the cache |
| `run-all.sh` | Runs every example and prints one PASS/FAIL line each |

## Keeping it right

- Each agent owns its own folder. The meta-agent owns the structure, `_tools/` and this README.
- Before committing changes here, run the docs lint and the team validator:

  ```bash
  node knowledge/technical-writer/examples/03-docs-lint/docs-lint.js knowledge
  ```

  ```bash
  python3 knowledge/meta-agent/examples/03-validate-team/validate_team.py --team
  ```

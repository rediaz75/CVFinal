# CLAUDE.md: Smart Document Scanner

This is a browser-only **Smart Document Scanner** (computer vision final project):

1. The user uploads or takes a photo of a receipt or page.
2. OpenCV.js finds the page edges.
3. A perspective warp flattens the page.
4. An adaptive threshold cleans it into a crisp black-and-white scan.
5. Every scan is saved to a library in IndexedDB that survives a refresh.

## Fixed decisions (do not change without the user)

- **Everything runs in the browser.** The app is deployed on **Netlify as a static site**. There are **no servers and no API keys**, and there are no runtime requests to third parties.
- **OpenCV.js** (OpenCV compiled to **WebAssembly**) does the computer vision. It runs in a **classic Web Worker**, so the page never freezes.
- **IndexedDB** keeps the scan library. All access goes through `db.js`.

Research for all of this is in `docs/`. Start with `docs/README.md`. The team design is in `docs/expert-roster.md`.

## The team

Twelve project subagents live in `.claude/agents/`. Each one preloads its skills from `.claude/skills/` through the `skills:` frontmatter field, runs on the model set in its `model:` field, and has a first name and a personality written into its file. Names, models and the reasons are in `docs/agent-brains.md`.

| Agent | Name | Model | Job |
|---|---|---|---|
| `orchestrator` | **Maren** | `opus` | Runs the team: plans, delegates, routes handoffs, signs off milestones |
| `meta-agent` | **Theo** | `sonnet` | Designs and maintains the agents and skills themselves |
| `opencv-js-expert` | **Iris** | `opus` | Page detection, perspective warp, B/W cleanup (`cv/pipeline.js`) |
| `wasm-expert` | **Otto** | `opus` | opencv.js loading/build, Web Worker + protocol, Mat memory (`scanner.worker.js`, `scanner-client.js`) |
| `indexeddb-expert` | **Nell** | `sonnet` | Scan library storage (`db.js`) |
| `ui-designer-apple-liquid-glass` | **Sable** | `sonnet` | Liquid Glass visual design system (`styles/tokens.css`, `design/`) |
| `ux-designer-apple-hig` | **Wren** | `sonnet` | HIG flows, interactions, states, UX copy, usability (`design/`) |
| `frontend-engineer` | **Milo** | `sonnet` | The static app: capture, corner editor, library, settings |
| `qa-test-engineer` | **Petra** | `sonnet` | Playwright E2E, CV accuracy, leak, persistence, a11y, browser matrix |
| `netlify-deploy-engineer` | **Dash** | `haiku` | `netlify.toml`, `_headers`, deploys, checklist |
| `security-privacy-reviewer` | **Vera** | `sonnet` | CSP, privacy audit, vendor checksums |
| `technical-writer` | **Ellis** | `sonnet` | README, user guide, troubleshooting, course write-up |

### How the team works

1. **The orchestrator runs the team.** For multi-step work, start Claude Code with the orchestrator as the main agent:

   ```bash
   claude --agent orchestrator
   ```

   Its `tools` line allows it to spawn the eleven experts by name: `Agent(meta-agent, opencv-js-expert, ...)`. In a normal session, ask Claude to "use the orchestrator subagent". It can still delegate as a nested subagent, within Claude Code's depth limit.
2. **The orchestrator runs experts in parallel.** Independent tasks are delegated at the same time: several Agent calls in one message. Example: in M1 the OpenCV.js, WebAssembly and IndexedDB experts build the pipeline, worker and `db.js` together. Tasks that depend on another task's output wait for it. Interfaces (worker message protocol, `db.js` API, design tokens) are frozen first so parallel work fits together.
3. **Agents hand work to each other only through the orchestrator.** Every expert has `disallowedTools: Agent`, so it cannot spawn or call another agent. When an expert needs something from a teammate, it finishes what it can and adds a `Handoff` entry to its final report. The orchestrator forwards it in the next delegation (with the needed excerpt pasted in), answers it, or asks the user. This hub-and-spoke rule keeps one owner for every decision and one place where the plan lives.
4. **Subagents start fresh.** They don't see the conversation. They get their system prompt, their preloaded skills, this `CLAUDE.md`, and the orchestrator's delegation prompt. Delegation prompts must therefore be complete: task, context and file paths, inputs from other agents, do/don't, done-when, report format (skill `agent-handoffs`).
5. **Every expert ends with the same report:** `Result`, `Files changed`, `Verification`, `Handoff`, `Open risks / questions`. The orchestrator reviews it against the acceptance criteria (skill `acceptance-criteria`) before accepting it.

### Milestones (default plan)

| Milestone | Work | Agents (in parallel unless noted) |
|---|---|---|
| M0 spike | Prove opencv.js loads in a worker on Netlify; the file is ~11–13 MB and Netlify warns about files over 10 MB | netlify-deploy-engineer, wasm-expert, Wren, Sable, qa-test-engineer |
| M1 core | Pipeline, worker + client, `db.js` v1 | opencv-js-expert, wasm-expert, indexeddb-expert |
| M2 app | Integration | frontend-engineer (then design review by Sable and Wren) |
| M3 hardening | Tests, CSP, privacy, accessibility | qa-test-engineer, security-privacy-reviewer |
| M4 release | Deploy and documentation, then sign-off | netlify-deploy-engineer, technical-writer, then orchestrator |

## Ownership (who edits what)

| Path | Owner |
|---|---|
| `cv/pipeline.js`, `tests/fixtures/images/` | opencv-js-expert (fixtures with qa-test-engineer) |
| `scanner.worker.js`, `scanner-client.js`, `vendor/opencv-<ver>/` | wasm-expert |
| `db.js` | indexeddb-expert |
| `styles/tokens.*`, visual specs in `design/` | Sable (ui-designer-apple-liquid-glass) |
| `design/flows.md`, `design/states.md`, UX copy | Wren (ux-designer-apple-hig) |
| `index.html`, `app.js`, `ui/`, component CSS | frontend-engineer |
| `tests/` | qa-test-engineer |
| `netlify.toml`, `_headers` | netlify-deploy-engineer (CSP values from security-privacy-reviewer) |
| `vendor/*/SOURCE.md`, `docs/privacy.md` | security-privacy-reviewer |
| `README.md`, `docs/user-guide.md`, `docs/troubleshooting.md`, `docs/course-report.md` | technical-writer |
| `.claude/`, `docs/expert-roster.md`, `docs/agent-brains.md` | meta-agent |
| `docs/decisions.md`, risk table | orchestrator |
| `knowledge/<agent-name>/` | that agent (structure, `knowledge/_tools/` and `knowledge/README.md`: meta-agent) |

## Knowledge folders

Every agent has `knowledge/<agent-name>/` with `docs/` (notes quoted from the official documentation, each with its
source link) and `examples/` (small worked examples, run and verified). Each agent file has a **Before you answer**
section: read every file in your knowledge folder first and prefer it over memory. Run all examples with
`bash knowledge/_tools/run-all.sh`. See `knowledge/README.md`.

## Skills

51 project skills, one per roster skill ID (S01–S51 in `docs/expert-roster.md`). Each `SKILL.md` records its `roster-id`, `owner` and `shared-by` agents under `metadata`. A shared skill is preloaded by every agent that lists it, which is how agents share knowledge without calling each other.

| ID | Skill (`.claude/skills/<name>/`) | Owner | Preloaded by |
|---|---|---|---|
| S01 | `project-planning` | orchestrator | orchestrator |
| S02 | `architecture-contract` | orchestrator | orchestrator |
| S03 | `agent-handoffs` | orchestrator | orchestrator, meta-agent |
| S04 | `acceptance-criteria` | orchestrator | orchestrator, meta-agent, qa-test-engineer |
| S05 | `risk-management` | orchestrator | orchestrator |
| S06 | `git-workflow` | orchestrator | orchestrator, frontend-engineer, netlify-deploy-engineer |
| S07 | `technical-writing` | technical-writer | technical-writer, orchestrator, meta-agent, ux-designer-apple-hig |
| S08 | `agent-design` | meta-agent | meta-agent |
| S09 | `review-gates` | meta-agent | meta-agent, security-privacy-reviewer |
| S10 | `opencv-js-api` | opencv-js-expert | opencv-js-expert |
| S11 | `classical-cv-algorithms` | opencv-js-expert | opencv-js-expert, technical-writer |
| S12 | `document-geometry` | opencv-js-expert | opencv-js-expert |
| S13 | `cv-tuning-test-images` | opencv-js-expert | opencv-js-expert, qa-test-engineer |
| S14 | `mat-memory-discipline` | wasm-expert | wasm-expert, opencv-js-expert, qa-test-engineer |
| S15 | `browser-image-io` | opencv-js-expert | opencv-js-expert, wasm-expert |
| S16 | `modern-web-platform` | frontend-engineer | frontend-engineer, opencv-js-expert, wasm-expert, indexeddb-expert |
| S17 | `webassembly-fundamentals` | wasm-expert | wasm-expert |
| S18 | `opencv-js-builds` | wasm-expert | wasm-expert, netlify-deploy-engineer |
| S19 | `web-worker-protocol` | wasm-expert | wasm-expert, frontend-engineer |
| S20 | `web-performance-profiling` | wasm-expert | wasm-expert, qa-test-engineer, netlify-deploy-engineer |
| S21 | `wasm-http-delivery` | netlify-deploy-engineer | netlify-deploy-engineer, wasm-expert |
| S22 | `indexeddb-api` | indexeddb-expert | indexeddb-expert |
| S23 | `indexeddb-migrations` | indexeddb-expert | indexeddb-expert |
| S24 | `indexeddb-transactions` | indexeddb-expert | indexeddb-expert |
| S25 | `blob-storage-strategy` | indexeddb-expert | indexeddb-expert, frontend-engineer |
| S26 | `storage-quota-persistence` | indexeddb-expert | indexeddb-expert, security-privacy-reviewer |
| S27 | `multi-tab-db-safety` | indexeddb-expert | indexeddb-expert |
| S28 | `devtools-application-panel` | indexeddb-expert | indexeddb-expert, qa-test-engineer, technical-writer |
| S29 | `liquid-glass-visual-language` | ui-designer-apple-liquid-glass | ui-designer-apple-liquid-glass |
| S30 | `design-tokens` | ui-designer-apple-liquid-glass | ui-designer-apple-liquid-glass |
| S31 | `css-glass-materials` | ui-designer-apple-liquid-glass | ui-designer-apple-liquid-glass, frontend-engineer |
| S32 | `iconography` | ui-designer-apple-liquid-glass | ui-designer-apple-liquid-glass |
| S33 | `motion-design` | ui-designer-apple-liquid-glass | ui-designer-apple-liquid-glass |
| S34 | `accessibility` | ux-designer-apple-hig | ux-designer-apple-hig, ui-designer-apple-liquid-glass, frontend-engineer, qa-test-engineer |
| S35 | `responsive-layout` | ux-designer-apple-hig | ux-designer-apple-hig, ui-designer-apple-liquid-glass, frontend-engineer |
| S36 | `design-handoff` | ui-designer-apple-liquid-glass | ui-designer-apple-liquid-glass, ux-designer-apple-hig |
| S37 | `apple-hig` | ux-designer-apple-hig | ux-designer-apple-hig, technical-writer |
| S38 | `user-flows` | ux-designer-apple-hig | ux-designer-apple-hig |
| S39 | `capture-interaction-design` | ux-designer-apple-hig | ux-designer-apple-hig |
| S40 | `states-and-error-ux` | ux-designer-apple-hig | ux-designer-apple-hig, technical-writer |
| S41 | `usability-testing` | ux-designer-apple-hig | ux-designer-apple-hig |
| S42 | `camera-capture` | frontend-engineer | frontend-engineer, security-privacy-reviewer |
| S43 | `corner-editor` | frontend-engineer | frontend-engineer |
| S44 | `static-site-setup` | frontend-engineer | frontend-engineer, netlify-deploy-engineer |
| S45 | `playwright-e2e` | qa-test-engineer | qa-test-engineer |
| S46 | `persistence-testing` | qa-test-engineer | qa-test-engineer |
| S47 | `cross-browser-testing` | qa-test-engineer | qa-test-engineer |
| S48 | `netlify-static-hosting` | netlify-deploy-engineer | netlify-deploy-engineer |
| S49 | `security-headers-csp` | security-privacy-reviewer | security-privacy-reviewer, netlify-deploy-engineer |
| S50 | `privacy-by-design` | security-privacy-reviewer | security-privacy-reviewer |
| S51 | `supply-chain-integrity` | security-privacy-reviewer | security-privacy-reviewer |

## Engineering rules for everyone

- No `cv.*` calls on the main thread. Every `cv.Mat`, `MatVector` and `contours.get(i)` is deleted.
- No IndexedDB calls outside `db.js`. No non-IDB `await` inside a transaction. Every connection handles `onversionchange`.
- opencv.js is pinned at `vendor/opencv-<ver>/opencv.js` with a SHA-256 in `SOURCE.md`. It is never edited in place.
- No new network destinations, analytics or third-party scripts.
- Playwright tests run on the preinstalled Chromium with `--trace off`. Don't run `playwright install`.
- Commit only when asked. `main` deploys to Netlify production.

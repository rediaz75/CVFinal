---
name: project-planning
description: "Plan the Smart Document Scanner as milestones and a dependency graph of tasks with owners. Use when starting the project, re-planning after a blocker, or deciding what runs in parallel."
metadata:
  roster-id: S01
  owner: orchestrator
  shared-by: [orchestrator]
---
# Project planning & task decomposition

## Milestones (critical path first)
1. **M0 Spike (day 1):** a Netlify deploy of `index.html` + pinned `vendor/opencv-<ver>/opencv.js` that loads in a worker and reports `ready`. This tests the biggest risk: opencv.js is ~11–13 MB, and Netlify warns about files over 10 MB. In parallel: Wren's flows and Sable's tokens.
2. **M1 Core:**
   - CV pipeline (`detectPage`, `warpAndClean`)
   - worker + `ScannerClient`
   - `db.js` v1

   These three run in parallel with frozen interfaces (see `architecture-contract`).
3. **M2 App:** capture/upload, corner editor, library grid, viewer, settings, troubleshooting screen.
4. **M3 Hardening:**
   - Playwright E2E
   - leak test
   - persistence and multi-tab tests
   - CSP and privacy audit
   - accessibility pass
5. **M4 Release:**
   - production deploy + checklist
   - user guide and troubleshooting doc
   - course write-up

## How to decompose
- One task = one owner agent, one deliverable, explicit acceptance criteria (`acceptance-criteria`), explicit inputs it depends on.
- Mark each task **parallel-safe** (no shared files, interface frozen) or **sequential** (needs another task's output).
- Prefer interface-first: freeze the API surface (message protocol, `db.js` exports, design tokens) before implementation, so experts can work in parallel against it.
- Keep tasks small enough to finish and verify in one agent run. Split by file or module, not by "phase".

## Task record template
```
T-<n> <title>
owner: <agent> | depends on: T-x, T-y | parallel-safe: yes/no
inputs: <files/docs>  output: <files>  done when: <criteria>
```

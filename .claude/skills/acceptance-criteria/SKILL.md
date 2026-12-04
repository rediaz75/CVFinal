---
name: acceptance-criteria
description: "Write testable definitions of done for scanner features (detection, warp, cleanup, library persistence, deploy). Use when creating tasks, reviewing deliverables, or writing tests."
metadata:
  roster-id: S04
  owner: orchestrator
  shared-by: [orchestrator, meta-agent, qa-test-engineer]
---
# Requirements & acceptance criteria

Write each criterion so that a test or a person can check it with yes/no. Use Given/When/Then for behavior and numbers for quality.

## Baseline criteria for this app
- **Engine:** `ready` within 5 s on a desktop and 15 s on a mid-range phone over throttled 4G. A timeout shows Retry, never an endless spinner.
- **Detection:** on the labelled test set (`cv-tuning-test-images`), at least 90% of pages get 4 corners each within 2% of the image diagonal of ground truth. If none is found, the UI falls back to image corners plus manual adjust.
- **Warp:** the output aspect ratio is within 3% of the true page. Straight text lines stay straight.
- **Cleanup:** B/W output is a 1-channel binary image. Text is legible at 100% zoom. The background is ≥95% white on test pages.
- **Responsiveness:** no main-thread task over 100 ms during a scan (Performance panel).
- **Memory:** 20 consecutive scans of a 12 MP photo leave the Wasm heap size flat after scan 3.
- **Persistence:** a saved scan is listed after reload, after closing and reopening the browser, and after a DB version upgrade.
- **Multi-tab:** opening a new version with an old tab open shows a "close other tabs" or "reload" message, never a silent hang.
- **Privacy:** no network requests other than same-origin static files during the whole flow (DevTools Network).
- **Deploy:** the checklist in `docs/04-netlify-deployment.md` §4.8 is all green.

## Template
```
Feature: <name>
Given <state> When <action> Then <observable result>
Metric: <measure> <threshold> on <dataset/device>
Verified by: <test file / manual step>
```

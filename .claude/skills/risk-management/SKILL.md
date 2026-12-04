---
name: risk-management
description: "Track and mitigate the known technical risks of the browser-only scanner (opencv.js size on Netlify, Mat leaks, blocked DB upgrades, quota, CSP blocking Wasm). Use at planning time, at each milestone, and when something fails."
metadata:
  roster-id: S05
  owner: orchestrator
  shared-by: [orchestrator]
---
# Risk management

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| opencv.js (~10.9–13.3 MB) fails or flakes on Netlify upload (>10 MB warning) | Med | High | Day-1 spike deploy. Fallback: custom slim build (core+imgproc), or a non-SINGLE_FILE split | netlify-deploy-engineer + wasm-expert |
| `cv` readiness misdetected (Promise vs onRuntimeInitialized) → endless loading | Med | High | Robust `getCv()` + 30 s timeout + Retry | wasm-expert |
| Mat leaks → heap grows to the 1–2 GiB cap → abort | High | High | try/finally delete, leak test in CI | wasm-expert, qa-test-engineer |
| Main thread freezes | Med | High | All `cv.*` in the worker. Performance check | wasm-expert |
| Blocked IndexedDB upgrade across tabs | Med | Med | `onversionchange`→close, `onblocked` banner | indexeddb-expert |
| QuotaExceededError / eviction | Low-Med | High | persist(), storage meter, originals off by default, export | indexeddb-expert |
| CSP blocks Wasm (`wasm-unsafe-eval`, `unsafe-eval`) | Med | High | Test CSP before release | security-privacy-reviewer |
| Detection fails on low-contrast backgrounds | High | Med | Manual corner editor always available, UX hint | opencv-js-expert, Wren |
| Safari / iOS differences (OffscreenCanvas, camera) | Med | Med | Cross-browser matrix early | qa-test-engineer |
| Deploy Preview URLs have separate libraries | High | Low | Document it | technical-writer |

Review the table at every milestone. Add new rows when a failure has a cause that is not yet listed.

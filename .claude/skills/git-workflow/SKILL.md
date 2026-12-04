---
name: git-workflow
description: "Git conventions for this repo: small focused commits, clear messages, no secrets, pinned vendor files, pushes to main only when the orchestrator signs off. Use when committing, pushing or reviewing changes."
metadata:
  roster-id: S06
  owner: orchestrator
  shared-by: [orchestrator, frontend-engineer, netlify-deploy-engineer]
---
# Git workflow & code review

- Commit small, coherent changes. Message: imperative subject ≤ 72 chars, a body explaining *why*.
- Never commit secrets (there should be none: the app has no API keys) or large generated artifacts other than the pinned `vendor/opencv-<ver>/opencv.js`.
- Commit the vendor file **once** per version, in its own commit. Never modify it in place. Upgrading means a new folder.
- Before pushing: run the test suite (`playwright-e2e`), check `git diff --stat` for accidental large files, and confirm no `console.log` debug spam.
- `main` deploys to Netlify production. Push to `main` only after the orchestrator's sign-off for the milestone. Feature work goes on branches. Deploy Previews come from PRs.
- Code review checklist:
  - Mats deleted?
  - Transactions free of non-IDB awaits?
  - Worker messages have id + timeout?
  - No new network calls?
  - Accessible labels?
  - Tests updated?

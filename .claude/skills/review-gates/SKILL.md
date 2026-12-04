---
name: review-gates
description: "Run quality and security review gates on agent output before it is accepted: check against acceptance criteria, fixed decisions and the agent's own report. Use at the end of each task and before each release."
metadata:
  roster-id: S09
  owner: meta-agent
  shared-by: [meta-agent, security-privacy-reviewer]
---
# Agent evaluation & review gates

## Gate per task (orchestrator or meta-agent)
1. Does the report follow the standard format? Are all files listed?
2. Are the acceptance criteria met, with evidence (test output, screenshot, measured numbers)? "Should work" is not evidence.
3. Have any fixed decisions been violated? (servers, API keys, third-party runtime calls, cv on main thread, direct IDB calls outside db.js)
4. Has it stayed in scope? Has it touched files owned by another agent without a handoff?
5. Are open risks recorded in the risk table?

Outcome: **accept**, **revise** (with a specific list), or **escalate to the user**.

## Release security gate (security-privacy-reviewer)
- CSP present and tested. No new `connect-src` origins.
- No network requests with image data (HAR check).
- Vendor file checksum matches the pinned value.
- Camera stops (tracks ended) when leaving the capture screen.

## Team health (meta-agent)
- Watch for repeated revise loops on the same agent (prompt gap), duplicated work (overlapping ownership) and handoffs that bounce more than twice (unclear contract). Fix the agent or skill file, then note it in `docs/decisions.md`.

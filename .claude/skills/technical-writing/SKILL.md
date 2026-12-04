---
name: technical-writing
description: "Write clear project documentation for this app: README, user guide, decision log, status reports, UX microcopy and the course write-up. Use whenever producing text other people will read."
metadata:
  roster-id: S07
  owner: technical-writer
  shared-by: [technical-writer, orchestrator, meta-agent, ux-designer-apple-hig]
---
# Technical writing

- Lead with what the reader needs to do or know. Use short sentences, active voice, and present tense.
- Use one term per concept, everywhere: **scan** (a saved result), **library** (all scans), **page detection**, **corners**, **cleanup mode** (`B/W`, `Gray`, `Color`), **scanner engine** (OpenCV.js in the worker).
- Write steps as numbered lists, one action per step. Use the exact UI labels in **bold** (for example **Application → Storage → Clear site data**).
- Code and paths go in backticks. Commands go in fenced blocks.
- Error messages say what happened, why, and what to do. Example: "Couldn't save the scan: storage is full. Delete old scans or turn off **Keep original photo**."
- The course write-up explains the CV method: grayscale → Gaussian blur → Canny → contours → Douglas-Peucker quad → homography → adaptive threshold. Include one figure per stage and the parameters used.
- Decision log (`docs/decisions.md`) entries: date, decision, alternatives, reason, owner.
- Mark unverified claims as *(verify)*. Never present guesses as facts.

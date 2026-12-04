---
name: usability-testing
description: "Plan and run lightweight usability tests and heuristic reviews of the scanner with real receipts and pages: task scripts, success metrics, observation notes, severity ratings. Use before M2 sign-off and before release."
metadata:
  roster-id: S41
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig]
---
# Usability testing

## Tasks (5 participants is enough to find most issues)
1. "Scan this receipt with the camera and save it."
2. "The edges look wrong. Fix them so only the receipt is included."
3. "Find the receipt you scanned yesterday and download it."
4. "Change your scans to grayscale by default."
5. "Delete a scan you don't need."
6. (Edge) "Scan a white page lying on a white table."

## Measure
- Task success (yes/partial/no), time on task, errors, and the number of times help or hints were needed.
- Post-task 1–5 ease rating. Final SUS questionnaire (optional).

## Heuristic review (Nielsen + HIG)
Visibility of status · match to real world · user control/undo · consistency · error prevention · recognition over recall · efficiency · minimalist design · error recovery · help.

## Severity scale
- 0: not a problem
- 1: cosmetic
- 2: minor
- 3: major (fix before release)
- 4: blocker

Report: an issue table (screen, finding, evidence, severity, recommendation, owner) to the orchestrator.

## Ethics
Use synthetic or volunteer documents only. Don't collect personal data. Get consent for notes.

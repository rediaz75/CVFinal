---
name: apple-hig
description: "Apply Apple Human Interface Guidelines principles to this web app: clarity, deference, depth, consistency, direct manipulation, feedback, standard patterns (toolbars, sheets, segmented controls, alerts, confirmation of destructive actions). Use when designing interactions or reviewing UX."
metadata:
  roster-id: S37
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig, technical-writer]
---
# Apple Human Interface Guidelines (applied to a web app)

Reference: https://developer.apple.com/design/human-interface-guidelines/

## Principles → our decisions
- **Hierarchy & clarity:** one primary action per screen (Scan, Save, Done). Short, plain labels. SF-like type scale.
- **Deference to content:** the document is the hero. Chrome floats in glass and gets out of the way.
- **Consistency:** platform-familiar patterns. Bottom toolbar on phone, segmented control for mode, sheets for options, alerts only for destructive or blocking issues.
- **Direct manipulation:** drag the corners on the image itself, with a magnifier. Pinch and zoom the viewer.
- **Feedback:** every action responds within 100 ms (pressed state). Long work shows progress. Success is confirmed briefly (toast or haptic-style animation), not with a modal.
- **User control:** Undo for corner moves. Cancel anywhere. Destructive actions (Delete scan, Delete all data) use a red, explicitly labelled button and a confirmation.
- **Privacy:** explain before asking for camera permission ("Your photos stay on this device"). Graceful fallback to upload if denied.

## Pattern mapping
| Need | Pattern |
|---|---|
| Pick cleanup mode | Segmented control (B/W · Gray · Color) |
| More options (blockSize/C, keep original) | Sheet with grouped list |
| Delete scan | Toolbar trash → confirmation alert / action sheet |
| Errors that block | Inline banner with action; alert only if user must decide |
| Navigation | Library (root) → Viewer (push) ; Capture/Adjust as full-screen modal flow |

We follow the HIG's *intent* on the web. We don't fake native iOS chrome (status bars, home indicators).

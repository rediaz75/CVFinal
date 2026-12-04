# Alerts, sheets, segmented controls and undo (Apple HIG)

**Sources:**
- HIG "Alerts": https://developer.apple.com/design/human-interface-guidelines/alerts
- HIG "Sheets": https://developer.apple.com/design/human-interface-guidelines/sheets
- HIG "Segmented controls": https://developer.apple.com/design/human-interface-guidelines/segmented-controls
- HIG "Undo and redo": https://developer.apple.com/design/human-interface-guidelines/undo-and-redo
- HIG "Drag and drop": https://developer.apple.com/design/human-interface-guidelines/drag-and-drop

## Alerts (quoted)
- "Use alerts sparingly. Alerts give people important information, but they interrupt the current task to do so."
- "Avoid using an alert merely to provide information." "Avoid showing an alert when your app starts."
- "**Avoid displaying alerts for common, undoable actions, even when they're destructive.**" → Deleting one scan shows
  **no alert**. It deletes, and the status shows "Scan deleted" with an **Undo** button. Deleting **all** scans (uncommon
  and not undoable) gets an alert.
- "Write a title that clearly and succinctly describes the situation." "Avoid explaining alert buttons."
- "Avoid using OK as the default button title unless the alert is purely informational."
- "Use the destructive style to identify a button that performs a destructive action people didn't deliberately choose."
- "Provide alternative ways to cancel an alert" (for example the Esc key).

## Sheets
- "Display only one sheet at a time from the main interface."
- "If you provide a Done button, always pair it with a Cancel button". "Avoid showing all three buttons — Cancel, Done,
  and Back — together."
- "Support swiping to dismiss a sheet." If there are unsaved changes, confirm first.
- Scanner: the **Adjust corners** screen is a sheet with **Cancel** and **Done**. Scan details is a sheet with **Done** only
  (no edits pending).

## Segmented controls (the B/W, Gray, Color mode picker)
- "Use a segmented control to provide closely related choices that affect an object, state, or view."
- "Keep control types consistent within a single segmented control."
- "In general, keep segment size consistent." "Prefer using either text or images — not a mix of both".
- "Use nouns or noun phrases for segment labels." → **Black & White · Grayscale · Color**.

## Undo
- "Let people undo multiple times." "Show the results of an undo or redo."
- "Avoid redefining standard gestures for undo and redo." → In the corner editor, ⌘Z / Ctrl+Z undoes the last handle
  move. The Undo button is shown because touch users have no menu.

## Drag (corner handles)
- "Display a drag image as soon as people drag a selection about three points." We show the magnifier loupe after
  3 px of movement.

# Worked example: states and copy table (Wren)

Rules applied: clear, short, no blame, say what to do next, verbs on buttons, no "OK" (HIG Writing, Alerts, Feedback).

| State | Where | Copy | Actions | Pattern |
|---|---|---|---|---|
| Engine loading (first visit) | Capture button | "Getting the scanner ready…" | Upload Photo stays enabled (queued) | inline, determinate if size known |
| Engine failed | Banner | "The scanner couldn't start. Check your connection and try again." | **Try Again** | role=alert |
| Camera denied | Capture | "Camera access is off. You can still upload a photo, or turn on camera access in your browser's site settings." | **Upload Photo** | inline |
| No page found | Adjust | "No page edges found. Drag the corners to the page edges." | Done | inline near the image |
| Processing | Review | "Cleaning up your scan…" | Cancel | spinner > 1 s only |
| Saved | toast/status | "Scan saved" | View | role=status |
| Deleted one | status | "Scan deleted." | **Undo** (8 s) | no alert (common, undoable) |
| Delete all | alert | Title: "Delete all 12 scans?" Body: "This can't be undone." | **Cancel** (default), **Delete All** (destructive) | alert: uncommon, not undoable |
| Storage full | Review | "Not enough storage to save this scan. Delete old scans to make room." | **Open Library** | inline |
| Outdated tab | Banner | "A newer version of Scanner is open in another tab. Reload to continue." | **Reload** | role=alert |
| Upgrade blocked | Banner | "Close other Scanner tabs to finish updating." | — | role=status |
| Empty library | Library | "No scans yet. Scan a receipt or page to get started." | **Scan** | empty state with next step |
| Private window | Settings | "Scans in a private window are deleted when you close it." | — | info, not an alert |

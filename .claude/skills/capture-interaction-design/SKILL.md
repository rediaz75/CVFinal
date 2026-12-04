---
name: capture-interaction-design
description: "Interaction design for camera capture and corner adjustment: live edge overlay, stable-detection cues, shutter behavior, draggable handles with magnifier loupe, snapping, undo, keyboard equivalents. Use when designing or building the Capture and Adjust screens."
metadata:
  roster-id: S39
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig]
---
# Interaction design for capture

## Capture
- Live preview at the camera's native aspect ratio, `object-fit: cover`.
- Run detection on downscaled frames ≤ 5×/s. Draw the quad in the tint color. When the quad is stable for ~600 ms, the outline turns solid. **Auto-capture is optional** (off by default, toggle in the bar).
- Hints (one at a time, polite live region): "Place the page on a darker surface", "Move closer", "Hold steady", "More light needed" (from a mean-brightness check).
- Shutter: a large capsule in the bottom center. Upload sits on the left. Torch sits on the right, only if `track.getCapabilities().torch`.
- After capture, stop the camera tracks immediately (privacy and battery).

## Adjust
- 4 handles at the detected corners plus optional edge midpoints, which move a whole edge.
- **Magnifier loupe** (2–3× zoom) offset above the finger while dragging, so the finger doesn't hide the corner.
- Snap a handle to nearby strong edges (optional), within 12 px.
- An invalid quad (concave, too small) shows the outline in the danger color and disables **Next**, with a reason in the hint.
- **Undo/Redo** for handle moves. "Reset to detected" button.
- **Keyboard:** Tab between handles; Arrow keys 1 px, Shift+Arrow 10 px; Enter = Next; Esc = Cancel.
- Re-run only `warpAndClean` for the Review preview. Never re-run detection on handle moves.

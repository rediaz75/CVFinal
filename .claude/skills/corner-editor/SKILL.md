---
name: corner-editor
description: "Build the interactive corner-adjust editor: image display with SVG overlay polygon, 4 draggable handles via pointer events, magnifier loupe, coordinate mapping to original pixels, validation, undo, keyboard control. Use when implementing or testing the Adjust screen."
metadata:
  roster-id: S43
  owner: frontend-engineer
  shared-by: [frontend-engineer]
---
# Interactive corner editor

## Structure
```html
<div class="editor" style="position:relative">
  <img class="photo" src="blob:..." alt="Captured photo">
  <svg class="overlay" viewBox="0 0 W H" preserveAspectRatio="none">  <!-- W,H = natural size -->
    <polygon class="quad" points="..."/>
    <!-- 4 handles -->
    <circle class="handle" tabindex="0" role="button" aria-label="Top-left corner" r="..."/>
  </svg>
  <canvas class="loupe" hidden></canvas>
</div>
```
- Using the **image's natural pixel size as the SVG viewBox** means handle coordinates are already original-image pixels. No conversion bugs.
- **Pointer events:**
  - `pointerdown` on a handle → `setPointerCapture`
  - `pointermove` → convert with `svg.getScreenCTM().inverse()` → clamp to bounds → update
  - `pointerup` → push to the undo stack

  Use `touch-action: none` on the overlay.
- **Loupe:** draw the zoomed region from the `<img>` onto a small canvas positioned above the pointer. Hide it on release.
- **Validation** (`document-geometry`): convex, minimum area, sane angles. The invalid state styles the quad in the danger color and disables Next.
- **Undo/redo** stacks of corner sets. "Reset to detected".
- **Keyboard:** focused handle + Arrow (1 px × devicePixelRatio scale) / Shift+Arrow (10 px). Announce the new position politely.
- Debounce the preview: after 150 ms of no movement, post `scan` to the worker for the Review preview, at a downscaled size for speed.

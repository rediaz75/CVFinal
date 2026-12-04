# Pointer events for the corner editor

**Sources:**
- MDN `Element.setPointerCapture()`: https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture
- MDN "Pointer events" (pointer capture section): https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events#pointer_capture
- MDN `touch-action`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action

## From MDN
- `setPointerCapture(pointerId)` "is used to designate a specific element as the *capture target* of future pointer events.
  Subsequent events for the pointer will be targeted at the capture element until capture is released". Capture is released
  automatically on `pointerup`/`pointercancel`.
- This is what keeps a drag working when the finger moves faster than the handle and leaves it.

## Team pattern
```js
handle.addEventListener('pointerdown', (e) => { handle.setPointerCapture(e.pointerId); start = toImage(e); });
handle.addEventListener('pointermove', (e) => { if (handle.hasPointerCapture(e.pointerId)) move(toImage(e)); });
handle.addEventListener('pointerup', commitForUndo);
// CSS: .handle { touch-action: none; }  — otherwise the browser scrolls/zooms instead of sending pointermove
```
- **Coordinates:** the image is shown scaled. Convert client → image pixels with
  `x = (e.clientX - rect.left) * (img.naturalWidth / rect.width)` and clamp to `[0, naturalWidth-1]`. Corners are stored in
  **image** pixels, never screen pixels.
- **Keyboard:** each handle is a focusable `<button>` with `aria-label="Top-left corner"` and `aria-valuetext` like
  "x 120, y 84". Arrows move 1 px, Shift+Arrows move 10 px (Wren's spec).
- **Validation:** after every move, the quad must stay convex and non-self-intersecting. Otherwise show the outline in the
  error colour and disable **Done** with a reason.

Verified in `examples/01-corner-editor`.

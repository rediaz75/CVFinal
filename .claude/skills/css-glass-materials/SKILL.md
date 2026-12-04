---
name: css-glass-materials
description: "Implement glass materials in CSS: backdrop-filter blur and saturation, translucent fills, gradient edge highlights, shadows, and robust fallbacks for no-blur, reduced transparency and high contrast. Use when building glass components."
metadata:
  roster-id: S31
  owner: ui-designer-apple-liquid-glass
  shared-by: [ui-designer-apple-liquid-glass, frontend-engineer]
---
# CSS implementation of glass materials

```css
.glass {
  background: var(--glass-fill);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  border: 1px solid var(--glass-stroke);
  box-shadow: var(--glass-shadow), inset 0 1px 0 rgb(255 255 255 / .35); /* top specular edge */
  border-radius: var(--radius-lg);
}
/* Fallbacks */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: var(--surface); }
}
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--surface); backdrop-filter: none; } }
@media (prefers-contrast: more) { .glass { background: var(--surface); border-color: var(--label); } }
@media (forced-colors: active) { .glass { border: 1px solid CanvasText; } }
```

## Rules
- **Performance:** `backdrop-filter` is expensive over a live `<video>`. Use at most 2–3 glass surfaces on the capture screen. Avoid animating `backdrop-filter`. Animate `transform` and `opacity` instead.
- Use the `-webkit-` prefix for Safari.
- Never put long body text on glass. Use glass for short labels and icons only.
- **Capsule buttons:** `border-radius: var(--radius-pill)`, min 44×44 px hit area, visible `:focus-visible` ring (`outline: 3px solid var(--tint); outline-offset: 2px`).
- Components: `.glass-bar` (toolbar), `.glass-capsule` (button), `.glass-sheet` (dialog), `.glass-segmented` (mode switch), `.glass-handle` (corner handle).

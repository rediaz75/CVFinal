---
name: responsive-layout
description: "Responsive, phone-first layout for the scanner: full-bleed capture on phones, thumb-reachable controls, safe-area insets, adaptive library grid with container queries, desktop pointer layouts. Use when laying out any screen."
metadata:
  roster-id: S35
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig, ui-designer-apple-liquid-glass, frontend-engineer]
---
# Responsive layout

- **Phone-first.** Capture and adjust are full-screen. Primary actions (shutter, Save) sit in the bottom thumb zone. Destructive actions are never in the thumb zone's easiest spot.
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Pad bars with `env(safe-area-inset-*)`.
- Use the `100dvh` units for full-height screens (not `100vh`, which breaks with mobile browser bars).
- **Breakpoints by container**, not device:
  - library grid with `grid-template-columns: repeat(auto-fill, minmax(140px, 1fr))`
  - ≥ 900 px: a sidebar (filters/tags) + grid
  - viewer as a split view (scan + details)
- **Adjust screen on desktop:** the image is centered with max 80vh, controls in a floating glass bar, and keyboard shortcuts shown in tooltips.
- **Pointer:** use `@media (hover: hover) and (pointer: fine)` for hover states and smaller handles. On touch, use larger handles plus a magnifier loupe while dragging.
- **Orientation:** support portrait and landscape capture. Lock nothing.
- Test at 360×800, 390×844, 768×1024, 1280×800 and 1920×1080.

---
name: motion-design
description: "Motion for the scanner UI: spring-like transitions, edge-detection overlay animation, shutter feedback, sheet presentation, and full support for prefers-reduced-motion. Use when adding any animation or transition."
metadata:
  roster-id: S33
  owner: ui-designer-apple-liquid-glass
  shared-by: [ui-designer-apple-liquid-glass]
---
# Motion design

- Motion explains **where things come from and go**. It is never decoration for its own sake. Keep it short: 150–300 ms, with a spring-like ease (`--ease-spring`).
- **Key moments:**
  - **Page found:** the outline fades in and the corners settle with a slight overshoot (200 ms). A stable detection pulses once.
  - **Shutter:** a brief scale-down of the capsule (0.92) plus a 100 ms white flash overlay at 20% opacity.
  - **Capture → Adjust:** the photo scales from the viewfinder into place (shared-element feel via a FLIP transform).
  - **Save → Library:** the thumbnail flies to the library tab or button, then appears in the grid.
  - **Sheets:** slide up from the bottom (phone) or fade-scale (desktop). Backdrop dims to 30%.
- Animate only `transform` and `opacity`. Use the Web Animations API or CSS transitions. Never animate `backdrop-filter` or layout properties.
- Progress during processing: an indeterminate capsule shimmer under 1 s, then a labelled progress state ("Cleaning up…").
- **Reduced motion:** with `@media (prefers-reduced-motion: reduce)`, use instant or cross-fade transitions only. No overshoot, no flying thumbnails, no flash.

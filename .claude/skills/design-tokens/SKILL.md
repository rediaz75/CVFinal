---
name: design-tokens
description: "Define the design system as tokens (color, typography, spacing, radii, materials, elevation, motion) exposed as CSS custom properties with light/dark variants. Use when creating or changing any visual style."
metadata:
  roster-id: S30
  owner: ui-designer-apple-liquid-glass
  shared-by: [ui-designer-apple-liquid-glass]
---
# Design system & tokens

Single source: `styles/tokens.css`. Components use only tokens, never raw values.

```css
:root {
  /* type: system stack (SF on Apple devices, platform UI font elsewhere) */
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif;
  --text-xs: .75rem; --text-sm: .875rem; --text-md: 1rem; --text-lg: 1.25rem; --text-xl: 1.75rem; --text-2xl: 2.25rem;
  --weight-regular: 400; --weight-semibold: 600; --weight-bold: 700;
  /* spacing (4pt grid) */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px;
  /* radii (concentric) */
  --radius-sm: 10px; --radius-md: 16px; --radius-lg: 24px; --radius-xl: 32px; --radius-pill: 999px;
  /* color */
  --tint: #0a84ff; --danger: #ff453a; --success: #30d158;
  --bg: #f2f2f7; --surface: #ffffff; --label: #1c1c1e; --label-2: #3c3c4399;
  /* glass */
  --glass-fill: rgb(255 255 255 / .55); --glass-stroke: rgb(255 255 255 / .6);
  --glass-blur: 20px; --glass-saturate: 1.6; --glass-shadow: 0 8px 32px rgb(0 0 0 / .12);
  /* motion */
  --ease-spring: cubic-bezier(.2, .9, .25, 1.15); --dur-fast: 150ms; --dur-med: 280ms;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #000; --surface: #1c1c1e; --label: #f2f2f7; --label-2: #ebebf599;
          --glass-fill: rgb(30 30 32 / .55); --glass-stroke: rgb(255 255 255 / .12); }
}
```

## Rules
- Text on glass must meet WCAG AA (4.5:1 body, 3:1 large). Check it against the worst-case content behind the glass.
- Token names describe purpose (`--label`, `--tint`), not appearance (`--blue`).
- Any new token needs a reason and both light and dark values. Document it in `styles/tokens.md`.

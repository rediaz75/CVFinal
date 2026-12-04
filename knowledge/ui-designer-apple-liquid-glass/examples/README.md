# Sable's worked examples (run and verified)

```bash
node knowledge/ui-designer-apple-liquid-glass/examples/01-glass-toolbar/run.js
```

```bash
node knowledge/ui-designer-apple-liquid-glass/examples/02-contrast-check/contrast-check.js
```

| Example | Shows | Verified output (2026-12-04, headless Chromium) |
|---|---|---|
| `01-glass-toolbar` | `tokens.css` (light/dark, regular and clear glass, concentric radii, motion tokens) and a Liquid Glass-style toolbar over a busy photo. Rendered under default, dark, reduced-motion, reduced-transparency (via CDP) and more-contrast settings | `backdrop-filter: blur(24px) saturate(1.8)`; opaque `rgb(249,249,251)` with no blur under reduced transparency or more contrast; transition 220 ms → 0.01 ms; buttons 46×44, 46×44, 64×44; 8/8 pass. Add `--screenshot out.png` for an image. |
| `02-contrast-check` | WCAG 2.x ratio for every token pair. Glass text is checked against the fill composited over white, black **and** grey, and the worst case must pass | First run **failed**: dark secondary text on 0.66-alpha glass over white = 3.20:1. Token raised to 0.80 → 5.17:1. All pairs pass; the known-bad pair (#8e8e93 on white glass, 1.64:1) is flagged. |
| `03-component-spec` | A hand-off spec: anatomy → tokens → HIG rule, every state, acceptance checks | — (document) |

What "good" looks like: glass only on controls (never content), colour on the background of primary actions,
fallbacks for every accessibility preference, and a contrast check against the worst-case backdrop, not a nice photo.

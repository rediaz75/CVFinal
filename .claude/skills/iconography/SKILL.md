---
name: iconography
description: "Icon and imagery guidelines for the scanner: a consistent line-icon set in an Apple-like style without using SF Symbols, sizes, states, thumbnails and empty-state illustrations. Use when choosing or drawing icons and visuals."
metadata:
  roster-id: S32
  owner: ui-designer-apple-liquid-glass
  shared-by: [ui-designer-apple-liquid-glass]
---
# Iconography & imagery

- Use an **open-licensed line icon set** (for example Lucide, MIT) or original SVGs, at a consistent 1.5–2 px stroke with rounded caps and joins. That matches the SF-like feel without using SF Symbols, whose license restricts them to Apple platforms.
- Inline SVG with `currentColor`, so icons follow text and tint color. Sizes: 20 px in toolbars, 24 px in primary capsules, 28–32 px for the shutter glyph.
- **Required icons:**
  - camera, upload/photo, shutter
  - crop/corners, B/W (contrast), gray, color
  - save/check, share/export, trash, re-edit, search, sort, settings
  - warning, info, retry, close
- Every icon-only button has an accessible name (`aria-label`). Decorative icons get `aria-hidden="true"`.
- **Thumbnails:** fixed aspect cards (3:4) with `object-fit: contain` on a neutral surface, a rounded `--radius-md` corner, and a subtle 1 px separator.
- **Empty library:** a simple line illustration of a page with a corner-bracket viewfinder, one sentence, and a primary "Scan a document" capsule.
- App icon/favicon: a page with corner brackets on the tint color, exported as SVG + PNG 192/512 for the web manifest.

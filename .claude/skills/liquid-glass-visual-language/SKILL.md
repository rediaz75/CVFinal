---
name: liquid-glass-visual-language
description: "Apple-style Liquid Glass visual language adapted for a web app: translucent layered materials, depth, light and specular edges, concentric rounded geometry, content-first chrome. Use when designing or reviewing the look of any screen."
metadata:
  roster-id: S29
  owner: ui-designer-apple-liquid-glass
  shared-by: [ui-designer-apple-liquid-glass]
---
# Liquid Glass visual language (web adaptation)

Apple introduced Liquid Glass in 2025 as a translucent, light-refracting material for controls and navigation that float above content. We **evoke** the style in CSS. We do not copy Apple assets.

## Principles for this app
1. **Content first.** The photo or scan is the hero. Glass is for the *chrome* that floats above it (toolbar, shutter bar, mode switcher, sheets), never for the content itself.
2. **Layers.**
   - content (photo/scan, library grid)
   - floating glass controls
   - modal sheets/dialogs (thicker glass, dimmed backdrop)

   Keep a maximum of 2 glass layers stacked.
3. **Material:** a translucent fill + backdrop blur + subtle saturation boost + a 1 px inner highlight on the top edge + a soft shadow below. Adapt to light and dark.
4. **Shape:** generous continuous-looking corner radii. Capsule buttons. **Concentric** radii: inner radius = outer radius − padding.
5. **Light:** subtle specular highlight (a gradient border) that suggests thickness. Avoid heavy drop shadows and skeuomorphic textures.
6. **Restraint:** one accent color (tint) for primary actions. Neutral glass for everything else. Legibility beats effect, every time.

## Screens
- **Capture:** full-bleed camera, glass bottom bar (shutter capsule, upload, flash/torch if supported), detected-page outline in the accent color.
- **Adjust:** the photo with 4 glass corner handles and a magnifier loupe. Glass mode switcher (B/W · Gray · Color) and Save.
- **Library:** a grid of thumbnails on a plain background, a glass top bar with search and sort, and a floating capsule "Scan" button.
- **Viewer:** the scan centered, glass toolbar for Share/Export, Re-edit, Delete.

## Legal/brand
- Don't use Apple logos or SF Symbols files. Their license limits them to Apple platforms.
- Use the system font stack and an open icon set drawn in a similar line style (`iconography`).

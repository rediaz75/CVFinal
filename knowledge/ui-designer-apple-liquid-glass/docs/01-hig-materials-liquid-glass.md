# Materials and Liquid Glass (Apple HIG)

**Source:** Apple Human Interface Guidelines, "Materials": https://developer.apple.com/design/human-interface-guidelines/materials

## What a material is

"A material is a visual effect that creates a sense of depth, layering, and hierarchy between foreground and background
elements." "Apple platforms feature two types of materials: Liquid Glass, and standard materials. Liquid Glass is a
dynamic material that unifies the design language across Apple platforms, allowing you to present controls and
navigation without obscuring underlying content."

## Liquid Glass rules (quoted, with what they mean for the scanner)

| HIG rule | Scanner decision |
|---|---|
| "Liquid Glass forms a distinct functional layer for controls and navigation elements — like tab bars and sidebars — that floats above the content layer" | Glass only on: capture toolbar, top bar, bottom action bar, sheets. The photo, scan and library thumbnails are **content**. |
| "**Don't use Liquid Glass in the content layer.** ... use standard materials for elements in the content layer, such as app backgrounds." | Library cards and the scan preview are solid or standard-material surfaces, not glass. |
| "**Use Liquid Glass effects sparingly.** ... Limit these effects to the most important functional elements in your app." | At most two glass surfaces on screen at once. |
| "Only use clear Liquid Glass for components that appear over visually rich backgrounds." Clear is "ideal for ... components that float above media backgrounds — such as photos and videos" | Camera viewfinder controls use the **clear** variant; everything else uses **regular**. |
| The regular variant "blurs and adjusts the luminosity of background content to maintain legibility". Use it "when components have a significant amount of text, such as alerts, sidebars, or popovers." | Sheets, alerts and the settings panel use regular glass. |
| "If the underlying content is bright, consider adding a **dark dimming layer of 35% opacity**." | Clear glass over the camera adds `rgb(0 0 0 / .35)` when the frame is bright. |
| Variants change when people "turn on accessibility settings that reduce transparency or increase contrast" | We honour `prefers-reduced-transparency` and `prefers-contrast: more` with an opaque fallback. |

## Standard materials

- "Use standard materials and effects — such as blur, vibrancy, and blending modes — to convey a sense of structure in the
  content beneath Liquid Glass."
- "Thicker materials, which are more opaque, can provide better contrast for text and other elements with fine features."
  "Thinner materials, which are more translucent, can help people retain their context".
- iOS has "four standard materials — ultra-thin, thin, regular (default), and thick". Our tokens mirror this as
  `--material-ultrathin|thin|regular|thick` with increasing opacity.
- On vibrancy levels: "avoid using quaternary on top of the thin and ultraThin materials, because the contrast is too low."

## Web translation (see 03-css-backdrop-filter.md)

Apple's Liquid Glass is a native rendering effect (refraction, specular highlights that react to motion). On the web we
approximate it: `backdrop-filter: blur() saturate()`, a translucent fill, a 1 px inner highlight on the top edge, and a
soft shadow. We do **not** copy Apple's assets, SF Symbols or SF Pro font files (see 04-icons-typography.md).

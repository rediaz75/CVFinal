# Component spec: Capture toolbar (worked example of a Sable hand-off)

A good spec lists every state, references tokens only (no raw values), and ends with acceptance checks the
frontend engineer and QA can run. Sources for each rule are in `../../docs/`.

## Anatomy
| Part | Token(s) | Rule (HIG source) |
|---|---|---|
| Bar | `.glass` regular; `--radius-bar` = `--radius-control` + `--space-2`; padding `--space-2` | Glass only in the functional layer (Materials). Concentric corners: the outer radius equals the inner radius plus the padding. |
| Over camera | `.glass--clear` + `--glass-dim` when the frame is bright | "Only use clear Liquid Glass ... over visually rich backgrounds", plus the 35% dimming layer (Materials). |
| Buttons | min `--target-min` (44px) both axes; radius `--radius-control` | 44×44 pt hit region (Buttons). |
| Shutter / Save | `--accent` fill, `--on-accent` label | Colour on the **background** of primary actions (Color). |
| Icons | 22px SVG, stroke 1.75, `currentColor` | Consistent weight; match adjacent text (Icons). |
| Position | bottom, `calc(var(--space-4) + env(safe-area-inset-bottom))` | Respect safe areas (Layout). |

## States
| State | Visual | Notes |
|---|---|---|
| Default | glass, icons `--label` | |
| Hover (pointer) | button bg `rgb(from var(--label) r g b / .08)` | no motion |
| Pressed | scale .96 over `--dur-fast` | none under reduced motion |
| Focus-visible | 3px `--accent` ring, 2px offset | ring ≥ 3:1 against surface (example 02) |
| Disabled (engine loading) | 40% opacity, `aria-disabled="true"`, still focusable | copy from Wren: "Getting the scanner ready…" |
| Reduced transparency / more contrast | `--surface-opaque`, no blur | example 01 |
| Dark | dark tokens; dark glass fill ≥ .80 alpha | example 02 found that .66 failed |

## Acceptance checks
- [ ] `node .../01-glass-toolbar/run.js` passes (blur, fallbacks, reduced motion, 44px, names).
- [ ] `node .../02-contrast-check/contrast-check.js` passes for light and dark.
- [ ] No glass on library cards or the scan preview (content layer).
- [ ] At most two glass surfaces visible at once.

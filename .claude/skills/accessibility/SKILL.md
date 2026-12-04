---
name: accessibility
description: "Make the scanner accessible: WCAG 2.2 AA contrast (including over glass), keyboard operation of the corner editor, screen-reader labels and live regions, focus management for sheets, 44px targets, text scaling, reduced motion/transparency. Use when designing, building or testing any UI."
metadata:
  roster-id: S34
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig, ui-designer-apple-liquid-glass, frontend-engineer, qa-test-engineer]
---
# Accessibility

## Requirements (WCAG 2.2 AA + Apple HIG accessibility)
- **Contrast:** 4.5:1 text and 3:1 UI components and focus indicators. Measure text on glass against the worst content behind it.
- **Targets** ≥ 44×44 px, including the corner handles (visual dot can be smaller, hit area not).
- **Keyboard:**
  - Everything is reachable with Tab, in a logical order.
  - The corner editor: Tab focuses a handle. Arrow keys move it 1 px, Shift+Arrow moves it 10 px.
  - Enter confirms. Esc cancels.
  - Visible `:focus-visible` rings.
- **Screen readers:**
  - Buttons have names.
  - Handles are `role="slider"`-like controls, or buttons with `aria-label="Top-left corner, x 120, y 80"` that update.
  - Status is announced via `aria-live="polite"`: "Page detected", "Scan saved", "Storage full".
- **Sheets/dialogs:** use `<dialog>` with `showModal()`. Focus moves in on open and returns on close. Esc closes them.
- **Text:** use rem units, support 200% zoom without loss. Don't put text in images.
- **Camera alternative:** upload is always available. Auto-detection is never the only way, because manual corners exist.
- Respect `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast` and forced colors (`css-glass-materials`).
- Images in the library have alt text from the scan title and date.

## Testing
- Run axe-core in Playwright on each screen.
- Do a keyboard-only pass of the full flow.
- Do a VoiceOver (Safari) and NVDA/ChromeVox spot check.

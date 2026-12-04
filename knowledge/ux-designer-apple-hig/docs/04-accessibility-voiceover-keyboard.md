# Accessibility for flows: VoiceOver, keyboard, live regions, dialogs

**Sources:**
- HIG "Accessibility": https://developer.apple.com/design/human-interface-guidelines/accessibility
- HIG "Inclusion": https://developer.apple.com/design/human-interface-guidelines/inclusion
- MDN "ARIA live regions": https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- MDN `<dialog>`: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog

## HIG
- "Describe your app's interface and content for VoiceOver."
- "Let people use the keyboard alone to navigate and interact with your app." (Full Keyboard Access)
- "Support mobility-related assistive technologies" such as VoiceOver, Switch Control and Voice Control. "label" controls
  so voice commands can name them.
- Contrast and size tables are in Sable's knowledge (4.5:1 for text up to 17 pt; 44×44 pt targets).

## Live regions (MDN)
- "Normally, only `aria-live="polite"` is used. Any region which receives updates that are important for the user to
  receive, but not so rapid as to be annoying, should receive this attribute. The screen reader will speak changes whenever
  the user is idle."
- "`aria-live="assertive"` should only be used for time-sensitive/critical notifications".
- `role="status"`: "To maximize compatibility, add a redundant `aria-live="polite"`".
- Scanner: one `<p role="status" aria-live="polite">` announces "Page found", "Scan saved", "Scan deleted". Errors use
  `role="alert"`.

## Dialogs (MDN)
- "Modal dialog boxes block interaction with other UI elements, making the rest of the page inert".
- "When using `showModal()` to open a `<dialog>`, focus is set on the first nested focusable element." Use `autofocus`
  on the intended element. For a destructive confirm, that is **Cancel**.
- "By default, a dialog invoked by the `showModal()` method can be dismissed by pressing the Esc key."
- "Do not add the `tabindex` property to the `<dialog>` element".
- After closing, return focus to the control that opened it (our rule; native `<dialog>` does this in current browsers,
  as example 02 checks).

## Corner editor keyboard model (our spec)
- Tab moves between the 4 handles ("Top-left corner", and so on, as `role="slider"`-like buttons with
  `aria-valuetext="x 120, y 84"`). Arrow keys move 1 px, Shift+Arrow 10 px. ⌘/Ctrl+Z undoes. Enter = Done, Esc = Cancel.

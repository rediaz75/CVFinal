# CSS for glass: backdrop-filter and user preferences (MDN)

**Sources:**
- MDN `backdrop-filter`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter
- MDN `prefers-reduced-motion`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
- MDN `prefers-reduced-transparency`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-transparency
- MDN `prefers-contrast`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-contrast
- MDN `prefers-color-scheme`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme

## backdrop-filter

- "The `backdrop-filter` CSS property lets you apply graphical effects such as blurring or color shifting to the area behind
  an element. Because it applies to everything *behind* the element, to see the effect the element or its background needs
  to be transparent or partially transparent."
- Values: `blur(10px)`, `saturate(180%)`, `brightness()`, and others, which can be combined. Older Safari needs the
  `-webkit-backdrop-filter` prefix, so always write both.
- Use `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` to switch to an opaque fill.

## Preferences we must honour

- `prefers-reduced-motion: reduce`: "used to detect if a user has enabled a setting on their device to minimize the amount of
  non-essential motion". Replace slides, zooms and springs with fades or instant changes.
- `prefers-reduced-transparency: reduce`: the user asked for less transparency. Make glass opaque.
- `prefers-contrast: more`: raise text and border contrast, and use an opaque fill.
- `prefers-color-scheme: dark`: dark tokens.

## Pattern

```css
.glass {
  background: var(--glass-fill);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  border: 1px solid var(--glass-stroke);
  box-shadow: inset 0 1px 0 var(--glass-highlight), var(--shadow-2);
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .glass { background: var(--surface-opaque); backdrop-filter: none; -webkit-backdrop-filter: none; }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass { background: var(--surface-opaque); }
}
```
Verified in `examples/01-glass-toolbar` (computed styles change under each emulated preference).

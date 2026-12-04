# Color, contrast and Dark Mode (Apple HIG)

**Sources:**
- HIG "Color": https://developer.apple.com/design/human-interface-guidelines/color
- HIG "Accessibility": https://developer.apple.com/design/human-interface-guidelines/accessibility
- HIG "Dark Mode": https://developer.apple.com/design/human-interface-guidelines/dark-mode

## Liquid Glass color

- "By default, Liquid Glass has no inherent color, and instead takes on colors from the content directly behind it."
- "Apply color sparingly to the Liquid Glass material, and to symbols or text on the material. If you apply color, reserve it
  for elements that truly benefit from emphasis, such as status indicators or primary actions. **To emphasize primary
  actions, apply color to the background rather than to symbols or text.**" Example: the accent colour fills the Done button.
- "For smaller elements like toolbars and tab bars ... symbols and text on these elements follow a monochromatic color
  scheme, becoming darker when the underlying content is light, and lighter when it's dark."

Scanner: the shutter and **Save** are the only accent-filled controls. Toolbar icons are monochrome.

## Contrast minimums (HIG Accessibility table)

| Text size | Text weight | Minimum contrast ratio |
|---|---|---|
| Up to 17 pts | All | 4.5:1 |
| 18 pts | All | 3:1 |
| All | Bold | 3:1 |

- "If your app doesn't provide this minimum contrast by default, ensure it at least provides a higher contrast color scheme
  when the system setting Increase Contrast is turned on. If your app supports Dark Mode, make sure to check the minimum
  contrast in both light and dark appearances."
- Dark Mode page: "At a minimum, make sure the contrast ratio between colors is no lower than 4.5:1. For custom foreground
  and background colors, **strive for a contrast ratio of 7:1, especially in small text**."
- Color page: "Make sure all your app's colors work well in light, dark, and increased contrast contexts."
- Dark Mode page: test "in Dark Mode with Increase Contrast and Reduce Transparency turned on (both separately and together)".

## Contrast over glass

Glass has no fixed background colour, so check text against the **worst case**: the glass fill composited over pure
white and over pure black (and over a mid-grey photo). `examples/02-contrast-check` does this with the WCAG 2.x formula.

# Icons, typography, layout and motion (Apple HIG)

**Sources:**
- HIG "Icons": https://developer.apple.com/design/human-interface-guidelines/icons
- HIG "Typography": https://developer.apple.com/design/human-interface-guidelines/typography
- HIG "Buttons": https://developer.apple.com/design/human-interface-guidelines/buttons
- HIG "Layout": https://developer.apple.com/design/human-interface-guidelines/layout
- HIG "Motion": https://developer.apple.com/design/human-interface-guidelines/motion
- HIG "Accessibility": https://developer.apple.com/design/human-interface-guidelines/accessibility

## Icons

- "Maintain visual consistency across all interface icons in your app. ... all interface icons in your app need to use a
  consistent size, level of detail, stroke thickness (or weight), and perspective."
- "In general, match the weights of interface icons and adjacent text."
- "If you create a custom interface icon, use a vector format like PDF or SVG."
- "Avoid using replicas of Apple hardware products."
- **Licensing note (team decision):** SF Symbols and SF Pro are licensed for Apple-platform apps, so we draw our own
  1.75 px-stroke SVG line icons in a similar spirit and use the system font stack
  (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). On Apple devices, `system-ui` renders as SF.

## Typography

- Default and minimum sizes (HIG Accessibility): iOS/iPadOS **17 pt default, 11 pt minimum**; macOS 13/10.
- "Adjust font weight, size, and color as needed to emphasize important information". "Be sure to maintain the relative
  hierarchy and visual distinction of text elements when people adjust text sizes."
- Web: sizes in `rem`, body 17 px (1.0625 rem), and nothing smaller than 11 px.

## Targets and layout

- Buttons: "As a general rule, a button needs a hit region of at least 44x44 pt". Accessibility table: iOS default control
  size 44x44 pt, minimum 28x28 pt.
- Layout: "Group related items to clearly express related information or functions", using "negative space, container
  shapes, or separator lines". Respect safe areas: "Respecting the safe area is essential to make sure system UI and hardware
  features like the Dynamic Island don't obstruct content and controls." On the web, use `env(safe-area-inset-*)` with
  `viewport-fit=cover`.
- Button sizes table (HIG Buttons): Mini 28, Small 32, **Regular 44**, Large 52, Extra large 64 pt.

## Motion

- "Add motion purposefully, supporting the experience without overshadowing it."
- "Make motion optional. ... avoid using it as the only way to communicate important information."
- "Aim for brevity and precision in feedback animations."
- "In apps, generally avoid adding motion to UI interactions that occur frequently."
- "Let people cancel motion. ... don't make people wait for an animation to complete".
- Accessibility: when Reduce Motion is on, reduce "automatic and repetitive animations, including zooming, scaling, and
  peripheral motion", for example by "Tightening animation springs to reduce bounce effects".
- Tokens: `--dur-fast 120ms`, `--dur-base 220ms`, `--dur-slow 360ms`, `--ease-spring cubic-bezier(.2,.8,.2,1)`; all
  durations become `0.01ms` under reduced motion except opacity fades.

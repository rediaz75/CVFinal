# Feedback, loading, launching and writing (Apple HIG)

**Sources:**
- HIG "Feedback": https://developer.apple.com/design/human-interface-guidelines/feedback
- HIG "Loading": https://developer.apple.com/design/human-interface-guidelines/loading
- HIG "Launching": https://developer.apple.com/design/human-interface-guidelines/launching
- HIG "Onboarding": https://developer.apple.com/design/human-interface-guidelines/onboarding
- HIG "Writing": https://developer.apple.com/design/human-interface-guidelines/writing

## Feedback
- "Make sure all feedback is accessible. When you use multiple ways to provide feedback, you reach more people". Use
  text plus colour plus icon, never colour alone.
- "Consider integrating status feedback into your interface." → "3 scans · 2.1 MB" in the library header.
- "Use alerts to deliver critical — and ideally actionable — information."
- "Show people when a command can't be carried out and help them understand why." → "No page found. Drag the corners to
  the page edges." rather than a disabled Save button with no reason.

## Loading
- "Show something as soon as possible. ... consider showing placeholder text, graphics, or animations as content loads".
  → The app shell and library appear at once. Only scanning waits for the engine.
- "Let people do other things in your app or game while they wait for content to load." → The library works while
  opencv.js (about 11 MB) loads in the worker.
- "Clearly communicate that content is loading and how long it might take to complete." Use a determinate progress
  indicator when the duration is known.

## Launching and onboarding
- "Launch instantly." "Downplay the launch experience." "Don't advertise."
- "Consider providing a collection of context-specific tips instead of a single onboarding flow." → One tip on the first
  capture ("Fill the frame with the page"), no carousel.
- "Don't let large downloads hinder onboarding."

## Writing (copy rules)
- "Be clear. ... If you can use fewer words, do so."
- "Write for everyone. ... avoiding jargon". Say "page edges", not "contour" or "quad".
- "Be action oriented. ... When labeling buttons and links, it's almost always best to use a verb." → **Scan**, **Save**,
  **Retake**, **Export**.
- "Use possessive pronouns sparingly." → "Library", not "My Library".
- "Provide clear next steps on any blank screens." → Empty library: "No scans yet. Scan a receipt or page to get started."
  with a **Scan** button.
- "Write clear error messages. ... display it as close to the problem as possible, avoid blame, and be clear about what
  someone can do to fix it."

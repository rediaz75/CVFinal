---
name: design-handoff
description: "Hand designs to engineering in a buildable form: annotated flows, component specs with all states, token references, measurements, interaction notes and acceptance checks. Use when Sable or Wren deliver to the frontend engineer."
metadata:
  roster-id: S36
  owner: ui-designer-apple-liquid-glass
  shared-by: [ui-designer-apple-liquid-glass, ux-designer-apple-hig]
---
# Design handoff

Deliver in `design/` (Markdown + SVG/PNG mockups). No proprietary design-tool links are required.

## Per component spec
```
Component: <name>  (e.g., ModeSwitcher)
Purpose: <one line>
Anatomy: <parts>
Tokens: <list of CSS custom properties used>
States: default | hover | pressed | focus-visible | disabled | loading | error
Sizes: <px/rem>, min hit area 44x44
Behavior: <interactions, keyboard, motion token>
Accessibility: <role, label, announcements>
Acceptance: <checks the QA agent can run>
```

## Per screen
- Wireframe (Wren) → visual mockup (Sable) in light and dark.
- Annotated layout: spacing tokens, breakpoints and safe areas.
- List of every state: empty, loading, error, success, offline, permission denied.

## Rules
- Specs reference **tokens**, never raw hex or px, except in the token file itself.
- Anything not specified is the engineer's call within the tokens. Disagreements go to the orchestrator.
- Wren owns *behavior*. Sable owns *appearance*. Both sign the spec.

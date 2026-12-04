# Wren's worked examples

| Example | Shows | Verified |
|---|---|---|
| `01-flow-capture-to-save.md` | A flow spec: steps, primary/secondary actions, status text, exits, each tied to a HIG rule | document |
| `02-delete-undo-and-confirm/` | Delete one scan → **no alert**, `role=status` "Scan deleted." + **Undo**; Delete All → modal `<dialog>` titled "Delete all 3 scans?", **Cancel** focused by default, Esc cancels, focus returns to the opener, keyboard-only confirm works | `node knowledge/ux-designer-apple-hig/examples/02-delete-undo-and-confirm/run.js` → 8/8 pass (2026-12-04, headless Chromium) |
| `03-states-and-copy.md` | Every non-happy state with copy, actions and pattern (alert vs inline vs status) | document |

What "good" looks like: the level of interruption matches the risk (status + Undo for common actions, alert only for
uncommon irreversible ones), buttons are verbs, nothing relies on colour or motion alone, and every flow works with
the keyboard only.

Lesson from running example 02: a `<dialog>`'s `close` event is dispatched asynchronously. Tests must wait for it
rather than read the result right after the key press.

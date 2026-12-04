# Worked example: the "scan a receipt" flow (Wren)

A good flow spec names the trigger, every step with its screen, the primary action per step, the exits, and the
non-happy branches. Each line points to the HIG rule behind it (see `../docs/`).

```
Library (home) ──[Scan]──► Capture ──(page found, steady 0.6 s or tap shutter)──► Adjust (sheet)
     ▲                         │  └──[Upload Photo]──► file picker ──────────────────┘
     │                         └──(camera denied)──► inline "Camera access is off…" + [Upload Photo]
     │
     └──────[Save]◄── Review (mode: Black & White · Grayscale · Color) ◄──[Done]── Adjust
                         └──[Retake]──► Capture        Adjust: [Cancel] [Done], drag 4 corners, ⌘Z undo
```

| Step | Primary action | Secondary | Status text (role=status) | HIG rule |
|---|---|---|---|---|
| Library | **Scan** | Upload Photo | "3 scans · 2.1 MB" | Integrate status feedback |
| Capture | Shutter (auto when steady) | Upload Photo, Close | "Looking for page edges…" → "Page found" | Feedback; make motion optional |
| Adjust (sheet) | **Done** | Cancel | "Top-left corner, x 120, y 84" on focus | Pair Done with Cancel |
| Review | **Save** | Retake, mode picker | "Scan saved" | Verbs on buttons; segment labels are nouns |
| Library | open scan | Delete (no alert, Undo) | "Scan deleted. Undo" | No alerts for common undoable actions |

Non-happy branches (full table in `03-states-and-copy.md`): engine still loading, no page found, camera denied,
storage full, outdated tab.

Exits: every screen can return to the Library in one action (Close or Cancel), and nothing traps the user.

---
name: states-and-error-ux
description: "Design and word every non-happy state of the scanner: engine loading/failed, camera denied, no page found, processing, storage full, blocked DB upgrade, out-of-date tab, offline, empty library. Use when building UI states, banners, alerts and error copy."
metadata:
  roster-id: S40
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig, technical-writer]
---
# States & error UX

| State | Where | UI | Copy (draft) | Action |
|---|---|---|---|---|
| Engine loading | Capture/Adjust | Progress capsule | "Getting the scanner ready…" | — |
| Engine failed / timeout | Banner | Inline banner | "The scanner engine didn't load." | **Try again**, **Troubleshooting** |
| Camera denied | Capture | Inline card | "Camera access is off. You can still upload a photo." | **Upload photo**, How to enable |
| No page found | Adjust | Hint | "Couldn't find the page edges. Drag the corners to the page." | Manual handles |
| Processing slow | Review | Progress | "Cleaning up…" | Cancel |
| Worker restarted | Toast | Toast | "The scanner restarted. Please try again." | **Try again** |
| Storage full | Save | Alert | "Couldn't save: storage is full. Delete old scans or turn off **Keep original photo**." | **Manage storage** |
| DB blocked | Global banner | Banner | "Close other Document Scanner tabs to finish updating." | — |
| Out-of-date tab | Global banner | Banner | "A new version is ready." | **Reload** |
| Offline | Global (subtle) | Chip | "Offline – scanning still works." | — |
| Empty library | Library | Empty state | "No scans yet." | **Scan a document** |
| Private browsing | Settings/Library | Banner | "Private window: scans will be deleted when you close it." | — |

## Rules
- Say what happened, then why (if useful), then what to do. Never blame the user. No error codes in the primary text (put details in a disclosure).
- Recoverable problems use inline banners or toasts. Use alerts only when the user must decide.
- Loading over 1 s shows progress text. Over 15 s shows a Retry option.
- Every state is in the design handoff and has a test (`playwright-e2e`).

---
name: user-flows
description: "The scanner's information architecture and end-to-end user flows: capture or upload → auto-detect → adjust corners → choose mode → save → library → view/export/re-edit/delete, plus settings and troubleshooting. Use when designing navigation or any feature's flow."
metadata:
  roster-id: S38
  owner: ux-designer-apple-hig
  shared-by: [ux-designer-apple-hig]
---
# User flows & information architecture

## IA
```
Library (home)
 ├─ Scan (modal flow): Capture | Upload → Adjust → Review → Save
 ├─ Viewer: scan detail → Export · Re-edit (→ Adjust) · Rename/Tags · Delete
 └─ Settings: Cleanup defaults · Keep original · Storage meter · Troubleshooting (Repair)
```

## Primary flow: scan a receipt
1. Library → tap **Scan**. First time only, a camera explainer appears, then the permission prompt.
2. Capture: live view with a page outline when one is detected. Tap the shutter (or **Upload**).
3. Adjust: the photo with detected corners (or image corners plus the hint "Drag the corners to the page edges"). Optional magnifier while dragging. **Next**.
4. Review: the cleaned result. Mode switcher B/W · Gray · Color (default from settings). The title is prefilled ("Scan – 4 Dec 2026, 10:42"). **Save**.
5. A toast says "Saved to Library". Return to the library with the new item at the top.

## Secondary flows
- **Re-edit:** Viewer → Re-edit → Adjust, using the stored corners on the original. Only available if the original was kept. Otherwise "Original not kept" with an explanation.
- **Export:** Viewer → Export → PNG/WebP download (optional PDF).
- **Delete:** Viewer → Trash → confirm → back to the library, with Undo for 5 s (soft delete, then commit).
- **Settings → Troubleshooting:** engine status, storage usage, Restart engine, Export all, Delete all data.

## Flow rules
- Never more than one blocking decision per step.
- The user can always go Back or Cancel without losing captured work within the flow.
- Every flow works without the camera (upload path) and without auto-detection (manual corners).

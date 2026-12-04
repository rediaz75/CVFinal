---
name: blob-storage-strategy
description: "Store and display scan images efficiently: split metadata+thumbnail from full-size Blobs, choose PNG/WebP/JPEG per mode, manage object URL lifecycles, export downloads. Use when saving, listing, viewing or exporting scans."
metadata:
  roster-id: S25
  owner: indexeddb-expert
  shared-by: [indexeddb-expert, frontend-engineer]
---
# Blob storage strategy

- Use **two stores**:
  - `scans`: metadata + a ~320 px thumbnail Blob (a few KB), for the fast library grid.
  - `images`: full `scan` Blob + optional `original` Blob, loaded only in the viewer.
- **Encoding:**
  - B/W → PNG (binary images compress well and stay crisp)
  - gray/color → WebP q≈0.9 (JPEG fallback when `convertToBlob` doesn't support WebP)
  - thumbnail → WebP q≈0.7
- Store `mime`, `bytes`, `width` and `height` in the metadata so the UI can show sizes without reading the Blob.
- **Keep original photo**: a setting, default off. When on, the user can re-process later with new corners or mode, but storage use goes up 5–20×.
- **Object URLs:** create when rendering, revoke on unmount or replace. The grid uses an `IntersectionObserver` to create URLs only for visible cards and revoke them for cards far off-screen.
- **Export:** `a.href = URL.createObjectURL(blob); a.download = `${title}.png`; a.click()`, then revoke. Multi-export: sequential downloads, or a client-side zip only if the team adds a tiny zip lib (no network).
- **PDF export (optional):** use client-side generation only. No server.

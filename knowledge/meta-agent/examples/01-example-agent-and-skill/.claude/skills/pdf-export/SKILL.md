---
name: pdf-export
description: "Export saved scans as one multi-page PDF in the browser: page size from the scan's aspect ratio, JPEG vs PNG image streams, margins, and a size budget. Use when building or reviewing PDF export."
metadata:
  roster-id: S99
  owner: pdf-export-expert
  shared-by: [pdf-export-expert]
---
# PDF export

## Rules
1. Size each page to the scan: A4 or US Letter in the user's setting, rotated to match the scan's aspect ratio.
2. Black-and-white scans → lossless (PNG/Flate) image streams. Color scans → JPEG at quality 0.85.
3. Build the file in memory as a `Blob` (`application/pdf`), then download it with a temporary `<a download>` and revoke
   the object URL afterward.
4. Warn before exporting more than 50 MB.

## Done when
- A 3-scan export opens in Chrome's PDF viewer with 3 pages in library order.
- No network request happens during export (checked in a Playwright test with `page.on('request')`).

## More detail
See `reference.md` in this folder for PDF object layout (load it only when writing the encoder).

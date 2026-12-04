# PDF export reference (loaded on demand)

**Source:** ISO 32000-1:2008 (PDF 1.7), made freely available by Adobe:
https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf

Minimal file layout for image-only pages: header `%PDF-1.7`; one `Catalog` → one `Pages` → N `Page` objects. Each page
has a `MediaBox` in points (1/72 in; A4 = 595 × 842) and a content stream that draws one image XObject with
`q W 0 0 H X Y cm /Im1 Do Q`. Then the cross-reference table, `trailer` and `%%EOF`. JPEG images use `/Filter /DCTDecode`
and embed the JPEG bytes unchanged.

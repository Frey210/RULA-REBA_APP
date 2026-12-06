# Operator Manual 0.2.5

The Indonesian handover manual is generated from
`manual_operator_0.2.5.md` and 18 screenshots of the current application.
Output: `output/pdf/ERGoSIGHT-Manual-Operator-0.2.5.pdf`.

## Reproduce

Use the existing desktop dependencies, Python with ReportLab, Pillow and
PyMuPDF, Arial (Windows) or Liberation Sans (Linux), and Poppler for rendering.
These are documentation-authoring dependencies, not operator requirements.

1. Start the Vite frontend from `desktop` with `npm.cmd run dev`.
2. From the repository root, run `playwright-cli.cmd -s=manual open http://127.0.0.1:5173`.
3. Run `playwright-cli.cmd -s=manual run-code --filename=desktop/tests/operatorManual.browser.js`.
4. Run `playwright-cli.cmd -s=manual close` and stop the documentation dev server.
5. Run `python scripts/generate_operator_manual.py`.
6. Render all pages with `pdftoppm -scale-to 1100 -png output/pdf/ERGoSIGHT-Manual-Operator-0.2.5.pdf tmp/pdfs/operator`
   after creating `tmp/pdfs`, then inspect every page before delivery.

The screenshot fixture intercepts all backend API requests and substitutes
demonstration data. The camera image is an explicitly labelled pose illustration,
not a real worker photograph. It does not operate real Pi devices or use real
accounts; do not replace it with private credentials or production storage.
Unexpected API calls fail rather than reaching the live backend.

The PDF generator verifies page positions (29 pages), 18 screenshot references,
27 bookmarks and clickable contents links, and page text bounds. Visual review
is still required; extraction does not prove layout quality. On 6 December 2026,
all pages were rendered with Poppler and inspected, with an additional text/image
bounding-box overlap check. The browser capture completed with no page errors.

If the verified 0.2.5 installer handover already exists locally, run
`python scripts/generate_operator_manual.py --handover` to add the manual,
refresh delivery notes and checksums, and rebuild/CRC-check the handover ZIP.
The installer checksum is guarded; this operation does not rebuild the EXE or
insert the PDF into an already-built installer. Release artifacts are gitignored;
the PDF, source and screenshots are committed for reproducibility.

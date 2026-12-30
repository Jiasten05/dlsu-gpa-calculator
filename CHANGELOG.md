# Changelog

Version history for **Kwatro** (DLSU Term GPA Calculator).

## v2.3.0 (2026-12-31)

- Rebranded the DLSU Term GPA Calculator to **Kwatro** (`Kwatro — DLSU Term GPA Calculator`) across the app header, browser title, PWA install name (`Kwatro`), Desktop shortcut, local launchers, plain-text summary, and README while preserving all existing saved browser data and links.
- Removed the redundant top-bar **Install App** button; Kwatro remains installable as an offline PWA directly from the browser's address bar or Share menu.

## v2.2.0 (2026-12-30)

- Upgraded the live browser and PWA screenshot scanner to load Tesseract's higher-accuracy `4.0.0_best_int` English LSTM weights when online (cached in IndexedDB for offline reuse) while falling back seamlessly to the bundled `vendor/ocr/` files when offline.
- Improved canvas preprocessing with 2.5x to 3x adaptive upscaling, a 32px white margin, a 3x3 unsharp mask, and pastel-only green pill cleanup so dark-green ArchersHub grade numerals stay intact.
- Added automatic 2-pass SGPA-guided verification (`PSM 6` balanced pass followed by a `PSM 11` high-contrast pass when needed) on a reused Tesseract worker, scoring and merging candidates against the screenshot's ArchersHub SGPA and credits badges.
- Hardened the ArchersHub OCR parser for 2-decimal `O`-for-`0` misreads (`4.OO`, `3.5O`, `O.00`), colon or spaced decimal separators (`3:00`, `3 . 00`), `O`-adjacent-to-digit course codes (`SAS3OOO`, `NSTP1O1`), and extra oval pill borders, expanding the test suite to 26 passing tests.

## v2.1.0 (2026-12-30)

- Added Progressive Web App (PWA) support (`manifest.webmanifest`, `sw.js`, SVG/PNG app icons, and an Install App button when supported) so the GitHub Pages site installs as an offline desktop or mobile app in one click, caching the offline Tesseract OCR bundle.
- Added a zero-dependency Windows PowerShell local server (`local-server.ps1`) with in-process Windows Native OCR (`POST /api/ocr`) so local Windows users no longer need Node.js installed.
- Upgraded `Open Calculator.cmd` to auto-create a Desktop shortcut on first launch and automatically choose between Node.js (`server.mjs`) and built-in PowerShell (`local-server.ps1`).
- Added `Launch Calculator.command` for macOS and Linux local launching and published a single downloadable `DLSU-GPA-Calculator-v2.1.0.zip` package on GitHub Releases.

## v2.0.0 (2026-12-30)

- Redesigned the interface around an Apple HIG two-layer Liquid Glass layout in DLSU green and black, with Dark mode by default and a Light/Dark segmented toggle.
- Added SF Symbols-style icons, squircle section tiles, and a Load sample button.
- Added Scan Grades for importing ArchersHub and My.LaSalle grade tables from screenshots or pasted text, including Y-coordinate row alignment, OCR cleanup for common misreads (such as `1`/`I` and `0`/`O`), an SGPA and credits cross-check banner, and an editable review modal with Replace, Append, and Undo.
- Bundled offline Tesseract OCR assets in `vendor/ocr/` alongside `server.mjs`, `win-ocr.ps1` (optional Windows native OCR), and `Open Calculator.cmd`.
- Added `README.md` and expanded the unit test suite to 23 passing tests.

## v1.2.1 (2026-12-14)

- Fixed blank print output on the thermal receipt by rendering the canvas to a standalone raster print image outside the hidden app shell (`#receipt-print-sheet`).

## v1.2.0 (2026-12-14)

- Applied the "Late-Night Taft Study" dark visual makeover with a full-bleed matte forest-slate split workspace and antique-brass honors accents.
- Added a calibrated Dean's List threshold gauge (`0.0` to `4.0`) and live per-row honor points (`Pts`).
- Preserved the warm thermal receipt canvas inside a dark preview stage and expanded tests to 18 passing cases.

## v1.1.0 (2026-12-14)

- Added the collapsible "See calculation" panel showing per-course honor points, intermediate 4-decimal math, 3-decimal rounding, and excluded courses.
- Added thermal receipt preview, 2x HTML5 canvas JPEG download, print mode, optional term label, and deterministic 1D barcode.
- Expanded tests to 17 passing cases.

## v1.0.0 (2026-12-14)

- Initial release of the single-file `index.html` DLSU Term GPA and Dean's List calculator (Light Lasallian UI).
- Implemented the DLSU 4.0 grading scale (`4.0` to `0.0` in `0.5` steps), `W` (Withdrawn), `P`/`F` (non-academic Pass/Fail), 4-to-3 decimal rounding, and Dean's List eligibility rules (12 academic units, `2.0` grade floor, no failed non-academic course).
- Added keyboard-friendly row entry, browser `localStorage` auto-save, plain-text summary copy, Reset with Undo, and 13 passing unit tests.

# DLSU Term GPA Calculator

A single-term GPA calculator and Dean's List checker for De La Salle University (DLSU) undergraduate students. Works directly in the browser, installs as an offline web app (PWA), or runs locally on Windows with zero dependencies and Windows Native OCR.

Live version: https://jiasten05.github.io/dlsu-gpa-calculator/

Current version: `v2.2.0` ([Changelog](CHANGELOG.md), [GitHub Releases](https://github.com/Jiasten05/dlsu-gpa-calculator/releases))

## Use online or install as an offline app (1 click)

Open https://jiasten05.github.io/dlsu-gpa-calculator/ in Chrome, Edge, or Safari.

- On Chrome or Edge, click Install App in the top bar (or the install icon in the address bar) to save it as a standalone offline desktop or mobile app.
- On iPhone or iPad Safari, tap Share and choose Add to Home Screen.
- The service worker caches the app shell and the offline Tesseract OCR bundle (`vendor/ocr/`), and the browser scanner automatically uses Tesseract's higher-accuracy English model (cached in browser storage after the first scan) with 2-pass SGPA-guided verification and offline fallback.

## One-download local Windows package (no Node.js required)

If you want to run the calculator locally with faster Windows Native OCR:

1. Download `DLSU-GPA-Calculator-v2.2.0.zip` from the latest [GitHub Release](https://github.com/Jiasten05/dlsu-gpa-calculator/releases/latest).
2. Extract the ZIP folder anywhere on your PC.
3. Double-click `Open Calculator.cmd`.

On the first run, `Open Calculator.cmd` automatically creates a `DLSU GPA Calculator` shortcut on your Desktop and opens the app in your browser. If Node.js is installed, it runs `server.mjs`; otherwise it falls back to Windows' built-in PowerShell server (`local-server.ps1`) with in-process Windows Native OCR, requiring no extra installs.

On macOS or Linux, extract the ZIP and run `Launch Calculator.command` (uses Node.js or Python 3 if available).

## What it does

- Calculates Term GPA on the DLSU 4.0 grading scale (`4.0` to `0.0` in `0.5` steps), plus `W` (Withdrawn) and `P`/`F` (non-academic Pass/Fail).
- Computes the intermediate GPA to 4 decimal places and rounds the final result to 3 decimal places.
- Checks Dean's List eligibility for First Honors (`>= 3.400`) and Second Honors (`3.000` to `3.399`) using the 12-unit academic minimum, the `2.0` grade floor, and the non-academic Pass/Fail rule. Disciplinary standing is not checked.
- Shows a step-by-step calculation breakdown and a threshold gauge that updates as you type.
- Imports grades from ArchersHub or My.LaSalle screenshots or pasted text using multi-pass browser OCR (sharpened upscaling, pastel pill cleanup, high-accuracy model cached locally with offline `vendor/ocr/` fallback, and SGPA cross-checking) or Windows Native OCR through the local server.
- Exports a thermal receipt JPEG and supports printing, rendered offline with HTML5 canvas.
- Saves entered courses in browser `localStorage` and includes Dark and Light modes.

## Run from source

For manual entry and receipt export without a server, open `index.html` directly in a browser.

To start the local server manually:

```bash
# Node.js
node server.mjs --open
```

```powershell
# Windows PowerShell (no Node.js needed)
powershell -ExecutionPolicy Bypass -File .\local-server.ps1 -Open
```

## Tests

The GPA calculation, rounding, Dean's List checks, receipt model, and ArchersHub OCR parser are covered by Node's built-in test runner:

```bash
node --test tests/gpa.test.mjs
```

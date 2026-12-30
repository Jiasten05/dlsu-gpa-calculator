# DLSU Term GPA Calculator

A single-term GPA calculator and Dean's List checker for De La Salle University (DLSU) undergraduate students.

Live version: https://jiasten05.github.io/dlsu-gpa-calculator/

Current version: `v2.0.0` ([Changelog](CHANGELOG.md), [GitHub Releases](https://github.com/Jiasten05/dlsu-gpa-calculator/releases))

## What it does

- Calculates Term GPA on the DLSU 4.0 grading scale (`4.0` to `0.0` in `0.5` steps), plus `W` (Withdrawn) and `P`/`F` (non-academic Pass/Fail).
- Computes the intermediate GPA to 4 decimal places and rounds the final result to 3 decimal places.
- Checks Dean's List eligibility for First Honors (`>= 3.400`) and Second Honors (`3.000` to `3.399`) using the 12-unit academic minimum, the `2.0` grade floor, and the non-academic Pass/Fail rule. Disciplinary standing is not checked.
- Shows a step-by-step calculation breakdown and a threshold gauge that updates as you type.
- Imports grades from ArchersHub or My.LaSalle screenshots using offline OCR (`vendor/ocr/` in the browser, or Windows native OCR when run through the local server).
- Exports a thermal receipt JPEG and supports printing, rendered offline with HTML5 canvas.
- Saves entered courses in browser `localStorage` and includes Dark and Light modes.

## Run locally

For manual entry and receipt export, open `index.html` directly in a browser.

To run with a local server (required for browser OCR and optional Windows native OCR):

```bash
node server.mjs --open
```

On Windows, you can also double-click `Open Calculator.cmd`.

## Tests

The GPA calculation, rounding, Dean's List checks, receipt model, and ArchersHub OCR parser are covered by Node's built-in test runner:

```bash
node --test tests/gpa.test.mjs
```

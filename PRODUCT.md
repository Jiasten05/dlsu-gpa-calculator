# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Single standalone `index.html` file with inline CSS and vanilla JavaScript (zero runtime dependencies).

## Users

De La Salle University (DLSU) undergraduate students checking their single-term GPA and Dean's List eligibility after receiving or estimating grades.

## Product Purpose

Let students enter subjects, units, and grades in seconds to see their exact DLSU Term GPA, Dean's List eligibility, step-by-step math breakdown, and a shareable or printable thermal receipt JPEG offline.

## Positioning

A zero-setup, offline-ready single HTML file built specifically around DLSU's 4.0 grading scale, 4-to-3 decimal rounding, 12-unit academic minimum, 2.0 grade floor, and non-academic Pass/Fail rules, paired with transparent step-by-step calculation and thermal receipt export.

## Operating Context

Students open the page directly from disk (`file://`) or a browser tab during end-of-term grade release, often late at night, entering courses sequentially (Subject, Units, Grade) with keyboard navigation and local persistence across reloads.

## Capabilities and Constraints

- Official DLSU scale (`4.0` to `0.0` in `0.5` steps), `W` (Withdrawn), and `P` / `F` (Non-academic Pass/Fail).
- Term GPA computed to 4 decimal places and rounded to 3 decimal places.
- Dean's List evaluation: First Honors (`>= 3.400`), Second Honors (`3.000 - 3.399`), Not Eligible, or Pending, requiring at least `12` completed academic units, no academic grade below `2.0`, and no failed (`F`) non-academic course. Disciplinary standing is not checked.
- Interactive step-by-step "See calculation" breakdown and offline `<canvas>` Thermal Receipt JPEG export and print mode.
- Browser `localStorage` persistence with graceful fallback when storage is blocked or corrupt.
- Zero external network requests at runtime.

## Brand Commitments

- User-selected visual direction: **Late-Night Taft Study (Dark)** — matte forest-slate workspace (`#0E1A14` / `#14241C`), warm ivory ink, and antique-brass honors accents, keeping the warm archival thermal Receipt JPEG design intact.

## Product Principles

- Keep data entry direct: Subject, Units, Grade, and immediate feedback with no clutter.
- Show the rules and math openly so students understand why they qualified or fell short.
- Preserve offline reliability in a single portable HTML file.

## Accessibility & Inclusion

- Keyboard-first row entry, native `<dialog>` modal focus management, visible focus indicators, `>= 4.5:1` text contrast, `>= 44px` mobile touch targets, and `prefers-reduced-motion` support.

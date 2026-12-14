# DLSU Term GPA Calculator — Design Doc

- **Intent & why:** A lightweight, instant DLSU Term GPA and Dean's List calculator you can double-click and use offline—add subjects, units, and grades with zero friction.
- **Target location:** `C:\Users\justi\.gemini\antigravity\scratch\dlsu-gpa-calculator\index.html` (standalone file; supporting test and doc files stay beside it and aren't needed to run the app).
- **Goals:**
  - Straightforward 3-column entry: **Subject → Units → Grade**, plus quick add/remove and keyboard-friendly flow (Enter moves/adds rows).
  - Official DLSU scale: `4.0`, `3.5`, `3.0`, `2.5`, `2.0`, `1.5`, `1.0`, `0.0`, plus `W` (Withdrawn, excluded from GPA and academic unit count) and `P` / `F (Non-acad)` for Pass/Fail courses like NSTP or LASARE.
  - Term GPA computed using DLSU's rule (computed to 4 decimal places, rounded to 3 decimal places, e.g., `3.625`; shows `—` until at least one graded academic subject is entered).
  - Live **Dean's List status** (**First Honors** `≥ 3.400`, **Second Honors** `3.000–3.399`, **Not Eligible**, or **Pending**) with a 4-item checklist showing exactly which criteria pass or fail:
    1. Term GPA threshold (`≥ 3.400` / `≥ 3.000`)
    2. At least `12` completed academic units
    3. No academic grade below `2.0`
    4. No failed (`F`) non-academic course
    *(With a brief note that disciplinary standing isn't tracked.)*
  - Auto-save to browser `localStorage` (fails gracefully if blocked on `file://`).
- **Non-goals:** Multi-term CGPA history, Latin Honors tracker, login/backend, build tools, or course catalog lookup.
- **Anti-goals:** Cluttered dashboard chrome, requiring a dev server or internet access, or showing an incorrect Dean's List badge when unit load or grade-floor rules aren't met.
- **Constraints:** Single self-contained `index.html` (inline CSS + vanilla JS, zero runtime dependencies, offline-safe typography, responsive desktop/mobile, accessible keyboard and screen-reader updates). Verified with automated `node --test` unit tests against the production script inside `index.html`, plus live browser checks.
- **Approaches considered:**
  - *Vite + React + TypeScript:* Stronger component tooling, but requires a build step or dev server.
  - *Single standalone `index.html` (Chosen):* Lightest footprint, double-clickable offline, zero dependencies.
- **Confirmed calls:**
  - Start with 3 blank rows (`3` units default, grade unselected so blank rows don't pull GPA down to `0.0`).
  - Units accept `0` to `12` in `0.5` increments; selecting `P`, `F`, or `W` excludes that row from GPA/academic units.
  - Include a subtle **Copy summary** button and a **Reset** button with inline undo (no popup dialogs).
  - Visual style: crisp, restrained Lasallian academic ledger aesthetic (DLSU green `#006937` accent on a clean warm-paper light surface, tabular numerals so numbers align cleanly), crafted with the `impeccable` design workflow.
- **Left to the builder:** Exact CSS tokens, responsive spacing, keyboard shortcuts, and DOM event wiring.

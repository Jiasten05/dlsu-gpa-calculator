# DLSU Term GPA Calculator Implementation Plan

**Goal:** Build a lightweight, zero-dependency, single-file `index.html` DLSU Term GPA and Dean's List calculator at `C:\Users\justi\.gemini\antigravity\scratch\dlsu-gpa-calculator\index.html`, developed with strict TDD, Impeccable Operate-mode UI craft, Humanizer copy hygiene, and live browser + test verification.

**Architecture:** `index.html` is 100% self-contained (inline CSS + two inline `<script>` blocks: `<script id="dlsu-gpa-engine">` for pure domain math/formatting/storage logic attached to `globalThis.DlsuGpaEngine`, and `<script id="dlsu-gpa-app">` for DOM rendering and event handling). Double-clicking `index.html` works completely offline over `file://` with zero runtime dependencies. Automated tests in `tests/gpa.test.mjs` use Node's built-in `node --test` and `node:vm` to extract and execute the exact `<script id="dlsu-gpa-engine">` block from `index.html` with zero duplication and zero npm packages.

**Project Directory:** `C:\Users\justi\.gemini\antigravity\scratch\dlsu-gpa-calculator`

## Global Constraints
- Single standalone `index.html` with inline CSS and vanilla JS; zero external JS/CSS/font dependencies required at runtime (must look sharp offline).
- Official DLSU scale: `4.0`, `3.5`, `3.0`, `2.5`, `2.0`, `1.5`, `1.0`, `0.0`, plus `W` (Withdrawn) and `P` / `F` (Non-academic Pass/Fail).
- DLSU rounding: compute GPA to 4 decimal places, then round to 3 decimal places, displayed with `.toFixed(3)` (or `—` when academic units = 0).
- Dean's List rules:
  - First Honors: Term GPA >= 3.400
  - Second Honors: Term GPA 3.000 to 3.399
  - Minimum 12 completed academic units (`W`, `P`, `F`, and blank grades excluded from academic units)
  - No academic grade below `2.0`
  - No failed (`F`) non-academic course
  - Subtle note that disciplinary standing is not checked.
- UI copy follows the `humanizer` skill: plain, direct, zero AI buzzwords, no decorative emojis in headings, no em-dash overuse, no modal `alert()`/`confirm()` popups.

## Review Focus (5 Edge-Case Failure Modes — All Pinned in `tests/gpa.test.mjs`)
1. **Blank/unselected rows mixed with graded rows:** A row with units `3` and grade `''` must not count as `0.0`, must not add to academic units, and must not trigger the `< 2.0` floor disqualifier.
2. **Withdrawn (`W`) and Non-Academic (`P`/`F`) unit exclusion:** `W`, `P`, and `F` rows never contribute to GPA or the 12-unit academic minimum even if units is non-zero; `F` disqualifies Dean's List while `P` and `W` do not.
3. **DLSU boundary rounding at thresholds:** `3.3996 -> 3.400` (First Honors), `3.3994 -> 3.399` (Second Honors), `2.9996 -> 3.000` (Second Honors), `2.9994 -> 2.999` (Not Eligible), plus `0.5`-unit fractional courses.
4. **High GPA disqualified by load or floor:** `3.700` GPA with `9` academic units -> `Not Eligible` (units criterion fails); `3.500` GPA with `15` units and one `1.5` or `0.0` grade -> `Not Eligible` (floor criterion fails and names the subject).
5. **Corrupt/blocked `localStorage` and invalid unit inputs:** Throwing storage (`SecurityError`) or corrupt JSON falls back cleanly to 3 default blank rows; negative, `NaN`, or `> 12` unit inputs return `null` from `parseUnits` so GPA never becomes `NaN` or `Infinity`.

## Ordered Execution Steps
- [ ] Step 1: Write the approved Design Doc, Plan Doc, and initialize project directory (`git init`)
- [ ] Step 2: TDD RED — Create minimal `index.html` stub and failing test suite `tests/gpa.test.mjs`
- [ ] Step 3: TDD GREEN — Implement `<script id="dlsu-gpa-engine">` in `index.html`, verify tests pass, commit
- [ ] Step 4: Read `craft-floor.md`, build complete `index.html` UI, apply `humanizer` review, verify `node --test`
- [ ] Step 5: Run `impeccable detect --json index.html` and live browser verification (desktop & mobile)
- [ ] Step 6: Final verification & commit

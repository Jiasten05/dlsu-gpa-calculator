# DLSU Term GPA Calculator — Receipt JPEG Export, See Calculation Breakdown & Full Multi-Skill Polish

**Goal:** Upgrade `C:\Users\justi\.gemini\antigravity\scratch\dlsu-gpa-calculator\index.html` using `frontend-design`, `ui-ux-pro-max`, `impeccable`, `test-driven-development`, `humanizer`, `clean-user-facing-text`, and `verification-before-completion` to add a "See calculation" breakdown panel, an offline Thermal Receipt JPEG generator (`<canvas>` + `<dialog>`), and visual/copy refinements.

**Project Directory:** `C:\Users\justi\.gemini\antigravity\scratch\dlsu-gpa-calculator`

## Global Constraints
- `index.html` remains 100% self-contained with zero external HTTP/HTTPS requests.
- Keep all 13 existing unit tests in `tests/gpa.test.mjs` passing alongside new TDD tests.
- Follow `frontend-design` & `impeccable` craft discipline (sentence-case column/GPA labels, comma-separated meta text instead of middle dots, crisp SVG/canvas marks, native `<dialog>` focus management).
- Apply `humanizer` and run `clean-user-facing-text` audit (`inspect_text.py --stylometry --audit`).

## Ordered Execution Steps
- [ ] Step 1: Save plan doc & TDD RED — Add failing tests for `breakdown` and `buildReceiptModel`
- [ ] Step 2: TDD GREEN — Extend `<script id="dlsu-gpa-engine">` in `index.html`
- [ ] Step 3: Build "See calculation" panel, Thermal Receipt Canvas & `<dialog>` modal, and visual polish
- [ ] Step 4: Copy hygiene (`humanizer` + `clean-user-facing-text`), tests & static detector
- [ ] Step 5: Live browser verification (desktop & mobile)
- [ ] Step 6: Final verification & commit

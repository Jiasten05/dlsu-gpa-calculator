# Design System — Late-Night Taft Study

## Direction
- **Mode:** Operate (single-term GPA ledger & Dean's List checker)
- **Visual World:** Late-Night Taft Study (Dark) — calm, glare-free matte forest-slate architectural split workspace with warm archival ivory ink and antique-brass honors accents.
- **Signature Move:** Calibrated **Dean's List Threshold Gauge** (`0.0`, `2.0` floor, `3.0` Second Honors, `3.4` First Honors, `4.0`) inside the command rail, paired with live per-row `Pts` readouts in the subject ledger.
- **Preserved Artifact:** Thermal Receipt JPEG canvas (`renderReceiptCanvas`) keeps its warm archival `#FCFAF5` paper slip, `#006937` Lasallian crest, angled Dean's List ink stamp, and 1D barcode, framed inside a dark `#09110D` preview stage.

## Color Tokens
- `--bg-desk`: `#0E1A14` (primary ledger ground)
- `--bg-rail`: `#14241C` (top utility strip & right command rail)
- `--bg-input`: `#0B1510` (recessed input controls & calc drawer)
- `--bg-hover`: `#192D23` (button hover surface)
- `--border-seam`: `#233B2E` (architectural hairline seams)
- `--border-control`: `#2B4738` (control borders; hover `#3D634F`)
- `--ink-primary`: `#F1F4EE` (primary ivory text)
- `--ink-secondary`: `#A5B9AD` (botanical sage secondary text)
- `--ink-placeholder`: `#7F988A` (input placeholder text)
- `--brass`: `#D9A441` (focus rings, caret, threshold gauge thumb)
- `--brass-fill`: `#C89432` with `--brass-on`: `#0B1510` (primary action CTA)
- `--pass-ink`: `#5CD693` on `--pass-bg`: `#122E20` / `--pass-border`: `#255D40`
- `--warn-ink`: `#F0B95B` on `--warn-bg`: `#2A2010` / `--warn-border`: `#63491E`
- `--fail-ink`: `#F48A82` on `--fail-bg`: `#2C1616` / `--fail-border`: `#69302E`

## Typography
- **UI Sans (`--font-sans`):** `"Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif` (zero external font requests).
- **Tabular Numeric Mono (`--font-mono`):** `"Consolas", "Cascadia Mono", "SFMono-Regular", ui-monospace, monospace` reserved for GPA readout (`2.75rem`), unit inputs, per-row honor points, gauge scale ticks, and calculation math.

## Layout & Breakpoints
- **Desktop (`>= 960px`):** Full-bleed `.topbar` (`max-width: 1320px`) over an asymmetric split `.workspace` (`minmax(0, 1fr) 396px`) separated by `1px solid #233B2E` seams (no floating rounded SaaS cards).
- **Mobile/Tablet (`< 960px`):** Full-bleed stacked bands (command rail above subject ledger), `>= 44px` touch targets, `subject + pts + remove` / `units + grade` two-row course layout.

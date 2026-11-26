# Pre-delivery checklist

Every item below traces to a real failure. Go through all of them; fix before delivering. If a browser tool is available, screenshot (full page once + zoom on changed sections); if not, say so at handoff.

## A. Layout & overflow (compute, don't eyeball)

- [ ] Vertical budget sums exactly to page height (padding + row heights + gap×N), to the pixel
- [ ] Every table: padding + title + header + rows×(rowHeight+rule) ≤ tile height (7 rows × 26px in a 224px tile overflows by ~18px; row height must be ≤23)
- [ ] Every matrix: header + rows×cellHeight + gaps ≤ tile height (5-row versions need ≤22px cells)
- [ ] Two-line list entries (~41px each) only in tall bands; short bands use the single-line compact variant
- [ ] Long text (API paths, SKU names) fits its fixed-width column (monospace px ≈ chars × fontSize × 0.55) without cutting key info
- [ ] No SVG element outside its viewBox; viewBox aspect ≈ rendered aspect (prevents letterboxing)
- [ ] Popovers (date picker) don't overlap their own content (buttons on their own flex row, never absolutely positioned)

## B. Numeric self-consistency (one number, three places, one value)

- [ ] KPI value = chart end-point/total = value quoted in copy (KPI 486km vs in-chart total 540km is an incident)
- [ ] Waterfall items sum to net; table totals = KPI; share columns sum ≈ 100%
- [ ] Funnel conversions = lower/upper, exact
- [ ] Ring pct = numerator/denominator; derived quantities use the right basis (an SLO of 99.95% gives ~22 min/month of error budget, not 65)
- [ ] Ranking/table bar widths proportional to values
- [ ] Sections don't contradict each other on the same fact (hero says August peaked, area chart shows August cratering = incident; copy "scale-up complete" vs KPI "scaling" = incident)
- [ ] Direct labels sit at the coordinates of their value (a "31.2k" label drawn at 30.3k is drift)

## C. Semantics & color

- [ ] Every delta's color = sentiment (is this direction good?), not sign; neutral metrics are gray
- [ ] No status color used as a series color; series order = `cat[]`, never cycled
- [ ] Heatmap thresholds put story days (promo/incident) in the most visually distinct step
- [ ] Legends match the actual encoding (if cells can be red, the legend can't show only a green ramp)
- [ ] Any invented/derived series palette went through the validator (or the manual check in themes.md, stated at handoff)

## D. Text & formatting

- [ ] tabular-nums everywhere; units consistent (万/亿, k/M); thousand separators consistent
- [ ] No double negatives ("▼ -12.4%" → "▼ 12.4%")
- [ ] Research mode: ◆ marks present, sources section present, compilation note in footer
- [ ] Footer provenance matches the mode's format

## E. Engineering

- [ ] No CDN/external requests in the output (grep `http://` and `https://`; only comments/copy may contain them)
- [ ] Data exists only in the `#dashboard-data` block; no data literals in render code
- [ ] File named `<topic>-dashboard.html`; opens locally without console errors (test when possible)
- [ ] File size < 5MB (~1.2MB with inlined ECharts is normal)

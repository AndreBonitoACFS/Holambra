# Widget template library

Implementation patterns for the 16 section types. Colors are always CSS variables (tokens.json field names prefixed `--`, e.g. `var(--tp)`); dimensions come from the height budget in `layout.md`. Shared by all templates:

- Tile container: `padding:10px 14px; display:flex; flex-direction:column; min-width:0; overflow:hidden;` plus the theme's card background/border/radius/shadow;
- Title row: 12.5px/600 primary color + 11px muted subtitle; legend/inline-stats may sit on the right;
- All numerals: `font-variant-numeric:tabular-nums`.

## 1. KPI card (span2 × 86px)

```html
<div class="tile" style="grid-column:span 2">
  <div style="display:flex;justify-content:space-between;align-items:baseline">
    <span style="font-size:11px;color:var(--ts)">GMV</span>
    <span style="font-size:11px;font-weight:600;color:var(--good)">▲ 18.2%</span>
  </div>
  <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:6px;margin-top:8px">
    <div style="font-size:20px;font-weight:700;line-height:1;color:var(--tp)">¥3,842<span style="font-size:11px;color:var(--ts)">万</span></div>
    <svg width="72" height="19" viewBox="0 0 100 26"><polyline points="0,20 14,18 …" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/></svg>
  </div>
</div>
```
Notes: delta color = sentiment; sparkline color follows sentiment (a bad metric sparks in the bad color); keep the viewBox aspect ≈ display aspect.

## 2. Bar+line combo hero (span6)

SVG viewBox 800×230, baseline y=195; 12 bars (width 30, pitch 64, last bar in barHi, others barFill, rx 3); the line passes through bar centers. 2–3 faint horizontal gridlines with left values; target line = dashed + right-end label. Direct labels: last bar's value + line's last point. Month labels at y=215. Title row's right side holds inline stats (peak/mean/total) + legend.

## 3. Dual-line comparison (span6, investment)

Both series indexed to a common base (single axis!). Main line accent 2.5px, benchmark muted 2px, both end-labeled with values. Y domain = min×0.985 to max×1.01.

## 4. Area + event markers (span6, monitoring)

One series as area (accent at 18% fill + 2px stroke); deploys/incidents as vertical dashed lines + small top labels (lineColor). 6–7 x-axis time labels.

## 5. Stacked area (span4)

≤4 layers, colored by `cat[]` order; each polygon strokes with `stroke:var(--areaGap);stroke-width:2` for inter-layer seams. Legend in the title row. **The peak month's shape must agree with the hero** (the same data contradicting itself across charts is a checklist failure).

## 6. Compact table (span5, the density workhorse)

9.5px muted header row; each row = flex with fixed-width columns (text left, numbers right) + one `flex:1` scale-bar column (8px tall, width = value/max); row height 23–32px per density tier; bottom rule `var(--rowLine)`. Delta column colored by sentiment. Declining rows get `opacity:.45` on their scale bar.

## 7. Ranking (span3)

Index (top 3 in accent) + name (fixed width, ellipsis) + scale bar + value + delta. Bar width = value / first place.

## 8. Funnel (span4, content centered)

4 centered bars with stylized decreasing widths (100/64/40/30%); **true conversion rates written between layers** (`▼ 19.0%`) — widths suggest, numbers tell the truth. Layer colors = accent at opacity 1/.72/.5/.35.

## 9. Waterfall mini (middle-column small tile)

One row per item: name + zero-anchored horizontal bar (positive good / negative bad, width=|value|/max) + signed value; net total in the title row. **Items must sum to the net** (checklist item).

## 10. Progress ring (middle-column small tile)

Two SVG circles: track in grid color, progress in accent with `stroke-dasharray = C×pct` + `rotate(-90)`; percentage centered. Right side: label / numerator-denominator / note, three lines.

## 11. Diverging bars (span3, two-way deviation)

Center axis (grid-color vertical hairline); positive extends right in good, negative left in bad, width `|v|/max×46%`; signed values on the right.

## 12. Calendar heatmap (span3)

7-column grid (Monday-first, `gap:3px`), leading blanks = `(firstDay.getDay()+6)%7`; 15px cells, color = heat with 5 opacity steps `[.14,.3,.5,.72,1]`; **choose level thresholds so story days (promos/incidents) land in the deepest step**. Negative/incident days switch the whole cell to bad/warn color. "low → high" legend bottom-right.

## 13. Matrix heatmap (span4)

Row labels + equal-width cells (22px tall, line-height 22); cell background = heat color with value-mapped opacity (cap 0.6 for text legibility); nulls render `–`. Red/green variant (return matrices): positive good / negative bad, opacity = |v|/range. Resource variant: cells over threshold switch to warn.

## 14. Signal/alert list (span3)

Two densities: two-line entries (band A: 11.5px title + 10px subline, ~41px each, 5 max) and single-line compact (band C: ~24px each — status dot + truncated title + short right note). Status dot 7px, colored good/warn/bad/accent/neutral — **semantics must match copy** (CRIT=bad, INFO=accent).

## 15. Small list (span2)

Index/checkmark + truncated name + right value. For Top5s, checklists, parameter tables, change logs.

## 16. Donut / pie (span3, or middle-column small tile)

Share-of-whole for a *small* number of parts — the most requested chart form, and the most abused. Rules that keep it honest:

- ≤5 slices, sorted descending, tail merged into a muted "Other"; 6+ real parts → horizontal bars instead (composition still reads, comparison gets easier);
- Prefer donut over pie: the center holds the total (value + 10px label), which doubles as the tile's KPI;
- Slice colors follow `cat[]` order; "Other" always uses the neutral/muted color, never a series color;
- Direct-label the top 2–3 slices (name + %) or put all labels in a right-side mini list with color dots — never a legend as the only labeling, never leader-line spaghetti;
- SVG tier: one `<circle>` per slice on a common circumference, `stroke-dasharray` = slice arc + `stroke-dashoffset` = cumulative offset (same technique as the progress ring — computed, never typed). ECharts tier: `type:'pie', radius:['62%','88%']`, built-in labels off, center total as an overlaid div — so hover/click-filter wiring matches the other charts;
- Never 3D, never exploded slices, never percentages that don't sum to 100.0 after rounding (adjust the largest slice).

## Header and footer

- Header 40px: title (18px/700; journal adds the red kicker block, terminal prefixes `▌`) + subtitle → right: filter chips (`Channel: All ▾`) + date-range control (see interactions.md) + segmented range + primary button (accent fill).
- Footer 14px: left = provenance line (format per mode in data-modes.md), right = `STYLE / <name> — <mode>`.

# Layout: bento grid and density

## Why dense

A great analytical dashboard carries 15–30 metrics per screen without chaos, via an **asymmetric bento grid + compact row heights + a deliberate scan path** — not via whitespace. Sparse one-chart-per-card layouts belong only to executive summary pages.

## Three density tiers

| Tier | Table row height | For |
|---|---|---|
| Comfortable | 48–52px | Executive summaries, occasional viewers, ≤8 sections/screen |
| Standard | 32–40px | Mixed audiences |
| Compact (default) | 22–26px | Analytical / daily heavy users, 12–15 sections/screen |

Compressing row height requires the companion rules: numbers right-aligned & text left-aligned, hairline row separators, ≤6–8 visible columns by default. Shrinking rows without alignment discipline yields "more cramped", not "more dense".

## Reference skeleton (1440×900, desktop export/screenshot baseline)

Vertical budget (gap 10, page padding 18/28 — the sum MUST equal 900; this is a checklist item):

```
header  40   title + filter chips + date-range control + range segmented + primary button
KPI row 86   6 cards (span2 each): label+delta line / value+sparkline line
band A  264  hero chart span6 + middle column span3 (two stacked mini tiles) + signal list span3
band B  224  detail table span5 + stacked area span4 + funnel/diverging bars span3
band C  186  calendar heatmap span3 + ranking span3 + matrix span4 + small list span2
footer  14   provenance line (left) + style/mode tag (right)
```

Each band is its own `display:grid;grid-template-columns:repeat(12,1fr);gap:10px;`, tiles use `grid-column:span N`. A responsive variant relaxes band heights and drops columns at narrow widths, but for export/artifact use prefer the fixed frame — it is controllable.

## Tile capacity math (mandatory at self-check)

Per tile: padding 20 + title row ~18 + content must fit the tile height. Known capacities:
- 224px table tile: title 18 + header 16 + **7 rows × 24px (23 row + 1px rule)** max; 26px rows fit only 6.
- 186px matrix tile: header 14 + **5 rows × 22px** max (24px cells overflow by ~4px).
- 264px list tile: two-line entries (title+subline, ~41px each) **5 max**; inside a 186px band you must switch to the single-line compact variant (~24px/entry).

## Scenario → layout archetype

| Scenario | Hero | Signature sections |
|---|---|---|
| Business / e-commerce / SaaS | bar+line combo (primary + secondary metric) + target line | change waterfall, target ring, detail table, retention matrix, funnel |
| Monitoring / SRE | area chart + deploy/event markers | service table (status column), error-budget ring, resource matrix, uptime heatmap |
| Investment / finance | dual line (portfolio vs benchmark, indexed to one axis) | attribution waterfall, style-exposure diverging bars, monthly-return matrix (red/green), holdings table |
| Research / industry | bar+line combo | sources list, institution comparison table, share split bar, key events |
| Personal / annual | bar+line combo | habit matrix, streak heatmap, wishlist, highlights list |

Scan path: the most important conclusion sits top-left; section titles state conclusions, not dimensions ("Margin fell below 30% in Q2" beats "Margin trend").

## Single-axis discipline

No dual Y axes, ever. Two metrics of different scale: two charts side by side, small multiples, or index both to a common base (the investment dual-line uses the latter). A bar+line combo is acceptable only when the two are tightly correlated and the line gets direct end-labels instead of a second axis.

## Hybrid layout (dark sidebar)

Classic admin style (AdminLTE lineage): a fixed 220px dark sidebar + light content area running a light preset's tokens. This is a layout strategy, not a color preset — it stacks on any light theme.

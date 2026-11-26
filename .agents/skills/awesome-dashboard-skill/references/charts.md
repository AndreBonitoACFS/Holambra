# Rendering: two engine tiers

## Tier selection

| Situation | Tier |
|---|---|
| Needs tooltips/linking/brush-zoom, or sankey/interactive funnel/candlestick/map/complex calendar | ECharts tier |
| Fully static report page, minimal-size request, export-image-first | SVG/CSS tier for the whole page |
| KPI cards, sparklines, progress bars, rings, simple heat cells, ranking bars | **always plain HTML/CSS/SVG**, regardless of tier |

Rationale: an ECharts instance per small card is heavy and slow; conversely, hand-writing SVG event code for interactions is long and brittle — let the library do library work.

## ECharts tier

### Assembly flow (do not deviate)

1. Confirm `assets/vendor/echarts.min.js` exists. If missing, **get the user's consent first**, then run `scripts/fetch-echarts.mjs` (network download, Apache-2.0, ~1MB, one-time).
2. Write three files: `data.json` (data contract), `config.js` (chart options + interaction wiring), and the page template (layout + theme CSS variables + placeholders).
3. Run `node scripts/assemble.mjs --template page.html --data data.json --config config.js --echarts assets/vendor/echarts.min.js --out <topic>-dashboard.html`.

**Forbidden**: any CDN `<script src>` in the output (Artifact CSP blocks it; offline it white-screens); typing library code into HTML with an editing tool (slow, token-hungry, error-prone — the assembly script exists precisely for this).

### Config patterns

- Theme: build an ECharts theme object from tokens.json and pass to `echarts.init(el, theme)`; series colors come from `cat[]` in order.
- Shared across charts: tight `grid` margins, `textStyle` from theme text colors, `tooltip.axisPointer` on, animations ≤300ms.
- Large series (>1000 points): enable `sampling: 'lttb'`, disable `symbol`.

## SVG/CSS tier

Hand-written SVG rules (templates in `widgets.md`):

- Chart SVGs use `viewBox` + `width:100%;height:auto`; **the aspect ratio must match the budgeted container**, or proportional scaling letterboxes;
- Bars: thin (bar width ≤ half the pitch), 3–4px rounded data ends anchored at the baseline; lines 2–2.5px with `stroke-linecap:round`;
- Gridlines: 1px, very faint, 2–3 only; axis labels 9–11px in the muted color;
- Direct labels on key points only (last point, peak, target line) — never a number on every point;
- Stacked areas: stroke each layer with 2px of the card background as an inter-layer seam (a colorblind-safe separator);
- **Coordinates are computed, never typed**: write generation code (even a throwaway script) that derives coordinates from data. Hand-typed coordinates inevitably drift ("label says 31.2k, drawn at 30.3k").

## Chart form lookup

| The data's job | Form |
|---|---|
| One headline number | KPI card (not a chart) |
| Quantity over time | bars (discrete periods) / line, area (continuous) |
| Composition over time | stacked area (≤4 layers + Other) |
| Category ranking | horizontal bars (Top N + Other) |
| Share of whole, ≤5 parts | donut with center total (6+ parts → horizontal bars) |
| Stage conversion | funnel |
| Change decomposition | waterfall |
| Progress to target | ring |
| Two-way deviation | diverging bars (center axis) |
| Cyclical rhythm | calendar heatmap |
| Two-dimension cross | matrix heatmap (retention/returns/completion) |
| Exact lookup | compact table (the density workhorse — don't fear tables) |

Banned: pies/donuts with 6+ slices (use horizontal bars; see widgets.md §16 for the donut discipline), dual Y axes (see layout.md), 3D or exploded pies, rainbow palettes.

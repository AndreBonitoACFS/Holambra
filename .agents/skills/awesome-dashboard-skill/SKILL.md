---
name: awesome-dashboard-skill
description: Generate beautiful, dense, interactive single-file HTML dashboards. Use this skill whenever the user wants to turn data into a dashboard, data board, admin panel, monitoring page, KPI report, or "big screen" display; whenever they hand over Excel/CSV data and want "a page to look at it"; whenever they ask to research a topic and present it as a dashboard; or whenever they want to restyle an existing dashboard or wire one to a refreshing data source — even if they never say the word "dashboard". Ships 10 color-validated style presets, three data-source modes (Excel import / agent research / polling), inlined ECharts rendering, and cross-chart interactions.
---

# Awesome Dashboard

Turn any data into a **single-file HTML dashboard**: opens on double-click, zero external dependencies, publishable as an artifact, restylable in place, refreshable without touching the rendering code.

## Why these design choices (read before building)

- **Single file.** Users share dashboards by sending a file or link. Any CDN dependency white-screens the page offline or under a strict CSP (e.g. Claude Artifacts). So ECharts is inlined and assets are base64.
- **Data separated from rendering.** Data lives only in a `<script id="dashboard-data" type="application/json">` block; rendering code reads that block's schema and nothing else. This is what makes "swap the theme without touching data" and "refresh data without touching code" possible — and it is the foundation of polling mode.
- **Dense by default.** Great analytical dashboards are dense *and* orderly: 12–15 sections and ~30 metrics per screen, table rows at 22–26px. Sparse oversized cards read as amateur, not premium.
- **Color is computed, not eyeballed.** Every preset's chart series palette passed colorblind-separation and contrast validation. Never invent series colors; derive new ones by the rules in `references/themes.md`.

## Decision flow

Principle: **infer first, ask at most one question, draft before interrogating.**

1. **Infer the data-source mode** (don't ask):
   - User provided xlsx/csv/tabular data → Excel mode
   - User asked to "research X and build a board" → agent research mode
   - User mentioned "refreshes periodically / database / API / polling" → polling mode
   - User described or pasted data directly → treat as Excel mode (data in hand)
2. **Infer the scenario** (don't ask): judge from the data whether this is business/SaaS/monitoring/investment/research/personal, which drives the layout archetype and widget picks (see `references/layout.md`).
3. **Style**: if unspecified, this is the one question worth asking. Ask **with the style gallery attached** (`assets/gallery.html` — open it in a browser or send it to the user; it's ~550KB of board markup, so never read it into context) so the user picks by eye and answers with a name. If they can't answer or the environment is non-interactive, default to `crisp` and say at handoff: "to switch styles just name one — data stays, only the skin changes."
4. **Ship a first draft immediately**, then iterate on feedback. Never stack multiple questions before producing anything.

## Workflow

### Step 1: Prepare the data

Process per data-source mode — see `references/data-modes.md` (Excel cleaning rules, research provenance marking, polling footer conventions). The output is always one `data.json` conforming to the data contract (`references/data-contract.md`).

Volume discipline: aggregate before embedding more than ~2000 rows (downsample by time grain, Top N + "Other"). Never make the browser render a raw large table.

### Step 2: Choose layout and widgets

Read `references/layout.md`: the 12-column bento skeleton, the 1440×900 height budget, three density tiers, and widget selection per scenario. Widget HTML/SVG templates live in `references/widgets.md`.

### Step 3: Render

Two tiers — see `references/charts.md`:

- **ECharts tier (default)** for anything interactive (tooltips, linking, brush) or structurally complex (sankey/funnel/candlestick/map/calendar). Use `scripts/assemble.mjs` to inject the local ECharts build, data, and config into the template — **never let a CDN tag into the output, and never type library code into the HTML by hand.** If `assets/vendor/echarts.min.js` is missing, get the user's consent, then run `scripts/fetch-echarts.mjs` once.
- **SVG/CSS zero-dependency tier** for fully static report pages or when the user wants minimal size. Note: even in the ECharts tier, **KPI cards, sparklines, progress bars and rings are always plain HTML/CSS/SVG** — an ECharts instance per small card is waste.

Cross-chart interactions (linked hover, brush sync, click-to-filter) and the date-range picker must use the prebuilt patterns in `references/interactions.md`. Improvised event-wiring is the #1 source of broken output; the patterns are verified.

### Step 4: Apply a style

Full tokens for the 10 presets are in `assets/themes/tokens.json`; usage rules, semantic-color discipline, and brand-color injection are in `references/themes.md`. Three rules to internalize now:

1. **Semantic color follows metric direction, not sign**: churn going *down* is green; P99 going *up* is bad-colored; average order value moving either way is neutral gray. Judge good/bad/neutral for every delta.
2. Status colors (good/warn/bad) and chart series colors are two separate systems. Never mix them.
3. All numbers get `font-variant-numeric: tabular-nums`.

### Step 5: Self-check (not optional)

Go through `references/qa-checklist.md` item by item. Key areas: fixed height budgets sum exactly; table rows × row height fit their tile; every number agrees across KPI/chart/copy; semantic color direction; long-text truncation. If a browser tool is available, screenshot once before delivering; if not, say so at handoff.

## Output conventions

- Name the file `<topic>-dashboard.html` (e.g. `sales-dashboard.html`), never `output.html`/`index.html`.
- The footer always carries a provenance line: data source + updated-at. Research mode adds a sources section and ◆ estimate markers; polling mode adds `POLL interval · LAST · NEXT`.
- At handoff, one or two sentences: which style, which data mode, how to restyle/refresh.

## Reference index

| File | When to read |
|---|---|
| `references/data-modes.md` | Step 1, before touching any data source |
| `references/data-contract.md` | When emitting data.json; mandatory for polling mode |
| `references/layout.md` | Step 2, before laying anything out |
| `references/widgets.md` | While building sections, as a template lookup |
| `references/charts.md` | Step 3, before writing chart code |
| `references/interactions.md` | Whenever any interaction/linking/date picker is needed |
| `references/themes.md` | Step 4; mandatory for new palettes or brand injection |
| `references/qa-checklist.md` | Before delivery |

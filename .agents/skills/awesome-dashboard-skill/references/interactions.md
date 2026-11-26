# Interactions: prebuilt patterns

Interaction code is where improvisation breaks things — ad-hoc event wiring produces unstable, unverifiable output. Each pattern below has a fixed wiring method; select by the `linkGroups` declaration.

## Pattern 1: linked hover

For charts in the same linkGroup (shared dimension):

- Identical category axis (both monthly/daily): `echarts.connect([chartA, chartB])` — one line; tooltips and highlights sync automatically.
- Different but mappable dimensions: source chart `on('updateAxisPointer')` → target `dispatchAction({type:'showTip', seriesIndex, dataIndex})`.

## Pattern 2: time-brush sync

The hero chart enables `dataZoom` (slider or inside); listen for `datazoom` → read `startValue/endValue` → slice every linked section's data to the range → `setOption`. KPI cards recompute and update their DOM in the same pass.

## Pattern 3: click-to-filter

Clicking a category mark (bar/pie slice) sets a global filter → other sections re-render filtered. **Mandatory companion**: a visible filter chip appears at the top — `Filter: Beauty ✕` — and clicking ✕ restores the full view. Click-filtering without visible filter state is a disaster (users forget they filtered).

## Pattern 4: date-range picker

Standard header-right control, two states:

- **Collapsed**: calendar icon + `2026/08/01 – 08/31 ▾` pill (tabular numerals).
- **Expanded**: an absolutely positioned popover (z-index above tiles, strong shadow): left column of presets (last 7 days / last 30 / this month / last month / this quarter / this year, current highlighted), two mini month-calendars (Monday-first 7-column grid; in-range days lightly tinted, endpoints solid accent), bottom-right Cancel / Apply. **Lay the popover out as a vertical flex (content row + button row) — never absolutely position the buttons** (they collide with the calendar's 6th week).
- Apply = slice data to range (same as Pattern 2) + update the collapsed label. Preset clicks apply immediately.
- First-weekday math (Monday-first leading blanks): `(new Date(y, m-1, 1).getDay() + 6) % 7`.

## Pattern 5: range segmented control

`30D | 90D | YTD` pills, coexisting with the picker (picker = precise, segments = quick). Switching = Pattern 2 with a preset range.

## Restraint list

Allowed: the five patterns above + tooltips + table sorting.
Forbidden: fake real-time animations, drill-downs deeper than one level, drag-to-rearrange layouts, anything requiring a backend. A single file's boundary is the data already in browser memory.

## Static mode (SVG tier)

No runtime linking in the SVG tier. Compensate with richer direct labeling (each section states its key conclusion on the chart) and draw the date control in its collapsed state only.

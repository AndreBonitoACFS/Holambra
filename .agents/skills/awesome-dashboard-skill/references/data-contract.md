# The data contract

Data/rendering separation is this skill's foundation: **data exists in exactly one JSON block; rendering code reads the schema and nothing else.** Restyling = swap CSS/theme only. Refreshing = swap the JSON block only.

## Shape in HTML

```html
<script id="dashboard-data" type="application/json">
{ ...schema below... }
</script>
```

The render script boots with `JSON.parse(document.getElementById('dashboard-data').textContent)`. No data literals anywhere in rendering code — thresholds and target-line values come from here too.

## Schema (v1)

```jsonc
{
  "meta": {
    "title": "E-commerce Monthly Report",
    "period": "2026-08",
    "generated_at": "2026-08-31T06:00:00+08:00",
    "source": { "mode": "excel|research|polling", "label": "billing_export.xlsx", "poll_interval": "30s" },
    "theme": "crisp",                    // one of the 10 preset names
    "locale": "zh-CN"
  },
  "kpis": [
    {
      "id": "gmv", "label": "GMV", "value": 38420000, "unit": "万", "display": "¥3,842",
      "delta": { "value": 0.182, "display": "▲ 18.2%", "direction": "up", "sentiment": "good" },
      "spark": [2410, 2680, 3520],        // 8–12 points
      "estimated": false                   // true renders ◆
    }
  ],
  "sections": [
    {
      "id": "trend", "widget": "combo|lines|area|stacked-area|table|rank|funnel|waterfall|ring|matrix|calendar|list|diverge",
      "title": "GMV & Orders", "subtitle": "12 months · ¥10k",
      "span": 6,                           // columns of the 12-col bento
      "data": { /* widget-specific shape, see widgets.md */ }
    }
  ],
  "linkGroups": [                          // interaction declaration: which sections share which dimension
    { "dim": "month", "sections": ["trend", "channel-area"] }
  ],
  "sources": [                             // required in research mode
    { "name": "IEA Global EV Outlook", "type": "official", "date": "2026-08-15" }
  ],
  "footer": "Source: order system · updated 2026-08-31 06:00"
}
```

## Key field semantics

- **`delta.sentiment`** (`good|bad|neutral`) is judged and filled by the *generator*; the render layer only maps it to color. Domain knowledge like "churn going down is good" lives in the data layer. `direction` drives the arrow, `sentiment` drives the color — independent.
- **`display` alongside `value`**: `value` is the raw machine number; `display` is the formatted string with units. Render `display`; sort and compute proportions with `value`.
- **`linkGroups`**: declarative linking. The render layer wires interactions from the declaration (see `interactions.md`); never hard-code chart-to-chart relationships.
- **`estimated`**: the ◆ switch for research mode; available on KPIs and section rows.

## Versioning

Optionally add top-level `"contract": "1"`. Schema changes must be backward-compatible (add fields, never change meaning). Polling mode's `refresh.md` must state which contract version it targets.

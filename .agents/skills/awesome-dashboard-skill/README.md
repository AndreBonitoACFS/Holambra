# awesome-dashboard-skill

The Agent Skill for turning any data — **a spreadsheet, a research topic, or a live feed** — into dense, interactive, single-file HTML dashboards: 10 colorblind-validated themes, 16 pixel-budgeted widgets, 5 linked-interaction patterns, 3 data-source modes, and a QA checklist born from real failures — all pure static HTML/CSS/JS, opens on double-click, no build step, no CDN.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![Agent Skills](https://img.shields.io/badge/Agent%20Skills-compatible-blue)](https://skills.sh) [![Charts: ECharts](https://img.shields.io/badge/Charts-Apache%20ECharts-aa344d)](https://echarts.apache.org/)

**Author:** [Xin](https://github.com/shinwood) · [@shinwood](https://x.com/shinwood) · [shinwood@gmail.com](mailto:shinwood@gmail.com) · **License:** MIT · **[中文文档 →](README.zh-CN.md)**

![Hero — a dense bento dashboard with linked charts and a date-range picker](docs/images/hero.png)

---

## Install (one command)

Works with any [Agent Skills](https://skills.sh)-compatible agent — Claude Code, Codex, Cursor, OpenCode, Windsurf, Gemini CLI, Kimi CLI, WorkBuddy:

```bash
npx skills add shinwood/awesome-dashboard-skill
```

Or install manually for Claude Code:

```bash
git clone https://github.com/shinwood/awesome-dashboard-skill ~/.claude/skills/awesome-dashboard-skill
```

Then just talk to your agent:

> *"Here's my sales xlsx — make me a page my boss can read, dark style."*
> *"Research the 2026 humanoid-robot market and build me a board. Real numbers only."*
> *"Build a server-monitoring template; I'll pipe Prometheus data in hourly — tell me how to refresh it."*

The skill infers the data mode and scenario, asks at most one question (style, with a gallery), ships a draft, then iterates.

---

## What's in the box

| Asset | Count | Where |
|---|---|---|
| Validated style presets (5 light + 5 dark) | **10** | `assets/themes/tokens.json` · `references/themes.md` |
| Widget templates with exact size budgets | **16** | `references/widgets.md` |
| Prebuilt interaction patterns | **5** | `references/interactions.md` |
| Data-source modes | **3** | `references/data-modes.md` |
| Render tiers (ECharts / zero-dep SVG) | **2** | `references/charts.md` |
| QA checklist categories, born from real failures | **5** | `references/qa-checklist.md` |
| Build scripts (assembly + ECharts fetcher) | **2** | `scripts/` |
| Bundled ECharts v5.5.1 (offline, CSP-safe) | 1 MB | `assets/vendor/` |

---

## 10 Themes

Every chart-series palette passed OKLCH lightness/chroma bands and colorblind-separation (CVD ΔE) checks. Brand-color injection is also supported: give the agent your brand hex and it derives a compliant series palette instead of using a preset.

| Light | Dark |
|---|---|
| ![Crisp](docs/images/theme-crisp.png) **Crisp** — neutral SaaS default | ![Terminal](docs/images/theme-terminal.png) **Terminal** — engineering dark |
| ![Journal](docs/images/theme-journal.png) **Journal** — editorial, Economist/FT-inspired | ![Aurora](docs/images/theme-aurora.png) **Aurora** — vivid gradient dark |
| ![Rosé Pine](docs/images/theme-rosepine.png) **Rosé Pine Dawn** — warm low-contrast | ![Cockpit](docs/images/theme-cockpit.png) **Cockpit** — navy command-center, glowing cyan & gold |
| ![Tangerine](docs/images/theme-tangerine.png) **Tangerine** — warm orange, soft borders | ![Supabase](docs/images/theme-supabase.png) **Supabase Green** — console tribute |
| ![Sage](docs/images/theme-sage.png) **Sage** — calm green, ops-friendly | ![Mocha](docs/images/theme-mocha.png) **Catppuccin Mocha** — cozy pastel dark |

## 16 Widgets

KPI card · bar+line combo hero · dual-line comparison · area with event markers · stacked area · compact table (22–26 px rows) · ranking · funnel · waterfall · progress ring · donut (center-total, ≤5 slices) · diverging bars · calendar heatmap · matrix heatmap · signal/alert list · small list — each with an exact span × height budget on the 12-column bento grid, so ~30 metrics fit on one screen **without overflow**. 

## 5 Interactions

1. **Linked hover** — `echarts.connect`, hover one chart and siblings highlight the same x-point
2. **Time-brush sync** — dataZoom on the hero chart re-ranges every linked chart
3. **Click-to-filter** — click a bar/row to filter the board, with visible removable filter chips
4. **Date-range picker** — presets + dual-month calendar, Monday-first, top-right where it belongs
5. **Segmented range control** — 7D / 30D / QTD / YTD one-tap switching

## 3 Data modes

| | Excel / CSV | Agent research | Fixed-source polling |
|---|---|---|---|
| | ![Excel mode](docs/images/mode-excel.png) | ![Research mode](docs/images/mode-research.png) | ![Polling mode](docs/images/mode-polling.png) |
| You give | a spreadsheet | a topic | a data source (API/DB/file) |
| Skill handles | multi-level headers, CJK numeric units (`1.2万` → 12,000), Excel serial dates | multi-source compilation, ◆ estimate markers, sources section — every number traceable | data/render separation, refresh guide, `POLL · LAST · NEXT` footer |

All three feed one **data contract**: a single `<script id="dashboard-data">` JSON block. Swap the theme without touching data; refresh data without touching code.

---

## Project structure

```
awesome-dashboard-skill/
├── SKILL.md                    # workflow: infer → ask once → draft → iterate
├── references/
│   ├── data-modes.md           # Excel cleaning rules / research compilation / polling
│   ├── data-contract.md        # the JSON schema every dashboard embeds
│   ├── layout.md               # 12-col bento grid, height budget, density tiers
│   ├── widgets.md              # 16 widget templates with size budgets
│   ├── charts.md               # ECharts tier + zero-dep SVG tier
│   ├── interactions.md         # 5 prebuilt patterns + restraint list
│   ├── themes.md               # 10 presets, saturation rule, brand injection
│   └── qa-checklist.md         # overflow math, numeric consistency, semantic color
├── assets/
│   ├── gallery.html            # style gallery — all 10 presets as live boards, one page
│   ├── themes/tokens.json      # all 10 themes as machine-readable tokens
│   └── vendor/echarts.min.js   # bundled ECharts 5.5.1 (Apache-2.0)
├── scripts/
│   ├── assemble.mjs            # inlines data + ECharts into the final single file
│   └── fetch-echarts.mjs       # re-download ECharts if vendor file is missing
└── evals/evals.json            # test prompts + assertions used for the benchmark
```

## Philosophy

- **Single file, truly.** No CDN tags that white-screen offline or under strict CSP. ECharts is inlined by a script — never typed by hand, never fetched at runtime.
- **Data is a contract, not decoration.** One JSON block is the single source of truth; sentiment (good/bad) is judged at the data layer, so churn going *down* is painted green.
- **Dense beats pretty-but-empty.** Bento grid, compact rows, exact height budgets. A dashboard's job is information per screen.
- **Color has semantics.** Status colors ≠ series colors; every palette is colorblind-checked; muted themes get re-saturated series variants.
- **Checklists over vibes.** Every QA item traces to a real bug found while building the reference boards.

## Credits & acknowledgements

The style presets adapt or draw inspiration from these projects and communities — thank you:

- **[Apache ECharts](https://echarts.apache.org/)** (Apache-2.0) — the charting engine inlined by the ECharts tier.
- **[Rosé Pine](https://github.com/rose-pine)** (MIT) — the `rosepine` preset uses the Rosé Pine Dawn surface/text tokens; chart series colors are re-saturated same-hue variants.
- **[Catppuccin](https://github.com/catppuccin/catppuccin)** (MIT) — the `mocha` preset uses the Catppuccin Mocha surface/text tokens; chart series colors are re-saturated variants.
- **[Supabase](https://github.com/supabase/design-tokens)** — the `supabase` preset is a tribute to the Supabase console aesthetic and its signature `#3ECF8E` brand green. Not affiliated with or endorsed by Supabase.
- **The Economist / Financial Times** visual language — the `journal` preset's editorial discipline (single red accent, ink-first charts, serif headings) is inspired by their data-journalism style. No affiliation.
- **[shadcn/ui](https://ui.shadcn.com/) ecosystem & [tweakcn](https://tweakcn.com/)** — the `tangerine` preset direction came from the community Tangerine theme presets.
- **[GitHub Primer](https://primer.style/)** (MIT) — early dark-theme iterations were built on Primer's dark palette; its influence remains in the engineering-neutral defaults.
- Palette validation methodology (OKLCH lightness/chroma bands, CVD ΔE separation) follows the approach of Anthropic's dataviz skill.

Preset names reference the aesthetics of these projects as a form of attribution; all tokens were independently assembled and validated, and any errors are ours. If you are a rights holder and would like a preset renamed or changed, please open an issue.

## License

[MIT](LICENSE) — excluding `assets/vendor/echarts.min.js`, which is Apache-2.0, © Apache Software Foundation.

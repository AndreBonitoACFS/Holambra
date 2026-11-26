# The three data-source modes

Every mode ends at the same place: one `data.json` conforming to the data contract (see `data-contract.md`) plus a provenance footer. The modes differ only in how data arrives and how provenance is written.

## Mode A: Excel / CSV import

**Trigger**: the user supplies xlsx/csv/pasted tables, or dictates data directly.

**Cleaning rules** (real-world Excel is messy — process in order):

1. **Read structure before data**: list all sheets, each sheet's used range, and the first 5 rows; identify the actual data region. Never assume row 1 is the header.
2. **Flatten multi-level headers**: merged-cell headers join as `parent_child` (e.g. `2026_Aug`); verify uniqueness after flattening.
3. **Normalize CJK-style numbers**: `1.2万`→`12000`, `3,456.78`→`3456.78`, `1.5亿`→`150000000`, percent strings → decimals. Keep the original unit in field metadata; decide display units at render time. Display units follow the dashboard's language (`meta.locale`), not the source file: an English dashboard shows `1.2M` / `¥38.4M` even if the spreadsheet said `3,842万`; only zh dashboards render 万/亿.
4. **Normalize dates**: `2026/8/1`, `2026-08-01`, `8月1日`, Excel serials (integers around 45000) all become ISO `YYYY-MM-DD`.
5. **Missing and anomalous values**: record blanks as `null`, never 0. Keep obvious anomalies (negative sales, >100% share) but report them to the user at self-check time — never silently "fix" them.

**Footer**: `Source: <filename> · sheet: <name> · imported <timestamp>`.

## Mode B: agent research compilation

**Trigger**: the user asks to "research / investigate topic X and build a dashboard".

This is the skill's signature mode. The core is **credibility design** — AI-compiled numbers must be traceable or nobody will dare cite them:

1. **Multi-source retrieval**: at least 3 source classes (official statistics / research houses / company disclosures / media). Record the origin and date of every key number.
2. **Estimate marking**: any number that is not a direct quote (derived, midpoint-of-range, unit-converted) gets a `◆` superscript, with "◆ = estimated" noted in the footer.
3. **Sources section**: the board carries an "Information sources" section (compact single-line list: name + type + date); put the source count in its title (e.g. "5 sources · fully traceable").
4. **Conflict handling**: when sources disagree, use the most authoritative figure as the headline and turn the disagreement into an "institution comparison" table section — the disagreement itself is information.
5. **Footer**: `Compiled by AI on <date> · all figures sourced · ◆ = estimated`.

## Mode C: fixed-source polling

**Trigger**: the user mentions "refreshes daily / API / database / monitoring".

The deliverable is a **template + refresh guide** pair:

1. In the HTML, data exists *only* in the `<script id="dashboard-data">` block (the contract's separation rule is a hard requirement in this mode).
2. Ship a `refresh.md` alongside: the data schema, where each field comes from, and how to regenerate by swapping only `--data` in `scripts/assemble.mjs`.
3. Paired with a scheduler (cron / Claude Code scheduled task) this becomes a polling board.
4. **Footer**: `SOURCE: <name> · POLL <interval> · LAST <ts> · NEXT <ts>` — freshness at a glance.

## Universal discipline

- Over ~2000 rows or 200KB of embedded data: aggregate first (time downsampling, Top N + "Other") and state the aggregation in the handoff — silent truncation reads as "this is everything" when it isn't.
- Each fact has exactly one source field; KPI cards, chart labels and copy all reference that field, so the three can never disagree.

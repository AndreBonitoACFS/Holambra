# The style system

Full tokens for all 10 presets live in `../assets/themes/tokens.json`. Each preset defines: page/card/border/radius/shadow, three text levels, accent, chart colors (barFill/barHi/lineColor/cat[4]/otherGray/heat), semantic colors (good/bad/warn/neutral), gridline, and segmented-control styles.

## The 10 presets at a glance

| Name | Mode | Character | Natural fit |
|---|---|---|---|
| crisp | light | crisp business blue, Stripe-admin feel | default, SaaS, business |
| journal | light | newspaper editorial: warm paper + Economist red, serif headings | research, data journalism |
| rosepine | light | Rosé Pine Dawn: cream paper, purple-gray ink, pine blue | editor aesthetics, investment |
| tangerine | light | warm orange on stone neutrals | growth, e-commerce, fitness |
| sage | light | earth tones: sage ground + forest green / terracotta | ESG, nature, research |
| terminal | dark | CRT: pure black + phosphor green + amber, all monospace | monitoring, hacker culture |
| aurora | dark | purple-blue gradient + glassmorphism cards + glow | launch pages, personal show-off |
| cockpit | dark | cyan-gold command center: navy gradient, glowing cyan borders, gold lines | big screens, ops centers, markets |
| supabase | dark | near-black + brand green #3ECF8E, dev-tool feel | monitoring, DevTools |
| mocha | dark | Catppuccin Mocha creamy pastels | personal, homelab |

## Usage rules

1. **One preset per board.** Mixing themes across sections is the most recognizable AI tell.
2. Use tokens verbatim. If the user wants tweaks, edit a copy of tokens.json — never hard-code colors in components.
3. Chart series colors (`cat[]`) are assigned to series in array order, fixed — **never cycled, never re-sorted by rank**. Surviving series must keep their colors after filtering. Series 5+ fold into "Other" (`otherGray`).

## Semantic color discipline (the most common failure)

- `good/bad/warn` are **status colors**: deltas, alert dots, status badges only. **Never** use them as an Nth chart series color.
- Delta color follows whether the *direction is good for the metric*, not whether it went up: churn ↓ = good, return-rate ↑ = bad, average order value either way = neutral gray. Judge sentiment at data-generation time (see data-contract.md).
- The `journal` theme is a deliberate exception: one accent (red) for the whole page; "good" is expressed in ink. Use its tokens as-is — do not "fix" it.
- Red/green diverging encodings are reserved for quantities with true positive/negative semantics (excess return, style exposure). Ordinary heatmaps use one hue with opacity steps.

## The saturation rule for muted palettes (hard-won lesson)

Muted "premium" palettes (Nord / Catppuccin / Rosé Pine) fail chart duty if you use their canonical values as series colors — they sit **below the chroma floor** (OKLCH C < 0.1), read as gray, and become mutually indistinguishable. The rule:

- **Shell uses canonical values**: background, cards, text, borders keep the original tokens — that's where the character lives;
- **Series colors use saturated same-hue variants**: keep the hue, raise chroma to C ≥ 0.1, bring lightness into the valid band (light surface: L 0.43–0.77; dark surface: L 0.48–0.67).

The `cat[]` values in tokens.json are already the processed, fully validated variants. Use them directly.

## New palettes / brand-color injection

When the user supplies a brand color: start from crisp (light) or supabase (dark) as the skeleton, replace accent/barHi/heat with the brand color, and generate a 4-color `cat[]` by rotating hue around it. **Validation is mandatory**: if the dataviz skill's `scripts/validate_palette.js` is available on this machine, run `node validate_palette.js "#hex,#hex,#hex,#hex" --mode light|dark` until everything passes. If it isn't, check the L/C bands above by hand, avoid colorblind-confusable adjacent pairs (red↔green, pink↔teal), and say at handoff that the palette was not script-validated. Common fixes: too light → lower L; reads gray → raise C; confusable neighbors → reorder or separate by lightness.

## Per-theme differentiators (beyond color swaps)

- terminal: all monospace, zero radius, 1px phosphor borders; funnels/bars get a character-block texture;
- aurora: cards use `backdrop-filter:blur(16px)` + translucent white + 1px highlight border; lines get a `drop-shadow` glow;
- cockpit: cards carry `inset 0 0 16px rgba(0,212,255,.06)` inner glow; monospace numerals;
- journal: no card fills — sections separate with a 2px ink top rule; serif headings (Georgia/Noto Serif SC); a red kicker block at the page head;
- brutal variant (optional): any light preset can stack "2px dark borders + `4px 4px 0` hard shadow + solid-black active chips" to become neo-brutalist. Off by default.

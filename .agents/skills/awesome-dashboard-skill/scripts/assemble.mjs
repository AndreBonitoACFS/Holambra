#!/usr/bin/env node
// Assemble template + data + chart config + local ECharts into a single-file dashboard.
// Usage:
//   node assemble.mjs --template page.html --data data.json --config config.js \
//        [--echarts assets/vendor/echarts.min.js] --out sales-dashboard.html
//
// Template placeholders (each appears exactly once):
//   <!--DASHBOARD_DATA-->    → <script id="dashboard-data" type="application/json">…</script>
//   <!--DASHBOARD_ECHARTS--> → <script>…echarts source…</script> (empty when --echarts omitted: SVG tier)
//   <!--DASHBOARD_CONFIG-->  → <script>…config.js contents…</script>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

function arg(name) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 ? process.argv[i + 1] : undefined;
}
function die(msg) { console.error('assemble: ' + msg); process.exit(1); }

const tplPath = arg('template') ?? die('missing --template');
const dataPath = arg('data') ?? die('missing --data');
const cfgPath = arg('config') ?? die('missing --config');
const echartsPath = arg('echarts');
const outPath = arg('out') ?? die('missing --out (name it <topic>-dashboard.html)');

if (/^(output|index|dashboard|main|page)\.html$/i.test(outPath.split(/[\\/]/).pop()))
  die('output name too generic — use <topic>-dashboard.html (e.g. sales-dashboard.html)');

for (const p of [tplPath, dataPath, cfgPath]) if (!existsSync(p)) die('file not found: ' + p);

let tpl = readFileSync(tplPath, 'utf8');
const dataRaw = readFileSync(dataPath, 'utf8');
try { JSON.parse(dataRaw); } catch (e) { die('data.json is not valid JSON: ' + e.message); }
const cfg = readFileSync(cfgPath, 'utf8');

// "</script" inside JSON would close the tag early — escape it
const dataSafe = dataRaw.replace(/<\/(script)/gi, '<\\/$1');

const blocks = {
  DASHBOARD_DATA: `<script id="dashboard-data" type="application/json">\n${dataSafe}\n</script>`,
  DASHBOARD_ECHARTS: '',
  DASHBOARD_CONFIG: `<script>\n${cfg}\n</script>`,
};
if (echartsPath) {
  if (!existsSync(echartsPath)) die('echarts file not found: ' + echartsPath + ' (run fetch-echarts.mjs first)');
  blocks.DASHBOARD_ECHARTS = `<script>\n${readFileSync(echartsPath, 'utf8')}\n</script>`;
}

for (const [key, val] of Object.entries(blocks)) {
  const ph = `<!--${key}-->`;
  const n = tpl.split(ph).length - 1;
  if (key !== 'DASHBOARD_ECHARTS' && n !== 1) die(`template must contain ${ph} exactly once (found ${n})`);
  tpl = tpl.replace(ph, () => val); // function form avoids $-substitution pitfalls
}

if (/\bsrc\s*=\s*["']https?:\/\//i.test(tpl))
  die('output contains an external <script src> — violates the single-file rule; inline it');

writeFileSync(outPath, tpl);
const kb = Math.round(Buffer.byteLength(tpl) / 1024);
console.log(`ok: ${outPath} (${kb} KB${echartsPath ? ', ECharts inlined' : ', zero-dependency tier'})`);
if (kb > 5 * 1024) console.warn('warn: over 5MB — aggregate the data or use a slimmer ECharts build');

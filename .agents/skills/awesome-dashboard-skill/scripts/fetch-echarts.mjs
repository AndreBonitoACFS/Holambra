#!/usr/bin/env node
// One-time download of the ECharts minified build into assets/vendor/echarts.min.js (Apache-2.0).
// Network is used only at build time; the generated dashboards never phone home.
// Get the user's consent before running (downloads ~1MB).
// Usage: node fetch-echarts.mjs [version, default 5.5.1]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ver = process.argv[2] ?? '5.5.1';
const url = `https://registry.npmmirror.com/echarts/${ver}/files/dist/echarts.min.js`;
const fallback = `https://cdn.jsdelivr.net/npm/echarts@${ver}/dist/echarts.min.js`;
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'vendor');
const outFile = join(outDir, 'echarts.min.js');

async function get(u) {
  const res = await fetch(u);
  if (!res.ok) throw new Error(`${u} → HTTP ${res.status}`);
  return await res.text();
}

let src;
try { src = await get(url); }
catch (e) { console.error(`primary source failed (${e.message}), trying fallback…`); src = await get(fallback); }

if (!/apache/i.test(src.slice(0, 2000)) && !/echarts/i.test(src.slice(0, 2000)))
  throw new Error('downloaded content does not look like an ECharts build — aborted');

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, src);
console.log(`ok: ${outFile} (${Math.round(Buffer.byteLength(src) / 1024)} KB, v${ver})`);

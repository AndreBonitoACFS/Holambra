// Etapa 5 · comparação lado a lado: recorta cada bloco da Nassau e a seção correspondente da Holambra (versão moderna).
// Valores, tabelas e gráficos da Nassau saem borrados (dados de outro cliente): a comparação é só de leiaute.
// Tudo fica local em comparacao/ (capturas com dados reais; não publicar).  Uso: node comparacao/capturar.mjs
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(AQUI, '..');
const ler = (f) => JSON.parse(readFileSync(path.join(PROJ, f), 'utf8'));
const nassau = ler('estilo-nassau/estrutura-nassau.json');
const ref = ler('estilo-nassau/paridade-nassau.json');
const cfg = ler('estilo-nassau/dashboard.config.json');
const URL_N = pathToFileURL(path.resolve(PROJ, '../Dashboard - Projeções Nassau.html')).href;
const URL_H = pathToFileURL(path.join(PROJ, 'dist/holambra-estilo-nassau-moderno.html')).href;
const SAIDA = path.join(AQUI, 'capturas');
mkdirSync(SAIDA, { recursive: true });

const BORRAR = `.kpi-value,.kpi-sub,.kpi-card small,table.dash tbody,table.dash tfoot,canvas,.sankey-legend,.municipio-highlight,
  .municipio-card strong,.cfop-share{filter:blur(7px)!important}`;
// Blocos sem canvas/tabela próprios: elementos extras que delimitam o recorte.
const EXTRAS = {
  'atual/kpis': '#panel-atual > .kpi-row',
  'atual/beneficios': '#beneficios-module-atual',
  'projecoes/kpis': '#proj-content > .kpi-row',
  'projecoes/auditoria': 'details.cfop-audit-card',
  'projecoes/beneficios': '#proj-content > .section-hdr',
};

async function caixa(page, seletores, pecas) {
  return page.evaluate(([sel, ids]) => {
    const els = [...(sel ? document.querySelectorAll(sel) : []),
      ...ids.map((id) => document.getElementById(id)?.closest('.chart-card, .chart-full, details') || document.getElementById(id))];
    const rs = els.filter(Boolean).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (!rs.length) return null;
    const y = Math.min(...rs.map((r) => r.top)) + scrollY - 8;
    const x = Math.max(0, Math.min(...rs.map((r) => r.left)) - 8);
    return { x, y, width: Math.max(...rs.map((r) => r.right)) - x + 8, height: Math.max(...rs.map((r) => r.bottom)) + scrollY - y + 8 };
  }, [seletores, pecas]);
}

async function rolarTudo(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
}

const nav = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
const linhas = [];

// ---- Nassau
const pn = await ctx.newPage();
await pn.goto(URL_N, { waitUntil: 'load' });
await pn.waitForTimeout(2500);
await pn.addStyleTag({ content: BORRAR });
for (const aba of nassau.abas) {
  if (aba.id === 'projecoes') {
    await pn.click('#tab-btn-proj');
    const ult = await pn.locator('#filter-ano-base-proj option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean).at(-1));
    await pn.selectOption('#filter-ano-base-proj', ult);
    await pn.waitForTimeout(2500);
  }
  await pn.screenshot({ path: path.join(SAIDA, `${aba.id}-nassau-inteira.png`), fullPage: true });
  for (const b of aba.blocos) {
    const r = await caixa(pn, EXTRAS[`${aba.id}/${b.id}`], b.pecas);
    const arq = `${aba.id}-${b.id}-nassau.png`;
    if (r) await pn.screenshot({ path: path.join(SAIDA, arq), fullPage: true, clip: r });
    linhas.push({ aba: aba.id, bloco: b.id, titulos: b.titulos, contagem: b, nassau: r ? arq : null });
  }
}

// ---- Holambra (moderna)
const ph = await ctx.newPage();
for (const aba of nassau.abas) {
  const area = cfg.areas.find((a) => a.id === aba.id);
  await ph.goto(`${URL_H}#a=${aba.id}${area.portao ? `&p.${aba.id}=1` : ''}`);
  await ph.locator('html[data-pronto="1"]').waitFor();
  await rolarTudo(ph);
  await ph.screenshot({ path: path.join(SAIDA, `${aba.id}-holambra-inteira.png`), fullPage: true });
  for (const s of area.secoes) {
    const r = await caixa(ph, `[data-secao="${s.id}"]`, []);
    const arq = `${aba.id}-${ref[aba.id][s.id]}-holambra.png`;
    if (r) await ph.screenshot({ path: path.join(SAIDA, arq), fullPage: true, clip: r });
    const l = linhas.find((x) => x.aba === aba.id && x.bloco === ref[aba.id][s.id]);
    Object.assign(l, {
      secao: s.id, titulo: s.titulo, holambra: r ? arq : null,
      quadros: s.componentes.length, avisos: s.componentes.filter((c) => c.tipo === 'Aviso').length,
    });
  }
}
await nav.close();

writeFileSync(path.join(AQUI, 'capturas.json'), JSON.stringify(linhas, null, 2) + '\n');
console.log(linhas.map((l) => `${l.aba}/${l.bloco}: nassau=${l.nassau ? 'ok' : 'oculto'} holambra=${l.holambra ? 'ok' : 'FALTA'} (${l.quadros} quadros, ${l.avisos} avisos)`).join('\n'));

// ---- Página local de comparação (abre direto do disco; imagens relativas)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ABAS = { atual: 'Cenário Atual', projecoes: 'Projeções' };
const situacao = (l) => (l.avisos === l.quadros ? ['aviso', 'Só aviso (sem dado na fonte)']
  : l.avisos ? ['parcial', `Dado + ${l.avisos} aviso(s)`] : ['ok', 'Com dado']);
const corpo = nassau.abas.map((aba) => `
  <h2>${ABAS[aba.id]}${aba.portao ? ' <small>· portão (ano-base na Nassau, cenário na Holambra)</small>' : ''}</h2>
  ${linhas.filter((l) => l.aba === aba.id).map((l, i) => {
    const [cls, txt] = situacao(l);
    const c = l.contagem;
    return `<section>
    <header><span class="n">${i + 1}</span><b>${esc(l.titulo)}</b><span class="tag ${cls}">${txt}</span>
      <span class="meta">Nassau: ${c.kpis} KPIs · ${c.graficos} gráficos · ${c.tabelas} tabelas — Holambra: ${l.quadros} quadros</span></header>
    <div class="par">
      <figure><figcaption>Nassau · ${esc(c.titulos[0] || l.bloco)}</figcaption>${l.nassau ? `<img loading="lazy" src="capturas/${l.nassau}">` : '<p>Oculto no filtro padrão</p>'}</figure>
      <figure><figcaption>Holambra (moderna) · seção ${esc(l.secao)}</figcaption>${l.holambra ? `<img loading="lazy" src="capturas/${l.holambra}">` : '<p>—</p>'}</figure>
    </div></section>`;
  }).join('')}`).join('');
writeFileSync(path.join(AQUI, 'comparacao.html'), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Nassau × Holambra</title><style>
:root{--bg:#f3f5f8;--card:#fff;--ink:#14202e;--mut:#5b6b7d;--line:#dde3ea}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,sans-serif;padding:24px 16px}
h1{margin:0 0 4px}h2{margin:32px 0 12px;border-bottom:2px solid #c99a4a;padding-bottom:4px}h2 small{font-weight:400;color:var(--mut)}
.intro{color:var(--mut);max-width:900px}
section{background:var(--card);border:1px solid var(--line);border-radius:10px;margin:0 0 16px;padding:12px}
header{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.n{background:#071f3a;color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font-size:12px}
.meta{color:var(--mut);font-size:12px;margin-left:auto}
.tag{font-size:12px;padding:2px 8px;border-radius:99px}.ok{background:#dff3e6;color:#17603a}.parcial{background:#fdf1d8;color:#7a5410}.aviso{background:#e9edf2;color:#44546a}
.par{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
figure{margin:0;max-height:900px;overflow:auto;border:1px solid var(--line);border-radius:6px}
figcaption{position:sticky;top:0;background:#071f3a;color:#fff;font-size:12px;padding:4px 8px}
img{width:100%;display:block}
@media (max-width:900px){.par{grid-template-columns:1fr}}
</style></head><body>
<h1>Nassau × Holambra · comparação de leiaute</h1>
<p class="intro">Cada linha é um bloco da Nassau ao lado da seção correspondente da Holambra (versão moderna), na mesma ordem.
Valores, tabelas e gráficos da Nassau estão borrados: só a estrutura importa aqui. <b>Uso local</b>: as capturas da Holambra têm dados reais.
Gerado por <code>node comparacao/capturar.mjs</code>.</p>
${corpo}</body></html>
`);
console.log('comparacao.html gravada');

// Mede o runtime da bateria Nassau no Edge, offline: abertura, troca de filtro e de área.
// Executado a partir da pasta da engine (para achar o Playwright). Imprime uma linha JSON só com tempos e contagens.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

const html = process.argv[2];
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
const erros = [];
const rede = [];
pg.on('pageerror', (e) => erros.push(String(e).slice(0, 200)));
pg.on('console', (m) => m.type() === 'error' && erros.push(m.text().slice(0, 200)));
pg.on('request', (r) => !/^(file|data|blob):/.test(r.url()) && rede.push(r.url()));

const pronto = () => pg.waitForFunction(() => document.documentElement.dataset.pronto, null, { timeout: 30000 });
let t = Date.now();
await pg.goto(pathToFileURL(html).href);
await pronto();
const abertura = Date.now() - t;
const cards = await pg.locator('[data-comp]').count();
const graficos = await pg.locator('[data-comp] .chart svg').count();

const sel = pg.locator('select[data-filtro="tipo"]');
t = Date.now();
await sel.selectOption('Saída');
await pg.waitForFunction(() => document.querySelector('select[data-filtro="tipo"]').value === 'Saída');
await pg.waitForTimeout(50);
const filtro = Date.now() - t;

t = Date.now();
await pg.locator('button, a', { hasText: 'Projeções' }).first().click();
await pg.waitForFunction(() => location.hash.includes('a=proj'));
await pg.waitForTimeout(50);
const area = Date.now() - t;
const cardsProj = await pg.locator('[data-comp]').count();
const memMB = await pg.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null));

console.log(JSON.stringify({ abertura_ms: abertura, troca_filtro_ms: filtro, troca_area_ms: area, cards_area1: cards, graficos_svg_area1: graficos,
  cards_area2: cardsProj, heap_mb: memMB, erros, rede }));
await b.close();

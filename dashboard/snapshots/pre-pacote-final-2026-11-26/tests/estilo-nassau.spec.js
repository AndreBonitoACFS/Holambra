// E2E da Holambra no leiaute da Nassau (dist/holambra-estilo-nassau.html).
// Estrutura vem da config gerada; valores esperados vêm dos CSVs do pacote, nunca digitados.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PROJ, URL_NASSAU, URL_NASSAU_MODERNO, lerCSV, fmt, num, kpi, abrir } from './apoio.js';

const cfg = JSON.parse(readFileSync(path.join(PROJ, 'estilo-nassau/dashboard.config.json'), 'utf8'));
const hist = lerCSV('historico_2025.csv');
const somavel = (fluxo) =>
  hist.find((r) => r.escopo_id === 'Consolidado' && r.fluxo === fluxo && r.familia === 'Todas' && r.base === 'somavel');

for (const area of cfg.areas) {
  test(`aba ${area.id}: abre sem erros nem rede, todas as seções e quadros na ordem da config`, async ({ page }) => {
    const { erros, rede } = await abrir(page, `#a=${area.id}`, URL_NASSAU);
    if (area.portao) {
      await expect(page.locator(`[data-portao="${area.id}"]`)).toBeVisible();
      await expect(page.locator('#area [data-comp]')).toHaveCount(0);
      await page.getByRole('button', { name: area.portao.botao }).click();
      await expect(page).toHaveURL(new RegExp(`p[.]${area.id}=1`));
    }
    const esperados = area.secoes.flatMap((s) => s.componentes.map((c) => c.id));
    await expect(page.locator('#area [data-comp]')).toHaveCount(esperados.length);
    expect(await page.locator('#area [data-comp]').evaluateAll((els) => els.map((e) => e.dataset.comp))).toEqual(esperados);
    for (const c of area.secoes.flatMap((s) => s.componentes).filter((c) => c.tipo === 'Aviso')) {
      const card = page.locator(`[data-comp="${c.id}"]`);
      await expect(card.locator(`[data-estado="${c.situacao === 'pendente' ? 'PENDENTE' : 'SEM_DADO'}"]`)).toBeVisible();
      await expect(card).toContainText(c.motivo);
      await expect(card.locator('button', { hasText: 'CSV' })).toHaveCount(0);
    }
    expect(erros).toEqual([]);
    expect(rede).toEqual([]);
  });
}

test('Cenário Atual: KPIs de entrada e saída lado a lado, iguais à linha Consolidado/Todas da fonte', async ({ page }) => {
  await abrir(page, '#a=atual', URL_NASSAU);
  await expect(kpi(page, 'n-k-ent-valor', 'h_valor_som')).toHaveText(fmt(num(somavel('Entrada').valor), 'BRL'));
  await expect(kpi(page, 'n-k-sai-valor', 'h_valor_som')).toHaveText(fmt(num(somavel('Saída').valor), 'BRL'));
  await expect(kpi(page, 'n-k-sai-trib', 'h_pis')).toHaveText(fmt(num(somavel('Saída').pis), 'BRL'));
});

test('Projeções: portão mostra a seleção atual e reabre liberado pelo link', async ({ page }) => {
  const area = cfg.areas.find((a) => a.portao);
  await abrir(page, `#a=${area.id}`, URL_NASSAU);
  const portao = page.locator(`[data-portao="${area.id}"]`);
  await page.locator('select[data-filtro="politica"]').selectOption('IBS e CBS por fora');
  await expect(portao).toContainText('IBS e CBS por fora');
  await page.getByRole('button', { name: area.portao.botao }).click();
  await expect(page.locator('[data-comp="n-p-kpi"]')).toBeVisible();
  const url = page.url();
  await page.goto('about:blank');
  await page.goto(url);
  await expect(page.locator('[data-comp="n-p-kpi"]')).toBeVisible();
  await expect(portao).toHaveCount(0);
});

test('A8: rosca do Top 10, busca e soma das linhas exibidas iguais à fonte', async ({ page }) => {
  await abrir(page, '#a=atual', URL_NASSAU);
  const f = Object.fromEntries(cfg.filtros.map((x) => [x.id, x.padrao]));
  const top = lerCSV('rankings_top10_2025.csv').filter((r) => r.tipo === 'cfop' && r.escopo_id === f.escopo && r.fluxo === f.fluxo
    && r.familia === f.familia_rk && r.natureza === f.natureza);
  expect(top.length).toBeGreaterThan(0);
  await expect(page.locator('[data-comp="n-cfop-rosca"] svg path').first()).toBeVisible();
  const tab = page.locator('[data-comp="n-rk-cfop-tab"]');
  const soma = top.reduce((s, r) => s + num(r.valor_documental), 0);
  await expect(tab.locator('.tabulator-calcs-bottom [tabulator-field="rk_valor_fatia"]')).toHaveText(fmt(soma, 'BRL'));
  await tab.locator('input[type="search"]').fill(top[0].codigo);
  await expect(tab.locator('.tabulator-row:not(.tabulator-calcs)')).toHaveCount(top.filter((r) => r.codigo.includes(top[0].codigo) || (r.descricao || '').includes(top[0].codigo)).length);
  await expect(page.locator('[data-comp="n-a4-fluxo"] .card-foot')).toContainText('sem total no centro');
});

test('versão moderna: mesmas abas e quadros, KPI igual à fonte, modo claro e índice sem sobrepor os botões', async ({ page }) => {
  const { erros, rede } = await abrir(page, '#a=atual', URL_NASSAU_MODERNO);
  await expect(kpi(page, 'n-k-ent-valor', 'h_valor_som')).toHaveText(fmt(num(somavel('Entrada').valor), 'BRL'));
  for (const area of cfg.areas) {
    await page.goto(`${URL_NASSAU_MODERNO}#a=${area.id}${area.portao ? `&p.${area.id}=1` : ''}`);
    await expect(page.locator('#area [data-comp]')).toHaveCount(area.secoes.flatMap((s) => s.componentes).length);
    const caixas = await page.evaluate(() => {
      const ol = document.querySelector('.indice ol')?.getBoundingClientRect();
      const ac = document.querySelector('.topo-acoes')?.getBoundingClientRect();
      return ol && ac ? [ol.bottom, ac.top] : null;
    });
    if (caixas) expect(caixas[0]).toBeLessThanOrEqual(caixas[1]);
  }
  await page.getByRole('button', { name: /Modo claro/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
  expect(erros).toEqual([]);
  expect(rede).toEqual([]);
});

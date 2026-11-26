// E2E da Holambra · área 1 (Visão geral), sobre o pacote v2 real.
// Esperados lidos do CSV de origem (oráculo) e formatados pela engine — nunca digitados.
// Não imprimir valores: as asserções comparam sem registrar o conteúdo em log.
import { test, expect } from '@playwright/test';
import { lerCSV, fmt, INDISPONIVEL, num, kpi, filtro, abrir } from './apoio.js';

const escopos = lerCSV('escopos.csv');
const cenarios = lerCSV('cenarios.csv');
const hist = lerCSV('historico_2025.csv');
const f25 = lerCSV('fechamento_2025.csv');
const proj = lerCSV('fechamento_2027_2033.csv');
const brl = (v) => (v === null || v === undefined ? INDISPONIVEL : fmt(num(v), 'BRL'));

// Uma unidade qualquer (primeira na ordem da fonte, fora o Consolidado) — sem CNPJ escrito no teste.
const UNIDADE = escopos.filter((e) => e.escopo_id !== 'Consolidado').sort((a, b) => num(a.ordem) - num(b.ordem))[0].escopo_id;

const cenario = (opcao, politica, eixo) =>
  cenarios.find((c) => c.opcao === opcao && c.politica === politica && c.eixo_base === eixo).cenario_id;
const linhaProj = (esc, ano, cid) => proj.find((r) => r.escopo_id === esc && r.ano === ano && r.cenario_id === cid);
const linhaHist = (esc, fluxo, fam, base) =>
  hist.find((r) => r.escopo_id === esc && r.fluxo === fluxo && r.familia === fam && r.base === base);

async function conferirProjecao(page, esc, ano, cid) {
  const r = linhaProj(esc, ano, cid);
  expect(r, 'linha da projeção existe na fonte').toBeTruthy();
  await expect(kpi(page, 'p-kpi', 'p_debito')).toHaveText(brl(r.debito_ibscbs));
  await expect(kpi(page, 'p-kpi', 'p_credito')).toHaveText(brl(r.credito_potencial_ibscbs));
  await expect(kpi(page, 'p-kpi', 'p_saldo')).toHaveText(brl(r.saldo_recorte_simulado));
  await expect(kpi(page, 'p-kpi', 'p_integral')).toHaveText(brl(r.integral));
}

async function conferirHistorico(page, esc, fluxo, fam) {
  const s = linhaHist(esc, fluxo, fam, 'somavel');
  const d = linhaHist(esc, fluxo, fam, 'documental');
  if (s) {
    await expect(kpi(page, 'h-kpi-som', 'h_valor_som')).toHaveText(brl(s.valor));
    await expect(kpi(page, 'h-kpi-som', 'h_icms')).toHaveText(brl(s.icms));
    await expect(kpi(page, 'h-kpi-som', 'h_pis')).toHaveText(brl(s.pis));
  } else {
    await expect(page.locator('[data-comp="h-kpi-som"] .empty')).toBeVisible();
  }
  if (d) await expect(kpi(page, 'h-kpi-doc', 'h_valor_doc')).toHaveText(brl(d.valor));
  else await expect(page.locator('[data-comp="h-kpi-doc"] .empty')).toBeVisible();
}

test('estado padrão: Consolidado, 2027, Sem opção, Total preservado, Fora das duas bases — offline e sem erros', async ({ page }) => {
  const { erros, rede } = await abrir(page);
  await expect(filtro(page, 'escopo')).toHaveValue('Consolidado');
  await expect(filtro(page, 'ano')).toHaveValue('2027');
  await expect(filtro(page, 'opcao')).toHaveValue('SEM');
  await expect(filtro(page, 'politica')).toHaveValue('Total preservado');
  await expect(filtro(page, 'eixo')).toHaveValue('Fora das duas bases');
  await expect(filtro(page, 'familia')).toHaveValue('Todas');
  await conferirProjecao(page, 'Consolidado', '2027', cenario('SEM', 'Total preservado', 'Fora das duas bases'));
  await conferirHistorico(page, 'Consolidado', 'Saída', 'Todas');
  expect(erros).toEqual([]);
  expect(rede).toEqual([]);
});

test('carga integral em aberto no histórico e na projeção', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('[data-comp="p-kpi"] [data-estado="CARGA_INTEGRAL_EM_ABERTO"]')).toBeVisible();
  await expect(kpi(page, 'p-kpi', 'p_integral')).toHaveText(INDISPONIVEL);
  const integral = f25.find((r) => r.escopo_id === 'Consolidado' && r.indicador === 'integral');
  expect(integral.estado).toBe('EM_ABERTO');
  const linha = page.locator('[data-comp="ref-tabela"] .tabulator-row', { hasText: 'Carga integral' }).first();
  await expect(linha).toContainText('Em aberto');
});

test('os dois fluxos no histórico', async ({ page }) => {
  await abrir(page);
  for (const fluxo of ['Entrada', 'Saída']) {
    await filtro(page, 'fluxo').selectOption(fluxo);
    await conferirHistorico(page, 'Consolidado', fluxo, 'Todas');
  }
});

test('as duas opções (Sem/Com) e a outra política e eixo na projeção', async ({ page }) => {
  await abrir(page);
  for (const [opcao, politica, eixo] of [
    ['COM', 'Total preservado', 'Fora das duas bases'],
    ['SEM', 'Total preservado', 'Fora das duas bases'],
    ['COM', 'IBS e CBS por fora', 'Dentro das duas bases'],
  ]) {
    await filtro(page, 'opcao').selectOption(opcao);
    await filtro(page, 'politica').selectOption(politica);
    await filtro(page, 'eixo').selectOption(eixo);
    await conferirProjecao(page, 'Consolidado', '2027', cenario(opcao, politica, eixo));
  }
  await filtro(page, 'ano').selectOption('2033');
  await conferirProjecao(page, 'Consolidado', '2033', cenario('COM', 'IBS e CBS por fora', 'Dentro das duas bases'));
});

test('uma unidade: histórico, referências e projeção vêm da linha da unidade', async ({ page }) => {
  await abrir(page);
  await filtro(page, 'escopo').selectOption(UNIDADE);
  await conferirHistorico(page, UNIDADE, 'Saída', 'Todas');
  await conferirProjecao(page, UNIDADE, '2027', cenario('SEM', 'Total preservado', 'Fora das duas bases'));
  const n = f25.filter((r) => r.escopo_id === UNIDADE && r.ano === '2025').length;
  await expect(page.locator('[data-comp="ref-tabela"] .tabulator-row')).toHaveCount(n);
});

test('referências: vazio aparece como indisponível (—) e zero como valor informado', async ({ page }) => {
  await abrir(page);
  const linhas = f25.filter((r) => r.escopo_id === 'Consolidado' && r.unidade === 'BRL');
  const vazia = linhas.find((r) => r.valor === null);
  const zero = linhas.find((r) => r.valor !== null && num(r.valor) === 0);
  if (vazia) {
    await expect(page.locator('[data-comp="ref-tabela"] [tabulator-field="f25_brl"] span[title="Indisponível"]').first()).toBeVisible();
  }
  if (zero) {
    await expect(page.locator('[data-comp="ref-tabela"] [tabulator-field="f25_brl"]', { hasText: fmt(0, 'BRL') }).first()).toBeVisible();
  }
});

test('séries por ano usam as sete linhas da seleção', async ({ page }) => {
  await abrir(page);
  const cid = cenario('SEM', 'Total preservado', 'Fora das duas bases');
  const anos = proj.filter((r) => r.escopo_id === 'Consolidado' && r.cenario_id === cid);
  const linhas = page.locator('[data-comp="p-tabela-tributo"] .tabulator-row');
  await expect(linhas).toHaveCount(anos.length);
  for (const r of anos) {
    const row = linhas.filter({ hasText: r.ano });
    await expect(row.locator('[tabulator-field="p_debito_ibs"]')).toHaveText(fmt(num(r.debito_ibs), 'BRL', { vazio: '—' }));
  }
});

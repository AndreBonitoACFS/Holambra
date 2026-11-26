// E2E da Holambra · área 1 (Visão geral), sobre o pacote final real (esquema 3.0, 26/11/2026).
// Esperados lidos do CSV de origem (oráculo) e formatados pela engine — nunca digitados.
// Não imprimir valores: as asserções comparam sem registrar o conteúdo em log.
import { test, expect } from '@playwright/test';
import { lerCSV, fmt, INDISPONIVEL, num, kpi, filtro, abrir } from './apoio.js';

const escopos = lerCSV('escopos.csv');
const hist = lerCSV('historico_2025.csv');
const f25 = lerCSV('fechamento_2025.csv');
const carga = lerCSV('carga_gerencial_auditada_2027_2033.csv');
const brl = (v) => (v === null || v === undefined ? INDISPONIVEL : fmt(num(v), 'BRL'));

// Uma unidade qualquer (primeira na ordem da fonte, fora o Consolidado) — sem CNPJ escrito no teste.
const UNIDADE = escopos.filter((e) => e.escopo_id !== 'Consolidado').sort((a, b) => num(a.ordem) - num(b.ordem))[0].escopo_id;

const linhaCarga = (esc, ano, opcao) => carga.find((r) => r.escopo_id === esc && r.ano === ano && r.opcao === opcao);
// Percentual = carga ÷ receita líquida da mesma linha (razão de montantes, como na tela).
const pct = (r) => fmt(num(r.carga_liquida_brl) / num(r.receita_liquida_brl), 'fracao');
const linhaHist = (esc, fluxo, fam, base) =>
  hist.find((r) => r.escopo_id === esc && r.fluxo === fluxo && r.familia === fam && r.base === base);

async function conferirProjecao(page, esc, ano, opcao) {
  const r = linhaCarga(esc, ano, opcao);
  expect(r, 'linha da carga auditada existe na fonte').toBeTruthy();
  expect(num(r.carga_fracao)).toBeCloseTo(num(r.carga_liquida_brl) / num(r.receita_liquida_brl), 12);
  await expect(kpi(page, 'c-kpi', 'c_carga')).toHaveText(brl(r.carga_liquida_brl));
  await expect(kpi(page, 'c-kpi', 'c_pct')).toHaveText(pct(r));
  await expect(kpi(page, 'c-kpi', 'c_receita')).toHaveText(brl(r.receita_liquida_brl));
  for (const op of ['SEM', 'COM']) {
    const x = linhaCarga(esc, ano, op);
    await expect(kpi(page, `c-kpi-${op.toLowerCase()}`, 'c_carga')).toHaveText(brl(x.carga_liquida_brl));
    await expect(kpi(page, `c-kpi-${op.toLowerCase()}`, 'c_pct')).toHaveText(pct(x));
  }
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
  await conferirProjecao(page, 'Consolidado', '2027', 'SEM');
  await expect(page.locator('[data-comp="c-kpi"] [data-estado="PROJECAO_GERENCIAL_AUDITADA"]')).toBeVisible();
  await conferirHistorico(page, 'Consolidado', 'Saída', 'Todas');
  expect(erros).toEqual([]);
  expect(rede).toEqual([]);
});

test('carga integral de 2025 segue em aberto nas referências', async ({ page }) => {
  await abrir(page);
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

test('as duas opções da cooperativa e, fora do escopo auditado, o aviso de indisponibilidade', async ({ page }) => {
  await abrir(page);
  for (const opcao of ['COM', 'SEM']) {
    await filtro(page, 'opcao').selectOption(opcao);
    await conferirProjecao(page, 'Consolidado', '2027', opcao);
  }
  await filtro(page, 'ano').selectOption('2033');
  await conferirProjecao(page, 'Consolidado', '2033', 'SEM');
  // A carga auditada só existe em Total preservado + Fora das duas bases: outra combinação não inventa valor.
  expect(carga.every((r) => r.politica === 'Total preservado' && r.base_id === '0')).toBe(true);
  // Na Visão geral, o filtro só oferece a política e o eixo que existem na fonte auditada.
  await expect(filtro(page, 'politica').locator('option')).toHaveText(['Total preservado']);
  await expect(filtro(page, 'eixo').locator('option')).toHaveText(['Fora das duas bases']);
  // Com opção única, não há o que mudar: os campos saem da barra e o valor fica no resumo.
  await expect(filtro(page, 'politica')).toBeHidden();
  await expect(filtro(page, 'eixo')).toBeHidden();
  await expect(page.locator('.filters-resumo')).toContainText('Política de preço: Total preservado');
  // Em Projeções, outra política existe (projeção por família) e os quadros da carga mostram a indisponibilidade.
  await page.goto(page.url().replace(/#.*/, '#a=projecoes'));
  await filtro(page, 'politica').selectOption('IBS e CBS por fora');
  await expect(page.locator('[data-comp="p3-sp-kpi"] .empty')).toContainText('Fora do escopo auditado');
  await expect(page.locator('[data-comp="p3-sp-kpi"] .kpi')).toHaveCount(0);
  await expect(page.locator('[data-comp="p3-fam-tab"]')).toBeVisible();
});

test('Matriz: carga auditada da própria linha (ICMS antes da centralização)', async ({ page }) => {
  await abrir(page);
  const matriz = escopos.find((e) => e.unidade_nome === 'Matriz').escopo_id;
  await filtro(page, 'escopo').selectOption(matriz);
  await conferirProjecao(page, matriz, '2027', 'SEM');
});

test('uma unidade: histórico, referências e projeção vêm da linha da unidade', async ({ page }) => {
  await abrir(page);
  await filtro(page, 'escopo').selectOption(UNIDADE);
  await conferirHistorico(page, UNIDADE, 'Saída', 'Todas');
  await conferirProjecao(page, UNIDADE, '2027', 'SEM');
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

test('consolidado = soma dos 11 CNPJs na carga principal (fonte), e o gráfico anual tem as sete linhas', async ({ page }) => {
  for (const ano of ['2027', '2033']) {
    for (const opcao of ['SEM', 'COM']) {
      const soma = carga.filter((r) => r.escopo_id !== 'Consolidado' && r.ano === ano && r.opcao === opcao)
        .reduce((t, r) => t + num(r.carga_liquida_brl), 0);
      expect(soma).toBeCloseTo(num(linhaCarga('Consolidado', ano, opcao).carga_liquida_brl), 2);
    }
  }
  await abrir(page, '#a=projecoes');
  const linhas = page.locator('[data-comp="p3-legados"] .tabulator-row');
  await expect(linhas).toHaveCount(7);
  for (const r of carga.filter((x) => x.escopo_id === 'Consolidado' && x.opcao === 'SEM')) {
    await expect(linhas.filter({ hasText: r.ano }).locator('[tabulator-field="c_carga"]')).toHaveText(brl(r.carga_liquida_brl));
    await expect(linhas.filter({ hasText: r.ano }).locator('[tabulator-field="c_icms_saldo"]')).toHaveText(brl(r['ICMS saldo']));
  }
});

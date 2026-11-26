// E2E da Holambra · áreas 2 (rankings, ABC, rotas, fretes), 3 (projeções e opção) e 4 (precificação e margem).
// Esperados vêm dos CSVs do pacote (oráculo) e do validacao.json do Caio — nunca digitados, exceto as
// duas margens citadas literalmente no prompt (22,29% e 36,28%), conferidas contra a fonte.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DADOS, lerCSV, fmt, INDISPONIVEL, num, kpi, filtro, abrir } from './apoio.js';

const escopos = lerCSV('escopos.csv').sort((a, b) => num(a.ordem) - num(b.ordem));
const cenarios = lerCSV('cenarios.csv');
const proj = lerCSV('fechamento_2027_2033.csv');
const c113 = lerCSV('fechamento_coorte_113.csv');
const rkBases = lerCSV('rankings_bases_2025.csv');
const abc = lerCSV('ncm_abc_2025.csv');
const abcCob = lerCSV('ncm_abc_cobertura_2025.csv');
const frCob = lerCSV('fretes_classificacao_cobertura_2025.csv');
const frClass = lerCSV('fretes_classificacao_2025.csv');
const validacao = JSON.parse(readFileSync(path.join(DADOS, '..', 'validacao.json'), 'utf8'));
const cid = (opcao, politica, eixo) => cenarios.find((c) => c.opcao === opcao && c.politica === politica && c.eixo_base === eixo).cenario_id;

const MATRIZ = frCob.find((r) => r.origem_classificacao === 'MATRIZ').escopo_id;
const SO_INDETERMINADOS = frCob.find((r) => r.estado === 'SOMENTE_INDETERMINADOS').escopo_id;
const UNIDADE_ABC = escopos.find((e) => abc.some((r) => r.escopo_id === e.escopo_id)).escopo_id;

// ------------------------------------------------------------------ Área 4 · coorte das 113 vendas

test('coorte 113: estado Por fora de 22,29% (2027) a 36,28% (2033), igual à fonte', async ({ page }) => {
  const { erros, rede } = await abrir(page, '#a=precificacao');
  await filtro(page, 'politica').selectOption('IBS e CBS por fora');
  for (const [ano, literal] of [['2027', '22,29%'], ['2033', '36,28%']]) {
    await filtro(page, 'ano').selectOption(ano);
    const r = c113.find((x) => x.ano === ano && x.politica === 'IBS e CBS por fora');
    expect(fmt(num(r.margem_percentual), 'fracao')).toBe(literal);
    await expect(kpi(page, 'c113-kpi', 'c113_margem')).toHaveText(literal);
    await expect(kpi(page, 'c113-kpi', 'c113_resultado')).toHaveText(fmt(num(r.resultado_bruto_simulado), 'BRL'));
  }
  await expect(page.locator('[data-comp="c113-kpi"] [data-estado="SIMULADO_PARCIAL"]')).toBeVisible();
  await expect(page.locator('[data-comp="c113-wf"]')).toContainText('Identidade conferida');
  await expect(page.locator('[data-comp="c113-tab"] .tabulator-row')).toHaveCount(c113.length);
  expect(erros).toEqual([]);
  expect(rede).toEqual([]);
});

test('coorte 113: fora do alcance (Com opção) mostra o limite, sem valores', async ({ page }) => {
  await abrir(page, '#a=precificacao');
  await filtro(page, 'opcao').selectOption('COM');
  await expect(page.locator('[data-comp="c113-kpi"] .empty')).toContainText('só para Cooperativa consolidada');
  await expect(page.locator('[data-comp="c113-kpi"] .kpi')).toHaveCount(0);
});

test('margem da PJ em quadro próprio e subconjuntos só por CNPJ', async ({ page }) => {
  await abrir(page, '#a=precificacao');
  const pj = lerCSV('margem_pj_2025.csv')[0];
  await expect(kpi(page, 'pj-kpi', 'pj_margem')).toHaveText(fmt(num(pj.margem_percentual), 'fracao'));
  await expect(page.locator('[data-comp="pj-wf"]')).toContainText('Identidade conferida');
  await expect(page.locator('[data-comp="rr-tab"] .empty')).toBeVisible();
  const rr = lerCSV('resultado_rastreado_2025.csv');
  const un = escopos.find((e) => rr.some((r) => r.escopo_id === e.escopo_id)).escopo_id;
  await filtro(page, 'escopo').selectOption(un);
  await expect(page.locator('[data-comp="rr-tab"] .tabulator-row')).toHaveCount(rr.filter((r) => r.escopo_id === un).length);
  await expect(kpi(page, 'pj-kpi', 'pj_margem')).toHaveText(fmt(num(pj.margem_percentual), 'fracao'));
});

// ------------------------------------------------------------------ Área 3 · COM − SEM na interseção

test('COM − SEM vem da fonte (interseção) e é o mesmo nas duas opções', async ({ page }) => {
  await abrir(page, '#a=projecoes');
  for (const [politica, eixo] of [['Total preservado', 'Fora das duas bases'], ['IBS e CBS por fora', 'Dentro das duas bases']]) {
    await filtro(page, 'politica').selectOption(politica);
    await filtro(page, 'eixo').selectOption(eixo);
    const com = proj.find((r) => r.escopo_id === 'Consolidado' && r.ano === '2027' && r.cenario_id === cid('COM', politica, eixo));
    const sem = proj.find((r) => r.escopo_id === 'Consolidado' && r.ano === '2027' && r.cenario_id === cid('SEM', politica, eixo));
    expect(com.variacao_debitos_com_menos_sem).toBe(sem.variacao_debitos_com_menos_sem);
    const esperado = com.variacao_debitos_com_menos_sem === null ? INDISPONIVEL : fmt(num(com.variacao_debitos_com_menos_sem), 'BRL');
    for (const opcao of ['SEM', 'COM']) {
      await filtro(page, 'opcao').selectOption(opcao);
      await expect(kpi(page, 'p3-var-kpi', 'v_deb')).toHaveText(esperado);
    }
  }
});

test('sete anos da seleção nas duas opções', async ({ page }) => {
  await abrir(page, '#a=projecoes');
  for (const opcao of ['SEM', 'COM']) {
    await filtro(page, 'opcao').selectOption(opcao);
    const linhas = proj.filter((r) => r.escopo_id === 'Consolidado' && r.cenario_id === cid(opcao, 'Total preservado', 'Fora das duas bases'));
    const tab = page.locator('[data-comp="p3-tab"] .tabulator-row');
    await expect(tab).toHaveCount(7);
    for (const r of linhas) {
      await expect(tab.filter({ hasText: r.ano }).locator('[tabulator-field="p_saldo"]')).toHaveText(fmt(num(r.saldo_recorte_simulado), 'BRL', { vazio: '—' }));
    }
  }
});

// ------------------------------------------------------------------ Área 2 · rankings, ABC, fretes

test('ranking CFOP: base do recorte da fonte; natureza segue fluxo e família (cascata)', async ({ page }) => {
  await abrir(page, '#a=rankings&s.rankings=rk-cfop');
  const ler = async () => ({
    fluxo: await filtro(page, 'fluxo').inputValue(),
    fam: await filtro(page, 'familia_rk').inputValue(),
    nat: await filtro(page, 'natureza').inputValue(),
  });
  for (const fluxo of ['Saída', 'Entrada']) {
    await filtro(page, 'fluxo').selectOption(fluxo);
    const f = await ler();
    const r = rkBases.find((x) => x.escopo_id === 'Consolidado' && x.tipo === 'cfop' && x.fluxo === f.fluxo && x.familia === f.fam && x.natureza === f.nat);
    expect(r, 'combinação oferecida existe na fonte').toBeTruthy();
    await expect(kpi(page, 'rk-cfop-base', 'rb_base')).toHaveText(fmt(num(r.base_do_recorte), 'BRL'));
  }
});

test('participantes só por pseudônimo (sem coluna de descrição)', async ({ page }) => {
  await abrir(page, '#a=rankings&s.rankings=rk-participante');
  const cab = page.locator('[data-comp="rk-participante-tab"] .tabulator-col-title');
  await expect(cab.first()).toBeVisible();
  await expect(cab.filter({ hasText: 'Descrição' })).toHaveCount(0);
});

test('ABC: Consolidado ausente; uma unidade mostra as linhas do Excel do recorte', async ({ page }) => {
  await abrir(page, '#a=rankings&s.rankings=abc');
  expect(abcCob.filter((r) => r.escopo_id === 'Consolidado').every((r) => r.estado === 'AUSENTE')).toBe(true);
  await expect(page.locator('[data-comp="abc-cob"] .empty[data-estado="AUSENTE"]')).toContainText('Curva ABC não disponível');
  await expect(page.locator('[data-comp="abc-tab"] .empty')).toBeVisible();

  await filtro(page, 'escopo').selectOption(UNIDADE_ABC);
  const fluxo = await filtro(page, 'fluxo').inputValue();
  const fam = await filtro(page, 'familia_rk').inputValue();
  const nat = await filtro(page, 'natureza').inputValue();
  const linhas = abc.filter((r) => r.escopo_id === UNIDADE_ABC && r.fluxo === fluxo && r.familia === fam && r.natureza === nat)
    .sort((a, b) => num(a.linha_excel) - num(b.linha_excel));
  expect(linhas.length).toBeGreaterThan(0);
  await expect(page.locator('[data-comp="abc-tab"]')).toContainText(`${linhas.length} linhas`);
  const primeira = page.locator('[data-comp="abc-tab"] .tabulator-row').first();
  await expect(primeira.locator('[tabulator-field="faixa_abc"]')).toHaveText(linhas[0].faixa_abc);
  await expect(primeira.locator('[tabulator-field="abc_valor"]')).toHaveText(fmt(num(linhas[0].valor_documental), 'BRL'));
});

test('fretes: total de commodities confirmadas da Matriz confere com a fonte e a validação', async ({ page }) => {
  await abrir(page, `#a=rankings&s.rankings=fretes&f.escopo=${MATRIZ}`);
  const esperadoDocs = validacao.revisao_1_1.fretes.matriz_commodity_chaves_unicas;
  const esperadoValor = Number(validacao.revisao_1_1.fretes.matriz_commodity_valor_documental);
  const linhas = frClass.filter((r) => r.escopo_id === MATRIZ && r.classificacao_carga === 'COMMODITY_CONFIRMADA');
  expect(linhas.reduce((s, r) => s + num(r.documentos_chave_distinta), 0)).toBe(esperadoDocs);
  expect(Math.abs(linhas.reduce((s, r) => s + num(r.valor_servico_documental), 0) - esperadoValor)).toBeLessThan(0.005);

  await expect(kpi(page, 'fr-cob', 'fcc_comm')).toHaveText(fmt(esperadoDocs, 'contagem'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-comp="fr-classe"] button', { hasText: 'CSV' }).click()]);
  const linha = readFileSync(await dl.path(), 'utf8').split('\r\n').find((l) => l.startsWith('COMMODITY_CONFIRMADA;'));
  const [, docs, valor] = linha.split(';');
  expect(Number(docs)).toBe(esperadoDocs);
  expect(Math.abs(Number(valor.replace(',', '.')) - esperadoValor)).toBeLessThan(0.005);
  await expect(page.locator('[data-comp="fr-rotas"] svg path').first()).toBeVisible();
});

test('fretes: unidade só com indeterminados mostra o estado e não inventa commodity', async ({ page }) => {
  await abrir(page, `#a=rankings&s.rankings=fretes&f.escopo=${SO_INDETERMINADOS}`);
  const r = frCob.find((x) => x.escopo_id === SO_INDETERMINADOS);
  await expect(page.locator('[data-comp="fr-origem"] [data-estado="SOMENTE_INDETERMINADOS"]')).toBeVisible();
  await expect(kpi(page, 'fr-cob', 'fcc_comm')).toHaveText(r.documentos_commodity_confirmada === null ? INDISPONIVEL : fmt(num(r.documentos_commodity_confirmada), 'contagem'));
  await expect(kpi(page, 'fr-cob', 'fcc_ind')).toHaveText(fmt(num(r.documentos_indeterminados), 'contagem'));
});

test('rotas: dois Sankeys (somável e documental) sem erros', async ({ page }) => {
  const { erros } = await abrir(page, '#a=rankings&s.rankings=rotas');
  await expect(page.locator('[data-comp="rotas-som"] svg path').first()).toBeVisible();
  await expect(page.locator('[data-comp="rotas-doc"] svg path').first()).toBeVisible();
  expect(erros).toEqual([]);
});

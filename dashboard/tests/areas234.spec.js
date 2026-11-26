// E2E da Holambra · áreas 2 (rankings, ABC, rotas, fretes), 3 (projeções e opção) e 4 (precificação e margem).
// Esperados vêm dos CSVs do pacote final (oráculo) e do validacao.json do Caio (v2; fretes com o mesmo SHA) — nunca digitados, exceto as
// duas margens citadas literalmente no prompt (22,29% e 36,28%), conferidas contra a fonte.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DADOS_V2, PROJ, lerCSV, fmt, INDISPONIVEL, num, kpi, filtro, abrir } from './apoio.js';

const escopos = lerCSV('escopos.csv').sort((a, b) => num(a.ordem) - num(b.ordem));
const carga = lerCSV('carga_gerencial_auditada_2027_2033.csv');
const sens = lerCSV('sensibilidade_creditos_2027_2033.csv');
const c113 = lerCSV('fechamento_coorte_113.csv');
const rkBases = lerCSV('rankings_bases_2025.csv');
const abc = lerCSV('ncm_abc_2025.csv');
const abcCob = lerCSV('ncm_abc_cobertura_2025.csv');
const frCob = lerCSV('fretes_classificacao_cobertura_2025.csv');
const frClass = lerCSV('fretes_classificacao_2025.csv');
const validacao = JSON.parse(readFileSync(path.join(DADOS_V2, '..', 'validacao.json'), 'utf8'));
const brl = (v) => fmt(num(v), 'BRL');
const APROV = { 0: '0% do crédito potencial', 0.5: '50% do crédito potencial', 1: '100% do crédito potencial' };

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

// ------------------------------------------------------------------ Área 3 · carga auditada, sensibilidade e SP020745

test('com × sem opção: 14 linhas do consolidado iguais à fonte, percentual pela receita da mesma linha', async ({ page }) => {
  const { erros, rede } = await abrir(page, '#a=projecoes');
  const tab = page.locator('[data-comp="p3-cs-tab"] .tabulator-row');
  await expect(tab).toHaveCount(14);
  for (const r of carga.filter((x) => x.escopo_id === 'Consolidado')) {
    const linha = tab.filter({ hasText: r.ano }).filter({ hasText: r.opcao === 'SEM' ? 'Sem opção' : 'Com opção' });
    await expect(linha.locator('[tabulator-field="c_carga"]')).toHaveText(brl(r.carga_liquida_brl));
    await expect(linha.locator('[tabulator-field="c_pct"]')).toHaveText(fmt(num(r.carga_liquida_brl) / num(r.receita_liquida_brl), 'fracao'));
  }
  expect(erros).toEqual([]);
  expect(rede).toEqual([]);
});

test('três opções de aproveitamento de créditos, nas duas opções da cooperativa; 100% = cenário principal', async ({ page }) => {
  await abrir(page, '#a=projecoes');
  for (const opcao of ['SEM', 'COM']) {
    await filtro(page, 'opcao').selectOption(opcao);
    for (const ano of ['2027', '2033']) {
      await filtro(page, 'ano').selectOption(ano);
      const linhas = sens.filter((r) => r.escopo_id === 'Consolidado' && r.ano === ano && r.opcao === opcao);
      expect(linhas.map((r) => num(r.aproveitamento_fracao)).sort()).toEqual([0, 0.5, 1]);
      const tab = page.locator('[data-comp="p3-sp-sens"] .tabulator-row');
      await expect(tab).toHaveCount(3);
      for (const r of linhas) {
        const rotulo = APROV[num(r.aproveitamento_fracao)];
        const linha = tab.filter({ has: page.locator('[tabulator-field="aproveitamento_fracao"]', { hasText: new RegExp(`^${rotulo}$`) }) });
        await expect(linha.locator('[tabulator-field="s_carga"]')).toHaveText(brl(r.carga_liquida_brl));
        await expect(linha.locator('[tabulator-field="s_sp_carga"]')).toHaveText(brl(r['Carga com SP020745']));
      }
      const cheio = linhas.find((r) => num(r.aproveitamento_fracao) === 1);
      const principal = carga.find((r) => r.escopo_id === 'Consolidado' && r.ano === ano && r.opcao === opcao);
      expect(cheio.carga_liquida_brl).toBe(principal.carga_liquida_brl);
    }
  }
});

test('hipótese SP020745 fica em quadro próprio e não muda a carga principal', async ({ page }) => {
  await abrir(page, '#a=projecoes');
  const r = carga.find((x) => x.escopo_id === 'Consolidado' && x.ano === '2027' && x.opcao === 'SEM');
  await expect(kpi(page, 'p3-sp-kpi', 'c_carga')).toHaveText(brl(r.carga_liquida_brl));
  await expect(kpi(page, 'p3-sp-kpi', 'sp_carga')).toHaveText(brl(r['Carga com SP020745']));
  await expect(kpi(page, 'p3-sp-kpi', 'sp_credito')).toHaveText(brl(r['SP020745 alternativo']));
  // Nenhum quadro fora da seção da hipótese usa as colunas do SP020745.
  const foraDaSecao = await page.locator('#area [data-secao]:not([data-secao="p3-sp"]) [data-metrica^="sp_"], #area [data-secao]:not([data-secao="p3-sp"]) [tabulator-field^="s_sp_"]').count();
  expect(foraDaSecao).toBe(0);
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

test('participantes com nome do complemento privado; o código P-… segue como chave', async ({ page }) => {
  const cfg = JSON.parse(readFileSync(path.join(PROJ, 'dashboard.config.json'), 'utf8'));
  const f = Object.fromEntries(cfg.filtros.map((x) => [x.id, x.padrao]));
  const top = lerCSV('rankings_top10_2025.csv').filter((r) => r.tipo === 'participante' && r.escopo_id === f.escopo
    && r.fluxo === f.fluxo && r.familia === f.familia_rk && r.natureza === f.natureza);
  expect(top.length).toBeGreaterThan(0);
  expect(top.every((r) => r.descricao)).toBe(true);
  const { erros } = await abrir(page, '#a=rankings&s.rankings=rk-participante');
  const tab = page.locator('[data-comp="rk-participante-tab"]');
  await expect(tab.locator('.tabulator-col-title', { hasText: 'Participante' })).toHaveCount(1);
  const nomes = await tab.locator('.tabulator-row:not(.tabulator-calcs) [tabulator-field="descricao"]').allTextContents();
  expect(nomes.sort()).toEqual(top.map((r) => r.descricao).sort());
  // Gráfico: rótulos com o nome, nunca o pseudônimo.
  const eixo = await page.locator('[data-comp="rk-participante-bar"] svg text').allTextContents();
  expect(eixo.some((t) => t.startsWith('P-'))).toBe(false);
  expect(erros).toEqual([]);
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

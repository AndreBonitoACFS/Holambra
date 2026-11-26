// E2E da Holambra · área Benefícios, créditos e ajustes (livros de Benefícios Fiscais 2025 auditados).
// Esperados lidos dos CSVs do pacote final (oráculo) e formatados pela engine — nunca digitados, exceto o código 15706
// que o prompt pede para conferir na Matriz.
import { test, expect } from '@playwright/test';
import { lerCSV, fmt, num, kpi, filtro, abrir } from './apoio.js';

const escopos = lerCSV('escopos.csv');
const porCnpj = lerCSV('beneficios_2025_por_cnpj.csv');
const porCodigo = lerCSV('beneficios_2025_por_codigo.csv');
const brl = (v) => fmt(num(v), 'BRL');
const MATRIZ = escopos.find((e) => e.unidade_nome === 'Matriz').escopo_id;
// Uma filial com detalhe por código (primeira na ordem da fonte, fora a Matriz).
const FILIAL = escopos.filter((e) => e.escopo_id !== 'Consolidado' && e.escopo_id !== MATRIZ)
  .sort((a, b) => num(a.ordem) - num(b.ordem))[0].escopo_id;
const linha = (esc) => porCnpj.find((r) => r.escopo_id === esc);
const tabela = (page) => page.locator('[data-comp="ben-cod-tab"]');

async function conferirResumo(page, esc) {
  const r = linha(esc);
  await expect(kpi(page, 'ben-kpi', 'b_base')).toHaveText(brl(r.base_excluida_declarada_brl));
  await expect(kpi(page, 'ben-kpi', 'b_pis')).toHaveText(brl(r.efeito_pis_brl));
  await expect(kpi(page, 'ben-kpi', 'b_cofins')).toHaveText(brl(r.efeito_cofins_brl));
  await expect(kpi(page, 'ben-kpi', 'b_piscofins')).toHaveText(brl(r.efeito_pis_cofins_brl));
  await expect(kpi(page, 'ben-kpi-vinculo', 'b_base_comprovar')).toHaveText(brl(r.base_com_vinculo_a_comprovar_brl));
  await expect(kpi(page, 'ben-kpi-icms', 'b_icms_presumido')).toHaveText(brl(r.credito_presumido_icms_identificado_brl));
  await expect(kpi(page, 'ben-kpi-icms', 'b_sp020799')).toHaveText(brl(r.sp020799_em_alerta_brl));
}

test('consolidado: cartões iguais à linha pronta da fonte e detalhe por código indisponível', async ({ page }) => {
  const { erros, rede } = await abrir(page, '#a=beneficios');
  await expect(filtro(page, 'escopo')).toHaveValue('Consolidado');
  // A barra mostra só o que muda nesta área: o estabelecimento.
  await expect(page.locator('.filters-campos .campo:visible span')).toHaveText(['Estabelecimento']);
  await conferirResumo(page, 'Consolidado');
  await expect(page.locator('[data-comp="ben-kpi"] [data-estado="DECLARADO_E_EFEITO_CALCULADO"]')).toBeVisible();
  await expect(page.locator('[data-comp="ben-cnpj-tab"] .tabulator-row:not(.tabulator-calcs)')).toHaveCount(porCnpj.length);
  // A fonte não tem consolidado por código: a tela avisa em vez de somar os CNPJs.
  expect(porCodigo.some((r) => r.escopo_id === 'Consolidado')).toBe(false);
  await expect(tabela(page).locator('.empty')).toContainText('não tem linha de consolidado');
  expect(erros).toEqual([]);
  expect(rede).toEqual([]);
});

test('Matriz: código 15706 numa única linha, com a soma exibida igual à fonte', async ({ page }) => {
  await abrir(page, '#a=beneficios');
  await filtro(page, 'escopo').selectOption(MATRIZ);
  await conferirResumo(page, MATRIZ);
  const esperadas = porCodigo.filter((r) => r.escopo_id === MATRIZ && r.codigo_fiscal === '15706');
  expect(esperadas).toHaveLength(1);
  await tabela(page).locator('input[type="search"]').fill('15706');
  const visiveis = porCodigo.filter((r) => r.escopo_id === MATRIZ
    && [r.codigo_fiscal, r.tipo_item, r.descricao].some((v) => (v || '').includes('15706')));
  await expect(tabela(page).locator('.tabulator-row:not(.tabulator-calcs)')).toHaveCount(visiveis.length);
  const somaVisiveis = visiveis.reduce((t, r) => t + num(r.efeito_pis_cofins_brl), 0);
  await expect(tabela(page).locator('.tabulator-calcs-bottom [tabulator-field="bc_piscofins"]')).toHaveText(fmt(somaVisiveis, 'BRL'));
  const row = tabela(page).locator('.tabulator-row:not(.tabulator-calcs)', { has: page.locator('[tabulator-field="codigo_fiscal"]', { hasText: /^15706$/ }) });
  await expect(row.locator('[tabulator-field="bc_piscofins"]')).toHaveText(brl(esperadas[0].efeito_pis_cofins_brl));
  await expect(row.locator('[tabulator-field="bc_itens"]')).toHaveText(fmt(num(esperadas[0].itens), 'contagem'));
});

test('Matriz: F100 sem código em linha própria; sem busca, a soma fecha com o efeito do CNPJ', async ({ page }) => {
  await abrir(page, '#a=beneficios');
  await filtro(page, 'escopo').selectOption(MATRIZ);
  const f100 = porCodigo.filter((r) => r.tipo_item === 'F100 sem código');
  expect(f100.every((r) => r.codigo_fiscal === null)).toBe(true);
  const daMatriz = f100.find((r) => r.escopo_id === MATRIZ);
  await expect(tabela(page).locator('.tabulator-calcs-bottom [tabulator-field="bc_piscofins"]')).toHaveText(brl(linha(MATRIZ).efeito_pis_cofins_brl));
  await tabela(page).locator('input[type="search"]').fill('F100');
  const row = tabela(page).locator('.tabulator-row:not(.tabulator-calcs)', { hasText: 'F100 sem código' });
  await expect(row).toHaveCount(1);
  await expect(row.locator('[tabulator-field="bc_piscofins"]')).toHaveText(brl(daMatriz.efeito_pis_cofins_brl));
  const tipo = page.locator('[data-comp="ben-tipo"]');
  await expect(tipo).toContainText('F100 sem código');
});

test('uma filial: cartões e detalhe da própria linha; códigos com prefixo ficam separados', async ({ page }) => {
  await abrir(page, '#a=beneficios');
  await filtro(page, 'escopo').selectOption(FILIAL);
  await conferirResumo(page, FILIAL);
  const daFilial = porCodigo.filter((r) => r.escopo_id === FILIAL);
  await expect(tabela(page)).toContainText(`de ${daFilial.length} linhas`);
  const soma = daFilial.reduce((t, r) => t + num(r.efeito_pis_cofins_brl), 0);
  await expect(tabela(page).locator('.tabulator-calcs-bottom [tabulator-field="bc_piscofins"]')).toHaveText(fmt(soma, 'BRL'));
  expect(soma).toBeCloseTo(num(linha(FILIAL).efeito_pis_cofins_brl), 2);
  // Chave CNPJ + código + tipo: um código "5-X" e o "X" sem prefixo nunca se fundem.
  const chaves = new Set(porCodigo.map((r) => `${r.escopo_id}|${r.codigo_fiscal}|${r.tipo_item}`));
  expect(chaves.size).toBe(porCodigo.length);
});

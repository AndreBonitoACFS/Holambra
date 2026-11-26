// Quadros que exigem uma seleção: vazios, dizem em caixa alta qual filtro mudar e para quê (opção `selecione` da engine).
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { PROJ, URL_HTML, URL_NASSAU, URL_NASSAU_MODERNO, abrir, filtro } from './apoio.js';

const URL_APROV = pathToFileURL(path.join(PROJ, 'dist/holambra-estilo-nassau-aprovacoes-moderno.html')).href;
const acao = (page, comp) => page.locator(`[data-comp="${comp}"] .empty-selecione`);
const UNIDADE = /^SELECIONE NO FILTRO «(EMPRESA|ESTABELECIMENTO)»: UMA UNIDADE \(MATRIZ OU FILIAL\)/;

test('principal: detalhe por código, ABC e subconjuntos pedem uma unidade e somem ao escolher', async ({ page }) => {
  for (const [hash, comps] of [['#a=beneficios', ['ben-tipo', 'ben-cod-tab']], ['#a=rankings&s.rankings=abc', ['abc-cob', 'abc-tab']]]) {
    const { erros } = await abrir(page, hash, URL_HTML);
    for (const c of comps) await expect(acao(page, c)).toHaveText(UNIDADE);
    await expect(acao(page, comps[0])).toContainText('«ESTABELECIMENTO»');
    const unidade = await filtro(page, 'escopo').locator('option').nth(1).getAttribute('value');
    await filtro(page, 'escopo').selectOption(unidade);
    for (const c of comps) await expect(page.locator(`[data-comp="${c}"] .empty`)).toHaveCount(0);
    expect(erros).toEqual([]);
  }
});

for (const [rotulo, url] of [['nassau', URL_NASSAU], ['nassau moderna', URL_NASSAU_MODERNO], ['aprovações moderna', URL_APROV]]) {
  test(`${rotulo}: aviso em caixa alta usa o nome do filtro desta versão`, async ({ page }) => {
    const { erros } = await abrir(page, '#a=atual', url);
    for (const c of ['n-ben-tipo', 'n-ben-cod-tab', 'n-abc-cob', 'n-abc-tab']) {
      await expect(acao(page, c)).toBeVisible();
      await expect(acao(page, c)).toHaveText(UNIDADE);
    }
    await expect(acao(page, 'n-ben-tipo')).toContainText('«EMPRESA»');
    expect(erros).toEqual([]);
  });
}

test('projeções: fora do cenário auditado, a carga pede política e bases; dentro, nenhum aviso', async ({ page }) => {
  await abrir(page, '#a=projecoes&p.projecoes=1', URL_HTML);
  await expect(page.locator('.empty-selecione')).toHaveCount(0);
  await filtro(page, 'politica').selectOption('IBS e CBS por fora');
  await expect(acao(page, 'p3-cs-tab')).toHaveText('SELECIONE NO FILTRO «POLÍTICA DE PREÇO»: «TOTAL PRESERVADO»');
  await filtro(page, 'eixo').selectOption('Dentro das duas bases');
  await expect(acao(page, 'p3-cs-tab').locator('b')).toHaveCount(2);
  // Família: com IBS e CBS por fora, só o eixo «Fora das duas bases» tem a tabela.
  await expect(acao(page, 'p3-fam-tab')).toContainText('«BASES DE ICMS E ISS»: «FORA DAS DUAS BASES»');
});

test('nassau, aba extras: subconjuntos pedem unidade; coorte de 113 e preço pareado pedem o próprio recorte', async ({ page }) => {
  await abrir(page, '#a=extras', URL_NASSAU);
  for (const c of ['n-rr-tab', 'n-mc-margem', 'n-mc-tab']) await expect(acao(page, c)).toHaveText(UNIDADE);
  await expect(acao(page, 'n-c113-tab')).toHaveCount(0);
  const unidade = await filtro(page, 'escopo').locator('option').nth(1).getAttribute('value');
  await filtro(page, 'escopo').selectOption(unidade);
  await expect(acao(page, 'n-c113-tab')).toHaveText('SELECIONE NO FILTRO «EMPRESA»: «COOPERATIVA CONSOLIDADA»');
  await filtro(page, 'familia').selectOption('Fretes 57 e 67');
  await expect(acao(page, 'n-pp-ano')).toHaveText(/^SELECIONE NO FILTRO «FAMÍLIA\/NATUREZA»: «TODAS» OU «MERCADORIAS»$/);
});

// Dashboard única em uso (dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html):
// cada aba abre sem erros nem rede, com todas as seções e quadros na ordem da config gerada.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PROJ, URL_UNICO, abrir, filtro } from './apoio.js';

const cfg = JSON.parse(readFileSync(path.join(PROJ, 'estilo-nassau-aprovacoes-clique/dashboard.config.json'), 'utf8'));

for (const area of cfg.areas) {
  test(`aba ${area.id}: abre sem erros nem rede, todas as seções e quadros na ordem da config`, async ({ page }) => {
    const { erros, rede } = await abrir(page, `#a=${area.id}`, URL_UNICO);
    if (area.portao) {
      await expect(page.locator(`[data-portao="${area.id}"]`)).toBeVisible();
      await expect(page.locator('#area [data-comp]')).toHaveCount(0);
      await page.getByRole('button', { name: area.portao.botao }).click();
      await expect(page).toHaveURL(new RegExp(`p[.]${area.id}=1`));
    }
    const comps = area.secoes.flatMap((s) => s.componentes);
    await expect(page.locator('#area [data-comp]')).toHaveCount(comps.length);
    expect(await page.locator('#area [data-comp]').evaluateAll((els) => els.map((e) => e.dataset.comp))).toEqual(comps.map((c) => c.id));
    for (const c of comps.filter((c) => c.tipo === 'Aviso')) {
      const card = page.locator(`[data-comp="${c.id}"]`);
      await expect(card.locator(`[data-estado="${c.situacao === 'pendente' ? 'PENDENTE' : 'SEM_DADO'}"]`)).toBeVisible();
      await expect(card).toContainText(c.motivo);
    }
    // Todo quadro com clique mostra a dica; nenhum outro mostra.
    await expect(page.locator('#area .dica-clique')).toHaveCount(comps.filter((c) => c.ao_clicar).length);
    expect(erros).toEqual([]);
    expect(rede).toEqual([]);
  });
}

test('guia de filtro: quadro vazio leva ao campo certo e o botão volta ao quadro já com dados', async ({ page }) => {
  const { erros } = await abrir(page, '#a=atual', URL_UNICO);
  const card = page.locator('[data-comp="n-ben-tipo"]');
  await card.locator('.btn-selecione-ir').click();
  await expect(page.locator('.campo-alvo select[data-filtro="escopo"]')).toBeFocused();
  await expect(page.locator('.campo-alvo .campo-dica')).toContainText('uma unidade');
  await filtro(page, 'escopo').selectOption({ index: 1 });
  await expect(page.locator('.guia-volta')).toBeVisible();
  await expect(page.locator('.guia-volta-ir')).toContainText('já com os dados novos');
  await page.locator('.guia-volta-ir').click();
  await expect(page.locator('.guia-volta')).toBeHidden();
  await expect(card).toHaveClass(/card-destaque/);
  await expect(card.locator('.empty')).toHaveCount(0);
  await expect(card).toBeInViewport();
  expect(erros).toEqual([]);
});

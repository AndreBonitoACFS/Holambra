// Cópias "clique" do estilo Nassau: clicar num gráfico define o mesmo filtro do seletor.
// Valores esperados: KPI de 2025 recalculado do historico_2025.csv; nos demais, o clique tem de dar
// exatamente o mesmo número que escolher o valor no seletor (que as outras suítes já conferem contra a fonte).
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { PROJ, lerCSV, fmt, num, kpi, filtro, abrir } from './apoio.js';

const ARQUIVOS = ['holambra-estilo-nassau-aprovacoes-clique-moderno.html']; // dashboard única em uso
const H = lerCSV('historico_2025.csv').filter((r) => r.base === 'somavel' && r.ano === '2025');
const valorSaida = (fam) => fmt(num(H.find((r) => r.escopo_id === 'Consolidado' && r.familia === fam && r.fluxo === 'Saída').valor), 'BRL');

/** Clica na faixa da categoria `rotulo` do gráfico `comp` (pela posição do rótulo do eixo). */
async function clicarCategoria(page, comp, rotulo, { horizontal = false } = {}) {
  const host = page.locator(`[data-comp="${comp}"] .chart`);
  await host.scrollIntoViewIfNeeded();
  // Tema moderno: o card entra com animação ao rolar; medir só depois de parado (como o usuário clicaria).
  await host.evaluate(async (el) => {
    const card = el.closest('.card');
    for (let i = 0; i < 100 && card.classList.contains('aguarda'); i++) await new Promise((r) => setTimeout(r, 30));
    await Promise.all(card.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})));
  });
  const txt = host.locator('svg text').filter({ hasText: new RegExp(`^${rotulo}$`) }).first();
  const t = await txt.boundingBox();
  const b = await host.boundingBox();
  if (horizontal) await page.mouse.click(b.x + b.width * 0.6, t.y + t.height / 2);
  else await page.mouse.click(t.x + t.width / 2, b.y + b.height * 0.5);
}

for (const arq of ARQUIVOS) {
  const URL = pathToFileURL(path.join(PROJ, 'dist', arq)).href;

  test.describe(arq, () => {
    test('família: clique filtra os KPIs, destaca sem filtrar o próprio gráfico e o segundo clique desfaz', async ({ page }) => {
      const { erros, rede } = await abrir(page, '', URL);
      await expect(page.locator('[data-comp="n-a1-familia"] .dica-clique')).toContainText('para filtrar por');
      await expect(kpi(page, 'n-k-sai-valor', 'h_valor_som')).toHaveText(valorSaida('Todas'));
      const barras = page.locator('[data-comp="n-a1-familia"] svg text');
      const antes = await barras.allTextContents();

      await clicarCategoria(page, 'n-a1-familia', 'Mercadorias');
      await expect(filtro(page, 'familia')).toHaveValue('Mercadorias');
      await expect(kpi(page, 'n-k-sai-valor', 'h_valor_som')).toHaveText(valorSaida('Mercadorias'));
      await expect(page.locator('.chip-clique[data-filtro="familia"]')).toContainText('Mercadorias');
      expect(page.url()).toContain('f.familia=Mercadorias');
      expect(await barras.allTextContents()).toEqual(antes); // o gráfico clicado continua com todas as categorias

      await clicarCategoria(page, 'n-a1-familia', 'Mercadorias');
      await expect(filtro(page, 'familia')).toHaveValue('Todas');
      await expect(page.locator('.chip-clique')).toHaveCount(0);
      await expect(kpi(page, 'n-k-sai-valor', 'h_valor_som')).toHaveText(valorSaida('Todas'));
      expect(erros).toEqual([]);
      expect(rede).toEqual([]);
    });

    test('etiqueta ✕ e "Restaurar padrão" desfazem o filtro do clique', async ({ page }) => {
      await abrir(page, '', URL);
      await clicarCategoria(page, 'n-a1-familia', 'Serviços');
      await expect(filtro(page, 'familia')).toHaveValue('Serviços');
      await page.locator('.chip-clique[data-filtro="familia"] .chip-x').click();
      await expect(filtro(page, 'familia')).toHaveValue('Todas');
      await clicarCategoria(page, 'n-a1-familia', 'Serviços');
      await page.getByRole('button', { name: 'Restaurar padrão' }).click();
      await expect(filtro(page, 'familia')).toHaveValue('Todas');
      await expect(page.locator('.chip-clique')).toHaveCount(0);
    });

    test('projeções: clicar no ano dá o mesmo KPI que escolher o ano no seletor', async ({ page }) => {
      const { erros } = await abrir(page, '#a=projecoes&p.projecoes=1', URL);
      const alvo = kpi(page, 'n-c-kpi', 'c_carga');
      await filtro(page, 'ano').selectOption('2030');
      const pelaLista = await alvo.textContent();
      await page.getByRole('button', { name: 'Restaurar padrão' }).click();
      await page.goto(`${URL}#a=projecoes&p.projecoes=1`);
      await expect(filtro(page, 'ano')).toHaveValue('2027');

      await clicarCategoria(page, 'n-p3-saldos', '2030');
      await expect(filtro(page, 'ano')).toHaveValue('2030');
      await expect(alvo).toHaveText(pelaLista);
      // Outro gráfico de anos mostra a mesma escolha e também alterna.
      await clicarCategoria(page, 'n-c-ano-bar', '2031');
      await expect(filtro(page, 'ano')).toHaveValue('2031');
      await clicarCategoria(page, 'n-c-ano-bar', '2031');
      await expect(filtro(page, 'ano')).toHaveValue('2027'); // sem "todos os anos": volta ao padrão
      expect(erros).toEqual([]);
    });

    test('fretes: clicar na classe de carga filtra o Sankey de rotas', async ({ page }) => {
      await abrir(page, '#a=extras', URL);
      const opcoes = await filtro(page, 'classe').locator('option').evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
      const [valor, rotulo] = opcoes.find(([v]) => v !== 'COMMODITY_CONFIRMADA');
      await clicarCategoria(page, 'n-fr-classe', rotulo, { horizontal: true });
      await expect(filtro(page, 'classe')).toHaveValue(valor);
    });
  });
}

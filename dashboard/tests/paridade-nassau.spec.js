// Paridade de estrutura com a Nassau: mesmas abas, mesmos blocos na mesma ordem e mesma quantidade.
// Referência = estilo-nassau/estrutura-nassau.json (só ordem e contagens, extraídas da marcação; nenhum valor da Nassau).
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { PROJ, URL_NASSAU, URL_NASSAU_MODERNO, abrir } from './apoio.js';

const ler = (f) => JSON.parse(readFileSync(path.join(PROJ, 'estilo-nassau', f), 'utf8'));
const cfg = ler('dashboard.config.json');
const nassau = ler('estrutura-nassau.json');
const ref = ler('paridade-nassau.json');
const HTML_NASSAU = path.resolve(PROJ, '../Dashboard - Projeções Nassau.html');

// Cartões de KPI da Nassau que a Holambra não espelha 1:1 (decisão registrada no PLANO-ESTILO-NASSAU.md).
const EXCECOES_KPI = {
  projecoes: 'Três cartões da carga líquida auditada (seleção, sem opção e com opção); a Nassau tem outro conjunto de KPIs.',
};
// Blocos da Nassau que a Holambra omite por falta de dado (decisão do Andre, 26/11).
const BLOCOS_OMITIDOS = {
  atual: { carga: 'Variação e evolução anual da carga: o histórico tem só 2025 e a carga integral de 2025 está em aberto.' },
};
const blocos = (aba) => aba.blocos.filter((b) => !BLOCOS_OMITIDOS[aba.id]?.[b.id]);

test('referência da Nassau em dia com o HTML (só marcação, sem dados)', () => {
  test.skip(!existsSync(HTML_NASSAU), 'HTML da Nassau ausente nesta máquina');
  const saida = execFileSync('python', [path.join(PROJ, 'estilo-nassau/extrair_estrutura_nassau.py'), '--verificar'], { encoding: 'utf8' });
  expect(saida).toContain('em dia');
});

test('mesmas abas da Nassau, na mesma ordem; a aba exclusiva da Holambra vem depois', () => {
  const ids = cfg.areas.map((a) => a.id);
  expect(ids.slice(0, nassau.abas.length)).toEqual(nassau.abas.map((a) => a.id));
  expect(ids).toHaveLength(nassau.abas.length + 1);
  expect(ref[ids.at(-1)]).toBeUndefined();
});

for (const aba of nassau.abas) {
  const area = cfg.areas.find((a) => a.id === aba.id);

  test(`aba ${aba.id}: cada bloco da Nassau vira uma seção, na mesma ordem e quantidade`, () => {
    const secoes = area.secoes.map((s) => s.id);
    expect(secoes.every((s) => s in ref[aba.id]), `seção sem par na Nassau: ${secoes.filter((s) => !(s in ref[aba.id]))}`).toBe(true);
    expect(secoes.map((s) => ref[aba.id][s])).toEqual(blocos(aba).map((b) => b.id));
    expect(Boolean(area.portao)).toBe(aba.portao);
  });

  test(`aba ${aba.id}: blocos com conteúdo na Nassau têm quadro (dado ou aviso) e KPIs na mesma quantidade`, () => {
    for (const b of blocos(aba)) {
      const sec = area.secoes.find((s) => ref[aba.id][s.id] === b.id);
      expect(sec.componentes.length, `${aba.id}/${b.id}`).toBeGreaterThan(0);
      if (b.id === 'kpis' && !EXCECOES_KPI[aba.id]) expect(sec.componentes, `${aba.id}/kpis`).toHaveLength(b.kpis);
    }
  });

  for (const [rotulo, url] of [['padrão', URL_NASSAU], ['moderna', URL_NASSAU_MODERNO]]) {
    test(`aba ${aba.id} (${rotulo}): seções renderizadas na ordem da Nassau`, async ({ page }) => {
      const { erros } = await abrir(page, `#a=${aba.id}${aba.portao ? `&p.${aba.id}=1` : ''}`, url);
      const vistas = await page.locator('#area [data-secao]').evaluateAll((els) => els.map((e) => e.dataset.secao));
      expect(vistas.map((s) => ref[aba.id][s])).toEqual(blocos(aba).map((b) => b.id));
      expect(erros).toEqual([]);
    });
  }
}

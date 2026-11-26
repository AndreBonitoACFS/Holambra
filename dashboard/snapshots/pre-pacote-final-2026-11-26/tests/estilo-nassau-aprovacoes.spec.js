// CÓPIA DE AVALIAÇÃO (26/11/2026): caixas 1–5 do bloco de indicadores conferidas contra historico_2025.csv,
// recalculadas aqui de forma independente de estilo-nassau-aprovacoes/derivar_indicadores.py.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { PROJ, lerCSV, fmt, INDISPONIVEL, num, kpi, filtro, abrir } from './apoio.js';

const URL = pathToFileURL(path.join(PROJ, 'dist/holambra-estilo-nassau-aprovacoes.html')).href;
const TRIB = ['icms', 'st', 'iss', 'pis', 'cofins', 'ipi'];
const H = lerCSV('historico_2025.csv').filter((r) => r.base === 'somavel' && r.ano === '2025');
const linha = (esc, fam, fluxo) => H.find((r) => r.escopo_id === esc && r.familia === fam && r.fluxo === fluxo);
const trib = (r) => (!r || TRIB.some((c) => r[c] === null) ? null : TRIB.reduce((s, c) => s + num(r[c]), 0));
const sub = (a, b) => (a === null || b === null ? null : a - b);
const div = (a, b) => (a === null || b === null || b === 0 ? null : a / b);

function esperado(esc, fam) {
  const e = linha(esc, fam, 'Entrada'), s = linha(esc, fam, 'Saída');
  const ve = e ? num(e.valor) : null, vs = s ? num(s.valor) : null;
  const te = trib(e), ts = trib(s), liqS = sub(vs, ts);
  return {
    'n-k-margem': [div(sub(vs, ve), ve), 'fracao', 'i_margem'],
    'n-k-carga-bruta': [div(sub(ts, te), vs), 'fracao', 'i_carga_bruta'],
    'n-k-ent-liq': [sub(ve, te), 'BRL', 'i_liq_ent'],
    'n-k-sai-liq': [liqS, 'BRL', 'i_liq_sai'],
    'n-k-carga-liq': [div(sub(ts, te), liqS), 'fracao', 'i_carga_liq'],
  };
}

const ESCOPOS = [...new Set(H.map((r) => r.escopo_id))];
const FAMILIAS = ['Todas', 'Mercadorias', 'Serviços', 'Energia e comunicação'];

test('caixas 1–5 batem com o histórico em todos os escopos e famílias', async ({ page }) => {
  const { erros } = await abrir(page, '', URL);
  for (const esc of ESCOPOS) {
    await filtro(page, 'escopo').selectOption(esc);
    for (const fam of FAMILIAS) {
      await filtro(page, 'familia').selectOption(fam);
      for (const [comp, [v, unid, met]] of Object.entries(esperado(esc, fam))) {
        await expect(kpi(page, comp, met), `${comp} · ${esc} · ${fam}`).toHaveText(v === null ? INDISPONIVEL : fmt(v, unid));
      }
    }
  }
  expect(erros).toEqual([]);
});

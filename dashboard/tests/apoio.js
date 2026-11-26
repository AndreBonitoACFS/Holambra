// Apoio dos testes E2E da Holambra: leitura das fontes (oráculo), formatação da engine e abertura da página.
import { expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

export const PROJ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DADOS = path.resolve(PROJ, '../Documentos p Desenvolvimento/Holambra - Pacote final para dashboard do Andre - 2026-11-26/dados');
// validacao.json do Caio só existe no pacote v2; as tabelas de fretes que ele confere são idênticas (mesmo SHA-256) no pacote final.
// Trocas aplicadas (overlay da engine): hoje, o complemento privado de rankings com nomes.
export const OVERLAY = path.join(PROJ, 'fechamento');
export const DADOS_V2 = path.resolve(PROJ, '../Documentos p Desenvolvimento/Holambra - Passagem privada para André.v2/dados');
export const URL_HTML = pathToFileURL(path.join(PROJ, 'dist/holambra-dashboard.html')).href;
export const URL_NASSAU = pathToFileURL(path.join(PROJ, 'dist/holambra-estilo-nassau.html')).href;
export const URL_NASSAU_MODERNO = pathToFileURL(path.join(PROJ, 'dist/holambra-estilo-nassau-moderno.html')).href;
// Dashboard única em uso desde 26/11/2026 (aprovações + filtro por clique + tema moderno).
export const URL_UNICO = pathToFileURL(path.join(PROJ, 'dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html')).href;
const FORMAT = pathToFileURL(path.join(os.homedir(), '.claude/skills/dashboard-engine/engine/src/core/format.js')).href;
export const { fmt, INDISPONIVEL } = await import(FORMAT);

export function lerCSV(nome) {
  const arq = existsSync(path.join(OVERLAY, nome)) ? path.join(OVERLAY, nome) : path.join(DADOS, nome);
  const txt = readFileSync(arq, 'utf8').replace(/^﻿/, '');
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (aspas) {
      if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && txt[i + 1] === '\n') i++;
      linha.push(campo); linhas.push(linha); linha = []; campo = '';
    } else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const [cab, ...corpo] = linhas.filter((l) => l.length > 1 || l[0] !== '');
  return corpo.map((l) => Object.fromEntries(cab.map((c, i) => [c, l[i] === '' ? null : l[i]])));
}

export const num = (v) => (v === null || v === undefined ? null : Number(v));
export const kpi = (page, comp, id) => page.locator(`[data-comp="${comp}"] [data-metrica="${id}"] .kpi-valor`);
export const filtro = (page, id) => page.locator(`select[data-filtro="${id}"]`);

export async function abrir(page, hash = '', url = URL_HTML) {
  const erros = [];
  const rede = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  page.on('request', (r) => {
    if (!/^(file|data|blob):/.test(r.url())) rede.push(r.url());
  });
  await page.goto(url + hash);
  await expect(page.locator('html')).toHaveAttribute('data-pronto', '1');
  return { erros, rede };
}



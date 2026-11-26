import { defineConfig } from '@playwright/test';

// Edge instalado (sem baixar navegador). O globalSetup gera só a dashboard em uso
// (dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html) e roda apenas as suítes dela.
// As suítes das variantes antigas (visao, beneficios, areas234, selecione, estilo-nassau, paridade) ficam fora.
export default defineConfig({
  testDir: 'tests',
  testMatch: ['unico.spec.js', 'estilo-nassau-aprovacoes.spec.js', 'clique.spec.js'],
  globalSetup: './tests/setup-unico.js',
  timeout: 60_000,
  reporter: 'list',
  use: { channel: process.env.PW_CHANNEL || 'msedge', viewport: { width: 1366, height: 900 } },
});

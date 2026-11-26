# Holambra · cópias com filtro por clique (26/11/2026)

Cópias do estilo Nassau em que clicar numa barra, ponto ou fatia define o mesmo filtro do seletor e atualiza os outros quadros. As originais não mudam.

| Arquivo | Origem |
|---|---|
| `dist/holambra-estilo-nassau-clique.html` · `-moderno.html` | `estilo-nassau/` |
| `dist/holambra-estilo-nassau-aprovacoes-clique.html` · `-moderno.html` | `estilo-nassau-aprovacoes/` |

## Como funciona

- Quadros clicáveis mostram "Clique numa barra para filtrar por …" e o cursor de mão.
- O quadro clicado não se filtra: a categoria escolhida fica destacada e as demais esmaecem. Nas linhas, aparece uma marca vertical tracejada.
- Na barra de filtros aparecem o seletor contornado e a etiqueta "Filtrado pelo gráfico · …" com ✕.
- **Clicar de novo** na mesma categoria volta ao padrão do filtro: Família → Todas, Escopo → Consolidado, Ano → 2027. "Restaurar padrão" limpa tudo.
- A escolha vai para o endereço da página, então o link reabre a mesma tela.

Quadros com clique (15): família (A1), fluxo (A2 e rosca A4), anos das Projeções (B2, saldos, carga por ano, % da receita), fluxo projetado, escopo (carga por estabelecimento), classe de carga (fretes) e as linhas por ano da Precificação.

Ficaram de fora os quadros cujo eixo não tem filtro: código CFOP/NCM/participante, UF, tipo de benefício e % de aproveitamento.

## Guia de filtro (26/11/2026, só na versão moderna)

Quadros vazios com "Selecione no filtro «…»" ganham o botão **↑ Ir ao filtro «…»** (um por filtro citado). Ele sobe até a barra de filtros, esmaece os outros campos, pulsa o campo certo e mostra abaixo dele o que escolher. Ao mudar esse campo, aparece no canto o botão **↓ Ver «quadro»**, que diz se o quadro já tem dados ou se ainda falta filtro, e volta até ele com a borda acesa. Esc ou ✕ fecham; trocar de aba encerra. Fica em `movimento.js`/`movimento.css` (+ `claro.css`), sem mexer na engine.

## Reconstruir

**Desde 26/11, só a versão aprovações + clique + moderno está em uso.**

- `npm run build:unico` (`gerar_unico.py`) gera apenas `dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html`.
- `npm test` faz o mesmo e roda as suítes desse arquivo: `unico`, `estilo-nassau-aprovacoes` e `clique`.
- `npm run build` e `npm run build:nassau` ainda geram as variantes antigas.

Passo a passo antigo, para as quatro cópias:

```
python estilo-nassau/gerar_config.py                       # se a origem mudou (aprovações: ver NOTA-ENTREGA)
python aplicar-clique.py estilo-nassau
python aplicar-clique.py estilo-nassau-aprovacoes
python ~/.claude/skills/dashboard-engine/engine/build/build.py --projeto estilo-nassau-clique
python ~/.claude/skills/dashboard-engine/engine/build/build.py --projeto estilo-nassau-aprovacoes-clique
python estilo-nassau-aprovacoes/sem_textos_atual.py dist/holambra-estilo-nassau-aprovacoes-clique.html
python tema-moderno.py --origem dist/holambra-estilo-nassau-clique.html --destino dist/holambra-estilo-nassau-clique-moderno.html
python tema-moderno.py --origem dist/holambra-estilo-nassau-aprovacoes-clique.html --destino dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html
npx playwright test -c playwright.clique.config.js        # 16 testes, os 4 arquivos
```

## Motor (dashboard-engine)

Recurso opcional `ao_clicar: {"filtro": "<id>"}` em Bar, Line e Donut. Sem esse campo, nada muda. A checagem V23 do build confere três pontos: o filtro existe, a coluna dele é o eixo do quadro e o quadro não responde ao próprio filtro. Também avisa quando nenhum outro quadro da área reage ao filtro.

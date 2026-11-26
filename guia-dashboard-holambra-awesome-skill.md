# Guia — Como estruturar o dashboard da Holambra com a `awesome-dashboard-skill`

> Planejamento, sem execução. Redigido em 2026-11-24.
> Base: análise do HTML de referência ([`analise-dashboard-nassau.md`](analise-dashboard-nassau.md)), a skill de governança do projeto (`.claude/skills/holambra-dashboard`) e a skill recém-instalada `awesome-dashboard-skill` (`.agents/skills/awesome-dashboard-skill`, com symlink em `.claude/skills/`).

---

## 1. Papel de cada skill

O projeto passa a ter **duas skills complementares**. Uma não substitui a outra:

| Skill | Papel | O que decide |
|---|---|---|
| `holambra-dashboard` | **Governança** — 7 etapas com portões e regras R1–R8 | *O que* pode ser calculado e exibido, quando avançar, como validar. **Prevalece em caso de conflito.** |
| `awesome-dashboard-skill` | **Motor de construção** — layout, widgets, tema, ECharts embutido, montagem do HTML único | *Como* o dashboard é montado e estilizado na Etapa 6, e o checklist visual da Etapa 7. |

Na prática: a `awesome-dashboard-skill` **substitui o `/data:build-dashboard` + Chart.js** que a skill Holambra previa para a Etapa 6. As Etapas 1–5 (documentação, recebimento da planilha, exploração, qualidade, especificação analítica) **não mudam**.

```
1 Documentação ─▶ 2 Fonte (GATE R1) ─▶ 3 Exploração ─▶ 4 Qualidade ─▶ 5 Especificação (GATE aprovação)
                                                                              │
                     7 Validação  ◀──  6 Construção com awesome-dashboard-skill ◀┘
                     (testes Holambra + qa-checklist da skill)
```

---

## 2. O que a nova skill traz

| Recurso | Onde está | Uso na Holambra |
|---|---|---|
| ECharts 5 já baixado (`echarts.min.js`, ~1 MB, Apache-2.0) | `assets/vendor/` | Biblioteca **inline** — resolve R6 e a P-04 (ECharts tem **Sankey nativo**) |
| Script de montagem `assemble.mjs` | `scripts/` | Junta template + `data.json` + `config.js` + ECharts num único HTML; recusa `<script src="http…">` |
| Contrato de dados v1 (`#dashboard-data`) | `references/data-contract.md` | Dados num bloco JSON separado do código (corrige o problema nº 3 do Nassau) |
| Layout bento de 12 colunas, 3 densidades | `references/layout.md` | Grade das abas |
| 16 widgets documentados | `references/widgets.md` | KPI card, tabela compacta, ranking, rosca, waterfall, matriz, Sankey… |
| 5 padrões de interação | `references/interactions.md` | Click-to-filter com chip, hover sincronizado, seletor de período |
| 10 temas validados para daltonismo | `assets/themes/tokens.json`, `references/themes.md` | Paleta (P-17) |
| Checklist de QA | `references/qa-checklist.md` | Somado à suíte de testes da Etapa 7 |
| Galeria de estilos | `assets/gallery.html` (~550 KB) | Abrir no navegador para escolher o tema |

---

## 3. Conflitos entre a skill nova e as regras Holambra — e como resolver

| # | A `awesome-dashboard-skill` diz… | Regra Holambra | Resolução |
|---|---|---|---|
| C1 | "Publicável como Artifact" | **R8 Sigilo** | **Nunca publicar.** O HTML fica só em `dist/`, fora de qualquer serviço externo. |
| C2 | Se não houver dados, rascunhar logo | **R1/R2** | Sem planilha real, **não há rascunho**. O "primeiro rascunho imediato" da skill só acontece depois do GATE da Etapa 5. |
| C3 | `assemble.mjs` escapa apenas `</script` no JSON | **R5/R6**: escapar `<`, `>`, `&`, U+2028, U+2029 como `\uXXXX` | O `preparar_dados.py` já grava o `data.json` com esses escapes (o JSON continua válido e o `assemble.mjs` continua funcionando). Teste dedicado na Etapa 7. |
| C4 | Não inclui CSP | **R6**: CSP no `<head>` | Colocar a `<meta http-equiv="Content-Security-Policy" …>` da skill Holambra no `templates/page.html`. Testar que o ECharts roda sob `script-src 'unsafe-inline'`. |
| C5 | Moldura fixa 1440×900 recomendada | Funcionar a partir de **360 px** | Usar a **variante responsiva** prevista em `layout.md` (alturas de faixa relaxadas, colunas caem em telas estreitas). A moldura fixa fica só para print/exportação. |
| C6 | Tabelas e listas montadas como HTML | **R5**: `textContent`, nunca `innerHTML` | No `config.js`, todo texto vindo dos dados é inserido com `document.createElement` + `textContent`. Os templates de `widgets.md` servem só de referência visual. |
| C7 | Agregar acima de ~2.000 linhas / 200 KB | Observações **byte a byte** (R5, P-11) | Agregar todas as métricas; as Observações seguem na granularidade definida na P-11, em tabela paginada própria. Declarar a agregação no rodapé. |
| C8 | Contrato v1 assume KPIs com valor pronto (`kpis[].value`) | Filtros CNPJ/SETOR/ano/natureza recalculam tudo | **Estender o contrato** (a skill permite adicionar campos — §5): enviar um cubo de fatos agregados + o dicionário de métricas; o `config.js` calcula os KPIs no navegador. |
| C9 | KPIs de "carga efetiva" como no Nassau misturam entrada e saída | **R4** e P-06 | Só exibir métricas combinadas aprovadas na Etapa 5, com rótulo "combinada" e fórmula visível no subtítulo do card. |
| C10 | Nome `<tema>-dashboard.html` | Skill Holambra cita `dist/dashboard-holambra.html` | Ambos passam no `assemble.mjs`. Sugestão: adotar `dist/holambra-fiscal-dashboard.html` (convenção da skill) e atualizar a skill Holambra. |
| C11 | Formatação padrão em inglês/chinês | **R7** pt-BR | `meta.locale = "pt-BR"`; formatadores `Intl.NumberFormat('pt-BR')` (R$ 1.234,56 e 12,3%), reaproveitando o padrão do Nassau. Unidades compactas: mil / mi / bi. |

> Estas decisões alteram a Etapa 6 da skill `holambra-dashboard` (Chart.js → ECharts). Sugestão: registrar como **P-19** em `references/pendencias-documentais.md` e aplicar no `SKILL.md` **somente após sua aprovação**.

---

## 4. Estrutura de pastas proposta

```
Holambra/
├── docs/                          # fonte da verdade (cofre Obsidian) — hoje NÃO existe na raiz; recriar/apontar
│   └── 07-especificacao-analitica.md     # saída da Etapa 5 (métricas, regra de natureza, filtros)
├── dados/                         # fora de qualquer publicação (R8)
│   ├── brutos/                    # planilha original + MANIFESTO.md (hash SHA-256)
│   ├── perfil/                    # perfil e relatório de qualidade (só agregados)
│   └── processados/
│       └── data.json              # contrato da skill (estendido) — gerado, nunca editado à mão
├── scripts/
│   ├── preparar_dados.py          # brutos → data.json (normaliza esquema, centavos, escapes R5/R6)
│   ├── qualidade.py               # Etapa 4
│   └── build.sh                   # chama o assemble.mjs da skill
├── templates/
│   ├── page.html                  # layout + CSS do tema + CSP + placeholders <!--DASHBOARD_*-->
│   └── config.js                  # leitura do JSON, filtros, cálculos, opções ECharts, interações
├── tests/                         # suíte da skill Holambra (pytest + Playwright)
└── dist/
    └── holambra-fiscal-dashboard.html
```

Comando de montagem (Etapa 6), com os caminhos da skill:

```bash
node .agents/skills/awesome-dashboard-skill/scripts/assemble.mjs \
  --template templates/page.html \
  --data dados/processados/data.json \
  --config templates/config.js \
  --echarts .agents/skills/awesome-dashboard-skill/assets/vendor/echarts.min.js \
  --out dist/holambra-fiscal-dashboard.html
```

Registrar em `vendor/VERSOES.md` (exigência da skill Holambra) a versão, a licença e o SHA-256 do `echarts.min.js` usado.

---

## 5. Contrato de dados — extensão para o caso fiscal

O contrato v1 da skill (`meta`, `kpis`, `sections`, `linkGroups`, `sources`, `footer`) é mantido. Como a regra de versionamento da skill só permite **adicionar** campos, a proposta acrescenta `dimensoes`, `fatos`, `metricas` e `observacoes`:

```jsonc
{
  "contract": "1",
  "meta": {
    "title": "Holambra — Painel Fiscal",
    "period": "AAAA–AAAA",                       // Etapa 4 / P-15
    "generated_at": "<ISO, gerado pelo script>",
    "source": { "mode": "excel", "label": "<arquivo>.xlsx", "sha256": "<hash do MANIFESTO>" },
    "theme": "crisp",
    "locale": "pt-BR"
  },

  // NOVO — listas de valores para os filtros globais
  "dimensoes": {
    "cnpj":     [{ "id": "…", "rotulo": "…" }],
    "setor":    ["…"],
    "ano":      [2021, 2022],
    "natureza": ["entrada", "saida"],          // R4: sempre presente
    "tributo":  ["ICMS", "PIS", "COFINS"]
  },

  // NOVO — cubo de fatos JÁ AGREGADO no build (valores em centavos inteiros)
  "fatos": {
    "colunas": ["cnpj", "setor", "ano", "natureza", "cfop", "ncm", "uf_origem", "uf_destino", "tributo", "valor_cent"],
    "linhas":  [ /* arrays compactos, um por combinação existente */ ]
  },

  // NOVO — dicionário de métricas aprovado na Etapa 5 (o config.js só calcula o que estiver aqui)
  "metricas": [
    { "id": "creditos", "rotulo": "Créditos (entrada)", "natureza": "entrada", "formula": "sum(valor_cent)", "sentiment_up": "neutral" }
  ],

  // NOVO — Observações exatamente como na fonte (R5), na granularidade da P-11
  "observacoes": { "colunas": ["cnpj", "ano", "…", "texto"], "linhas": [] },

  "kpis": [ { "id": "creditos", "label": "Créditos (entrada)", "metric": "creditos" } ],   // valor calculado em runtime
  "sections": [ /* uma por bloco do layout, com "tab", "widget", "span", "metric", "dims" */ ],
  "linkGroups": [ { "dim": "ano", "sections": ["serie-anual", "tributos-ano"] } ],
  "footer": "Fonte: <arquivo> · SHA-256 <8 primeiros> · gerado em <data>"
}
```

Diferenças em relação ao Nassau:
- **Um cubo, não dezenas.** Os filtros são aplicados somando linhas do cubo no navegador. Nada de recalcular o dataset inteiro para cada classificação (no Nassau isso custou 21,6 MB).
- **Centavos inteiros** (exigência Holambra) — formatação só na exibição.
- **`natureza` obrigatória em toda linha de fato**; o `config.js` recusa somar naturezas diferentes, exceto em métrica marcada `combinada_aprovada`.
- **Nenhum dado de negócio no código** — benefícios, premissas e tabelas auxiliares entram pelo `data.json`, com origem registrada.
- **Sem caminhos locais nem nomes de usuário** em `meta`/`source`.

Meta de tamanho: o HTML final abaixo de **5 MB** (o limite do checklist da skill), incluindo ~1 MB do ECharts.

---

## 6. Layout por aba

As abas vêm da especificação fiscal (`docs/04`), mantida pela skill Holambra. Densidade sugerida: **Standard (linhas de 32–40 px)**, já que o público mistura gestores e analistas. A grade bento de 12 colunas da skill é usada **dentro de cada aba**.

### Estrutura fixa (todas as abas)
| Faixa | Conteúdo | Origem |
|---|---|---|
| Cabeçalho | título, subtítulo, chips de filtro ativos (`CNPJ: Todos ▾`, `Setor`, `Ano`), período | `widgets.md` › Header + `interactions.md` padrão 3 |
| Abas | CNPJ · SETOR · CFOP · NCM · Origem/Destino · Créditos × Débitos · Tabela Consolidada | lição do Nassau (abas + filtros fixos no topo) |
| Linha de KPIs | 4–6 cards `span 2`, **sempre em pares por natureza** ("Créditos (entrada)" / "Débitos (saída)") | `widgets.md` §1 |
| Rodapé | proveniência (arquivo, hash, data) + `TEMA / crisp — excel` | `data-modes.md` › Modo A |

### Mapeamento das seções para widgets

| Aba | Seção | Widget (skill) | Camada |
|---|---|---|---|
| **CNPJ** | Evolução anual entrada × saída por CNPJ | barras agrupadas (sem eixo duplo) | ECharts |
| | Ranking de CNPJs por valor (por natureza) | Ranking §7 | HTML/CSS |
| | Detalhe por CNPJ × tributo | Tabela compacta §6 | HTML |
| **SETOR** | Participação por setor | Rosca §16 (≤5 fatias + "Outros"; senão barras horizontais) | ECharts |
| | Setor × ano | Matriz heatmap §13 | HTML/CSS |
| **CFOP** | Top CFOPs por valor e por tributo, entrada e saída lado a lado | Ranking §7 (substitui os 6 pares barra + pizza do Nassau) | HTML/CSS |
| | Resumo de CFOPs com busca, totais e participação | Tabela compacta §6 (reaproveita o desenho do Nassau) | HTML |
| | Auditoria da regra de natureza por CFOP (regra R3) | `<details>` recolhível, como no Nassau | HTML |
| **NCM** | Top NCMs (por natureza) + descrição | Tabela compacta + ranking | HTML |
| **Origem/Destino** | Fluxo origem → destino (definição na P-13) | **Sankey nativo do ECharts** (substitui ~200 linhas de canvas manual) | ECharts |
| | Ranking de UFs | Ranking §7 | HTML/CSS |
| **Créditos × Débitos** | Créditos e débitos por ano/tributo, em séries separadas | barras lado a lado (nunca empilhadas entre naturezas) | ECharts |
| | Composição do impacto líquido (só se a P-06 for aprovada) | Waterfall §9, rotulado "métrica combinada aprovada" | HTML/CSS |
| | DIFAL / benefícios | Diverging bars §11 | HTML/CSS |
| **Tabela Consolidada** | Tabela completa com Observações exatas (R5) | Tabela paginada, ordenável, com `textContent` | HTML |

Regras de forma da skill que se aplicam: no máximo 5 fatias em rosca, **sem eixo Y duplo**, sem 3D, títulos de seção com a **conclusão** ("Créditos de ICMS caíram 12% em 2024") em vez da dimensão ("Créditos por ano") — desde que a conclusão seja calculada pelo `config.js`, nunca escrita à mão.

### Interações (somente as pré-aprovadas pela skill)
- **Filtros globais** CNPJ / SETOR / ano / natureza (escopo global ou por aba: P-10) → recalculam KPIs e seções a partir do cubo.
- **Click-to-filter** (padrão 3): clicar numa barra de CFOP ou UF aplica o filtro **com chip visível** `CFOP: 5101 ✕`.
- **Hover sincronizado** (padrão 1, `echarts.connect`) entre gráficos anuais da mesma aba.
- **Ordenação de tabelas.**
- Proibido (lista de restrição da skill): drill-down com mais de um nível, arrastar painéis, qualquer coisa que dependa de backend.

---

## 7. Tema e identidade visual (P-17)

1. Abrir `assets/gallery.html` no navegador e escolher um tema pelo visual.
2. **Padrão recomendado: `crisp`** (claro, azul corporativo), neutro enquanto a P-17 estiver aberta.
3. Quando a Holambra fornecer a cor da marca: partir do `crisp`, trocar `accent`/`barHi`/`heat` pela cor da marca e gerar `cat[]` de 4 cores **validado** (procedimento em `themes.md`: faixas de luminância/croma e pares que confundem daltônicos).
4. Disciplina semântica da skill, adaptada ao caso fiscal:
   - `good/bad/warn` só em deltas e status, **nunca como cor de série**;
   - a cor do delta segue o **sentido** da métrica: aumento de crédito aproveitado = bom; aumento de carga/débito = ruim; valor movimentado = neutro (cinza). O sentido de cada métrica fica no dicionário (`sentiment_up`), não no código;
   - **Entrada e Saída têm cores fixas** (`cat[0]` e `cat[1]`) em todo o painel, como o Nassau fazia com navy/dourado.
5. Números com `font-variant-numeric: tabular-nums` em todo lugar.

---

## 8. Roteiro da Etapa 6 com a skill (passo a passo)

Pré-condição: Etapa 5 aprovada (`docs/07-especificacao-analitica.md` com data e aprovador).

| Passo | Skill | Ação | Saída |
|---|---|---|---|
| 6.1 | awesome › Step 1 | `preparar_dados.py`: lê `dados/brutos/`, normaliza o esquema (lição 7 do Nassau), agrega em centavos, aplica a regra de natureza aprovada, escapa caracteres (C3), grava o contrato estendido | `dados/processados/data.json` |
| 6.2 | awesome › Step 2 | Desenhar o layout de cada aba (§6) respeitando o orçamento de altura de `layout.md` | `templates/page.html` (com CSP e placeholders) |
| 6.3 | awesome › Step 3 | `config.js`: leitura do JSON, motor de filtros sobre o cubo, cálculo das métricas do dicionário, opções ECharts e padrões de interação. KPIs, rankings e tabelas em HTML/CSS puro | `templates/config.js` |
| 6.4 | awesome › Step 4 | Aplicar o tema (`tokens.json` → variáveis CSS e objeto de tema do ECharts) | — |
| 6.5 | awesome › assemble | `assemble.mjs` com `--echarts` local | `dist/holambra-fiscal-dashboard.html` |
| 6.6 | awesome › Step 5 | `qa-checklist.md` completo (orçamento de altura, consistência numérica KPI = gráfico = tabela, semântica de cores, ausência de `http(s)://`, < 5 MB) | registro do checklist |

Depois disso, a **Etapa 7** da skill Holambra roda sem alteração: pytest + Playwright (offline, filtros, Observações, reconciliação ao centavo, 360/768/1440 px), `/data:validate-data`, revisão visual e aprovação do usuário. O teste `test_graficos_renderizam_offline` continua válido: o ECharts desenha em `<canvas>` por padrão.

---

## 9. Checklist "não repetir o Nassau"

- [ ] Nenhum `<script src>` / CDN; ECharts inline via `assemble.mjs`
- [ ] Dados apenas em `#dashboard-data`; nenhum literal de dado no `config.js`
- [ ] Um cubo de fatos; nada de pré-cálculo por combinação de filtro; HTML < 5 MB
- [ ] Esquema normalizado no Python, sem funções "tolerantes" no JS
- [ ] Nenhum dado de negócio ou regra por empresa digitado no código
- [ ] Nenhum caminho local / nome de usuário nos metadados
- [ ] Título, cabeçalho e rodapé com o **mesmo** cliente; data de geração automática
- [ ] Sem imagens ocultas ou não usadas embutidas
- [ ] Classes de altura derivadas do orçamento de `layout.md` (nada de `h220` = 260 px)
- [ ] `textContent` em todo texto vindo da fonte
- [ ] Todas as seções respeitam os mesmos filtros (nada "fixo em 2026" sem aviso)
- [ ] Mantidos do Nassau: pares Entrada/Saída, rótulos de período dinâmicos, avisos metodológicos, portões, auditoria recolhível, mensagem "Sem dados para os filtros selecionados"

---

## 10. Decisões pendentes (do usuário)

| ID | Decisão | Bloqueia |
|---|---|---|
| **P-19 (nova)** | Aprovar a troca Chart.js → ECharts via `awesome-dashboard-skill` na Etapa 6 e atualizar o `SKILL.md` da Holambra (inclui o C10, nome do arquivo) | Etapa 6 |
| **P-20 (nova)** | Aprovar a extensão do contrato de dados (§5) | Etapa 6 |
| **P-21 (nova)** | A pasta `docs/` citada como fonte da verdade não está na raiz do repositório: localizar ou recriar | Etapa 1 |
| P-04 | Fica resolvida pela P-19 (Sankey nativo do ECharts) | — |
| P-06, P-10, P-11, P-13, P-15 | Seguem abertas e são pré-requisito da especificação (Etapa 5) | Etapa 5 |
| P-17 | Tema: `crisp` provisório até a cor da marca ser definida | não bloqueante |

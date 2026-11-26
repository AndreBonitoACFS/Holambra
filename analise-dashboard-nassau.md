# Análise do HTML de referência — "Dashboard - Projeções Nassau.html"

> Documento de engenharia reversa do dashboard usado como exemplo. Objetivo: entender **como foi construído** e **o que reaproveitar ou evitar** no dashboard da Holambra.
> Análise feita em 2026-11-24. Nenhum código foi executado; o arquivo foi lido estaticamente.
> Por sigilo (regra R8 da skill `holambra-dashboard`), este documento descreve **estruturas e esquemas**, não reproduz valores fiscais, CNPJs ou linhas reais.

---

## 1. Visão geral

| Item | Valor |
|---|---|
| Arquivo | `Dashboard - Projeções Nassau.html` |
| Tamanho | **39,6 MB**, 4.978 linhas |
| Cliente no `<title>` / cabeçalho | "Grupo João Santos — Impactos da Reforma Tributária sobre o Consumo" |
| Cliente no rodapé | "Cimento Nassau — Análise de Impacto da Reforma Tributária" |
| Autoria declarada | ACFS Consultoria + Salomão Advogados (logos no cabeçalho) |
| Gerado em | 30/04/2026 18:11 (texto fixo no rodapé) |
| Biblioteca de gráficos | **Chart.js 4.4.3 via CDN** (jsDelivr) — o único recurso externo |
| Empresas (estabelecimentos) | 7 |
| Período histórico | 2019–2025 |
| Período projetado | 2026–2033 (transição da reforma tributária: IBS/CBS conforme LC 214/2024) |
| Componentes | 2 abas, 36 cards de KPI, **55 `<canvas>`** (gráficos), 10 tabelas |

É um **único HTML autocontido** (exceto pelo Chart.js) gerado por um pipeline externo (provavelmente Python/pandas a partir de planilhas `.xlsx` por empresa) que **despeja os dados já agregados como constantes JavaScript** dentro do arquivo. A interatividade é toda client-side: filtros alteram um objeto `state` e funções `build*()` redesenham os gráficos.

---

## 2. Anatomia do arquivo (mapa de linhas)

| Linhas | Bloco | Conteúdo |
|---|---|---|
| 1–7 | `<head>` | charset, viewport, `<title>`, `<script src>` do Chart.js (CDN) |
| 8–259 | `<style>` | ~250 linhas de CSS: tokens em `:root`, componentes, responsividade |
| 261–281 | Cabeçalho | logos (JPEG base64 de ~184 KB + SVG inline) e título |
| 283–355 | Controles fixos (sticky) | barra de filtros + botões de aba |
| 357–733 | **Aba 1 — Cenário Atual** (`#panel-atual`) | KPIs, módulo de benefícios, seções A1…A8 |
| 735–1096 | **Aba 2 — Projeções 2026–2033** (`#panel-proj`) | portão de ano-base, KPIs, auditoria CFOP, benefícios, seções B1…B7 |
| 1098–1108 | Rodapé | proveniência + data de geração + aviso "Requer conexão para carregar Chart.js" |
| 1110–1203 | **Dados** (`<script>`) | 13 constantes JS com os dados, cadastro de benefícios, `state`, paleta |
| 1205–4973 | **Lógica** | utilitários, registro de gráficos, filtros, cálculos, `build*()`, render, init |
| 4975 | Boot | `window.addEventListener('load', init)` |

### Composição do peso (39,6 MB)

| Bloco | Tamanho | % |
|---|---|---|
| `CLASSIFICACAO_OPERACAO_DATA` | 21,6 MB | 55% |
| `RELACOES_ATUAL_TIPO_ANO` | 8,2 MB | 21% |
| `NCM_ATUAL_TIPO_ANO` | 6,5 MB | 16% |
| `MUNICIPIOS_ATUAL_TIPO_ANO` | 1,3 MB | 3% |
| `CFOP_VALIDACAO_PROJECAO` | 0,55 MB | 1,4% |
| `CFOP_ATUAL_TIPO_ANO` | 0,44 MB | 1,1% |
| Imagens base64 (2 logos, uma delas **oculta por CSS**) | 0,28 MB | 0,7% |
| `DADOS_PROJ`, `CFOP_CLASSIFICACAO_DIM`, `CFOP_TAX_INDEX`, `DADOS_ATUAL`, etc. | ~0,45 MB | 1,1% |
| CSS + HTML + JS de lógica | ~0,3 MB | <1% |

**Conclusão:** 99% do arquivo é dado pré-agregado. O código em si é pequeno; o peso vem de **cubos pré-calculados redundantes** (ver §8).

---

## 3. Camada visual (CSS)

### 3.1 Tokens de cor (`:root`)
Paleta institucional azul-marinho + dourado:

| Token | Uso |
|---|---|
| `--navy`, `--navy-2` | cabeçalho, rodapé, títulos, série "Entrada" |
| `--gold`, `--gold-2` | borda dos KPIs, destaque, série "Saída", foco de inputs |
| `--ink`, `--muted`, `--line`, `--soft`, `--white` | texto, texto secundário, divisórias, fundo da página |
| `--ok`, `--danger` | semântica positiva/negativa (margem, tendência) |

Gráficos usam paletas fixas em JS: `EMP_COLORS` (7 cores, uma por empresa), `TAX_COLORS` (6, uma por tributo), `PROJ_COLORS` (8, inclui IBS e CBS).

### 3.2 Componentes
| Classe | Papel |
|---|---|
| `.header` | faixa navy com borda dourada; logos + `h1` |
| `.sticky-controls` | filtros + abas ficam presos no topo ao rolar |
| `.filters-bar` / `.filter-group` | selects globais; grupos marcados com `data-filter-scope` (`atual`, `beneficio`, `cfop`) para aparecer/sumir conforme a aba |
| `.classification-picker` | multiselect customizado (botão + menu com checkboxes, "Todas"/"Limpar") |
| `.tabs` / `.tab-btn` / `.tab-panel` | abas por `display:none/block` |
| `.kpi-row` / `.kpi-card` | grade `auto-fit minmax(230px,1fr)`; variantes de cor (`green`, `grey`, `warn`, `blue`) e de tendência (`trend-positive/negative/neutral`) |
| `.section-hdr` | título de seção em caixa alta |
| `.chart-row-2` (2fr/1fr), `.chart-row-eq` (1fr/1fr), `.chart-row-3`, `.chart-full` | grades de gráficos |
| `.chart-card` + `.chart-wrap.hNNN` | cartão branco + contêiner de altura fixa para o `<canvas>` |
| `table.dash`, `.cfop-summary`, `.tbl-wrap` | tabelas densas, números à direita com `tabular-nums`, rolagem horizontal própria |
| `.sankey-*`, `.municipio-*` | blocos específicos da análise geográfica |
| `.consolidated-warning`, `.proj-warning`, `.proj-gate`, `.method-note` | avisos metodológicos e portões (conteúdo bloqueado até escolher filtro) |
| `details.cfop-audit-card` | seção recolhível ("Abrir auditoria / Fechar auditoria") |

### 3.3 Responsividade
Dois breakpoints: `≤900px` (todas as grades viram 1 coluna, cabeçalho empilha) e `≤560px` (gráficos mais baixos). Tabelas rolam dentro de `.tbl-wrap`.

---

## 4. Layout e conteúdo

### 4.1 Barra de filtros global (sticky)
| Filtro | `id` | Aparece em | Efeito |
|---|---|---|---|
| Empresa | `filter-empresa` | ambas | "Todas" ou 1 das 7 empresas |
| Tipo de Operação | `filter-tipo` | ambas | Entradas e Saídas / Entrada / Saída |
| Cenário dos benefícios | `filter-cenario-beneficios` | se a empresa tem benefício | Comparativo / Com / Sem benefícios |
| Período do impacto | `filter-mostrar-impacto` | só Projeções | Histórico / Projetado / Ambos |
| Ano da operação | `filter-ano-operacao` | só Cenário Atual | Todos ou um ano 2019–2025 |
| Classificação da Operação | multiselect | ambas | 24 classificações de CFOP (insumos, frete, devoluções…) |
| (ocultos) Considerar benefícios, Ano-base do benefício | `data-filter-advanced` | nunca visíveis | controles avançados mantidos no código |

### 4.2 Aba 1 — Cenário Atual (2019–2025)
1. **3 linhas de KPIs (9 cards):** valor total de entradas/saídas, margem bruta de saídas; tributos destacados nas entradas/saídas, carga efetiva bruta; valor líquido de entradas/saídas, carga efetiva líquida. Rótulos recebem o período dinamicamente (`(2019-2025)` ou o ano filtrado).
2. **Módulo de Benefícios Fiscais de ICMS** (só para empresas com benefício): 6 KPIs, gráfico de linha antes/depois, barras de composição anual, gráfico "ponte" (original → redução → final), tabela detalhada com subfiltro de ano e texto de conclusão gerado.
3. **A1** — valor das operações por ano (barras empilhadas entrada/saída).
4. **Carga líquida** — variação anual (p.p.) e evolução anual (%).
5. **A2** — composição por tributo (barras empilhadas) + legenda com totais; **A4** — rosca entrada × saída.
6. **A8 — CFOPs:** 6 gráficos (mais movimentados, mais tributados, carga proporcional — cada um para entrada e saída, com barra + pizza) + tabela-resumo com busca, filtro de tipo, totais em `tfoot` e barra de participação.
7. **A5 — NCMs:** tabela Top + pizza, para entrada e saída.
8. **A6 — Top 10 fornecedores e clientes** (barras horizontais com tooltip detalhando tributos).
9. **A7 — Geografia:** 4 mini-KPIs, **2 Sankeys desenhados à mão em canvas** (fluxo econômico UF origem → destino; tributos por UF de destino), 3 rankings (UF origem, UF destino, tributo); análise de **municípios** com 3 sub-abas (Entradas / Saídas / Consolidada + aviso metodológico), busca, cards de destaque, 2 rankings e tabela com barras inline.

### 4.3 Aba 2 — Projeções 2026–2033
1. **Portão:** o conteúdo fica bloqueado (`.proj-content.locked`) até o usuário escolher um **ano-base** (2019–2025); o ano-base também vira o ano-base do benefício fiscal.
2. **3 linhas de KPIs** espelhando a Aba 1, para o ano projetado escolhido.
3. **Auditoria da classificação de CFOPs** (recolhível): 6 KPIs por "bucket" (base de débitos, base de créditos, crédito condicionado, ajustes redutores, excluídos, não classificados) + tabela com regra, bucket, base IBS/CBS.
4. **Módulo de benefícios projetados** (mesmos componentes da Aba 1, com fatores de transição do ICMS: 100% até 2028, 90%, 80%, 70%, 60%, 0% em 2033).
5. **B2** composição por tributo projetado; **B3** regime atual (extintos) × novo regime (IBS+CBS); carga líquida projetada (variação e evolução); composição e entrada × saída projetadas; **B1** evolução por estabelecimento + total do grupo.
6. CFOPs projetados (mesmo conjunto de 6 gráficos + tabela da Aba 1).
7. NCMs, fornecedores/clientes, UFs e municípios — **fixos em 2026** (aviso `method-note`: o objeto consolidado só tem esse ano).

### 4.4 Rodapé
Proveniência fixa: fonte, base legal (LC 214/2024), data de geração e consultoria.

---

## 5. Camada de dados (constantes JS embutidas)

Todos os dados estão em **literais JavaScript** (`const X = {...}`), não em um bloco JSON separado. As chaves seguem o padrão **empresa → ano → tipo (Entrada/Saída) → linhas**.

| Constante | Forma | Conteúdo |
|---|---|---|
| `DADOS_ATUAL` | objeto | `anos`, `empresas`, KPIs globais, e blocos nomeados pelos gráficos: `A1` (empresa→ano→valor), `A1_tipo`, `A2` (empresa→ano→{icms, icms_st, iss, ipi, pis, cofins}), `A3`, `A4`, `A5` (top NCM), `A6` (top fornecedores/clientes), `A7` (UFs/municípios), `A8` (top CFOP) |
| `CFOP_TAX_INDEX` | empresa→cfop→{valor_total, carga_total, tributos…} | índice de CFOP por empresa |
| `DADOS_PROJ` | objeto | `anos` 2026–2033, blocos `B1`…`B8` e **`por_ano_base`** (o conjunto B1–B8 repetido para cada um dos 7 anos-base) |
| `BENEFICIOS_FISCAIS` | array de linhas **digitadas à mão** | empresa, ano, benefício bruto, ajustes desfavoráveis, líquido, natureza, observação |
| `BENEFICIOS_PREMISSAS` | objeto | anos-base, fatores de transição do ICMS 2026–2033, compensação do fundo = 0 |
| `CFOP_VALIDACAO_PROJECAO` | objeto | metadados da fonte, contagem de linhas processadas (~1,6 milhão), filtros, resumo por bucket/grupo e `por_cfop` (175 CFOPs × anos) |
| `CFOP_CLASSIFICACAO_DIM` | cfop→12 atributos | dimensão de CFOP (classificação, grupo, tag operacional, tipo de impacto, se entra na projeção, tratamento no cálculo…) |
| `CLASSIFICACAO_OPERACAO_DATA` | objeto | `cfop_map` (cfop→classificação) e **`current`/`projection`: todos os cubos acima repetidos para cada uma das 24 classificações** |
| `CARGA_ATUAL_TIPO_ANO` | empresa→ano→{Entrada, Saída} | carga por natureza |
| `CFOP_ATUAL_TIPO_ANO` | empresa→ano→tipo→[linhas de CFOP] | detalhe de CFOP |
| `NCM_ATUAL_TIPO_ANO` | empresa→ano→tipo→[linhas de NCM] | detalhe de NCM (centenas de linhas por célula) |
| `RELACOES_ATUAL_TIPO_ANO` | empresa→ano→{fornecedores, clientes, uf_fluxos} | detalhe por parceiro (com CNPJ e razão social) |
| `MUNICIPIOS_ATUAL_TIPO_ANO` | empresa→ano→tipo→[linhas de município] | detalhe geográfico |

**Como o filtro de "Classificação da Operação" funciona:** quando há classificações marcadas, as funções `getActive*()` deixam de ler o cubo padrão e passam a **somar (merge profundo numérico)** os cubos pré-calculados de cada classificação selecionada (`mergeNumericDeep`). Daí os 21,6 MB: o dataset inteiro existe 1× "geral" + 1× fatiado por classificação.

---

## 6. Camada lógica (JavaScript)

### 6.1 Organização
O script é um único arquivo procedural, dividido por banners de comentário:

| Bloco | Responsabilidade |
|---|---|
| `STATE` | objeto global `state` (empresa, tipo, aba, ano-base, ano projetado, cenário de benefícios, ano da operação, visão de municípios, classificações selecionadas) |
| `UTILS` | formatadores `Intl` pt-BR (`fmt` moeda, `fmtM`/`fmtK` compactos, `fmtPct`, `fmtRatio`, `fmtN`), `esc()` contra injeção HTML, `roundMoney`, normalização de nomes de município/NCM |
| `CHART REGISTRY` | dicionário `charts{}` + `destroyChart(id)` (destrói e recria a cada render); defaults de tooltip; **3 plugins Chart.js próprios**: `noDataMessage` ("Sem dados para os filtros selecionados"), `doughnutCenterText` (total no centro da rosca), `chartValueLabels` (rótulos de valor sobre barras/linhas) |
| `FILTER HELPERS` | `getEmpresas()`, `getTiposSelecionados()`, `getAnosOperacaoSelecionados()`, rótulos de período, leitura tolerante de "Saída"/"Saida" (`getTipoSeries`) |
| `BENEFICIOS FISCAIS - CALCULOS` | `getBeneficioInfo()` (histórico efetivo × projeção por fator), `calcularBeneficioRow()` (montante original, impacto, montante final, alíquotas) |
| `KPIs — ATUAL` / `KPIs — PROJEÇÕES` | escrevem `textContent` em cada card e trocam classes de tendência |
| `A1…A8`, `B1…B7` | um `build*()` por gráfico/seção: monta `datasets` a partir dos cubos filtrados e instancia `new Chart(...)` |
| `DIMENSÃO CFOP — FILTROS E AUDITORIA` | multiselect de classificação, enriquecimento de linhas, tabela de auditoria |
| `drawExecutiveSankey()` | **Sankey implementado do zero em Canvas 2D** (~200 linhas), com agrupamento de categorias pequenas em "Outros" |
| `RENDER` | `renderAtual()` e `renderProjecoes()` chamam todos os `build*()` da aba |
| `TAB SWITCH` / `INIT` | `switchTab()`; `init()` popula selects, registra listeners e abre a aba "atual" |

### 6.2 Fluxo de execução
```
load → init()
        ├─ popula selects (empresas, anos, anos-base, classificações)
        ├─ registra listeners: change → atualiza state → renderAtual() | renderProjecoes()
        └─ switchTab('atual')
renderAtual()     = updateHeaderControls → updateKPIsAtual → benefícios → buildA1 … buildA7
renderProjecoes() = portão do ano-base → updateKPIsProj → B1/B2/B3 → auditoria CFOP → benefícios
```
Não há estado incremental: **cada mudança de filtro redesenha a aba inteira** (destrói e recria todos os gráficos).

### 6.3 Fórmulas dos KPIs (como estão no código)
| KPI | Fórmula |
|---|---|
| Margem bruta de saídas | (valor saídas − valor entradas) / valor entradas |
| Carga tributária efetiva bruta | (tributos saídas − tributos entradas) / valor saídas |
| Valor líquido (entrada ou saída) | valor total − tributos destacados |
| Carga tributária efetiva líquida | (tributos saídas − tributos entradas) / valor líquido das saídas |
| Benefício líquido | benefício bruto − DIFAL/ajustes desfavoráveis |
| Montante após benefícios | montante original (ICMS+ICMS-ST+IPI+PIS+COFINS) − benefício líquido − compensação do fundo (0) |
| Benefício projetado | (bruto − ajustes) do ano-base × fator de transição do ICMS do ano |

Observação: várias métricas **combinam entrada e saída** (ex.: carga efetiva). Na Holambra isso esbarra na regra R4 ("nunca somar entrada com saída") e na pendência P-06 — só pode existir com fórmula aprovada e rótulo explícito.

---

## 7. Pontos fortes (vale reaproveitar)

1. **Natureza da operação como dimensão de primeira classe** — quase todo bloco vem em pares Entrada/Saída; a visão "Consolidada" de municípios traz aviso metodológico explícito.
2. **Rótulos dinâmicos de período** nos títulos e KPIs (o usuário sempre sabe que recorte está vendo).
3. **Avisos metodológicos visíveis** (`consolidated-warning`, `method-note`, `proj-gate`) em vez de esconder limitações.
4. **Portão de projeção**: obriga a escolha consciente do ano-base antes de mostrar números projetados.
5. **Auditoria de CFOP** recolhível: transparência sobre o que entra/sai da base de cálculo.
6. **Plugin "Sem dados"** em todos os gráficos — nenhum gráfico vazio sem explicação.
7. **Tabelas densas e bem formatadas**: números à direita, `tabular-nums`, totais em `tfoot`, barras de participação inline, busca.
8. **Formatação pt-BR consistente** via `Intl.NumberFormat` (R$ 1.234,56).
9. **Premissas documentadas no próprio código** (comentário numerado acima de `BENEFICIOS_FISCAIS`).
10. **Escape de HTML** (`esc()`) nas tabelas montadas com template string.

---

## 8. Problemas e dívidas técnicas (evitar na Holambra)

| # | Problema | Impacto | Regra Holambra afetada |
|---|---|---|---|
| 1 | **Chart.js via CDN** (rodapé até avisa "Requer conexão") | Abre em branco offline ou sob CSP | R6 |
| 2 | **39,6 MB**, 55% em cubos repetidos por classificação | Abertura lenta, alto consumo de memória, difícil de enviar por e-mail | — (boa prática: agregar e filtrar em runtime) |
| 3 | Dados como **literais JS** misturados com o código | Impossível trocar dados sem regenerar o script; difícil auditar/testar | R6 (exige bloco JSON) |
| 4 | **Dados de negócio digitados à mão no código** (`BENEFICIOS_FISCAIS`) e **regras específicas por empresa em `if`** (ex.: tratamento especial de uma empresa para um ano) | Não reproduzível a partir da fonte; risco de erro silencioso | R1/R2 (rastreabilidade) |
| 5 | **Caminhos locais do Windows com nome de usuário** embutidos nos metadados (`fonte_classificacao`) | Vazamento de informação pessoal/organizacional | R8 |
| 6 | **Identidade inconsistente**: título "Grupo João Santos", rodapé "Cimento Nassau" | Indício de template copiado sem revisão | R7 (clareza) |
| 7 | **Esquemas inconsistentes entre empresas** (ex.: `uf` × `uf_participante`, `tipo` × `tipo_operacao`; uma empresa com ano `"0"`; "Saída"/"Saida") — o JS compensa com funções tolerantes | Bugs sutis de agregação | R4/R5 (qualidade) |
| 8 | **Logo de ~94 KB embutido e oculto** por CSS (`.header>img{display:none}`) | Peso morto | — |
| 9 | Classes de altura com nome enganoso (`h220` = 260px, `h350` = 420px) e **classe `h380` usada mas não definida** | Layout imprevisível | — |
| 10 | Uso de `innerHTML` (22 ocorrências), ainda que com `esc()` | Superfície de injeção | R5 (exige `textContent`) |
| 11 | **Sankey feito à mão** em canvas (~200 linhas) | Código longo, sem interatividade nativa, difícil de testar | P-04 |
| 12 | Blocos de projeção "fixos em 2026" enquanto o resto segue o filtro de ano | Inconsistência entre seções | R7 |
| 13 | Código duplicado (ex.: laço `data-filter-scope="cfop"` repetido em `updateHeaderControls`) e controles avançados ocultos mantidos | Manutenção difícil | — |
| 14 | Destrói/recria todos os gráficos a cada filtro | Lentidão perceptível com 55 gráficos | — |
| 15 | Data de geração fixa digitada no rodapé | Proveniência não confiável | R7 |
| 16 | Dados fiscais reais nominais (CNPJ, razão social de parceiros) no arquivo | Arquivo é sensível por inteiro | R8 |

---

## 9. Lições para o dashboard da Holambra

1. **Separar dados e renderização**: dados num único `<script type="application/json">`, código só lê esse bloco.
2. **Biblioteca embutida**, nunca CDN; preferir uma lib com Sankey nativo (ECharts) a escrever Sankey à mão.
3. **Agregar no build, filtrar no navegador**: enviar um "cubo" fato enxuto (empresa × ano × natureza × CFOP/NCM/UF…) e somar em runtime, em vez de pré-calcular cada combinação de filtro.
4. **Normalizar o esquema no pipeline** (nomes de colunas, "Saída", anos), não no JavaScript.
5. **Nada de dado de negócio no código**: benefícios, premissas e fatores vêm de arquivos de entrada versionados e registrados.
6. **Manter o que funciona**: pares Entrada/Saída, rótulos de período dinâmicos, avisos metodológicos, portões, auditoria recolhível, mensagem "Sem dados", tabelas densas com totais.
7. **Proveniência gerada automaticamente** (arquivo-fonte, hash, data de geração) no rodapé.

O passo a passo de como aplicar isso com a nova skill está em [`guia-dashboard-holambra-awesome-skill.md`](guia-dashboard-holambra-awesome-skill.md).

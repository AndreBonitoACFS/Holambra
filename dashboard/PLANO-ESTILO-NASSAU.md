# Plano · Holambra com o esqueleto da Nassau (design moderno)

Data: 25/11/2026. Objetivo: reproduzir a estrutura do `Dashboard - Projeções Nassau.html` (abas, ordem das seções, filtros, tipos de gráfico) com os dados do pacote v2 da Holambra e o tema moderno.

## Decisões do André

1. Seções da Nassau sem dado na Holambra **ficam no layout com aviso** "Sem dado na fonte da Holambra".
2. Conteúdo exclusivo da Holambra vai para uma **3ª aba no fim** (Precificação e fretes).
3. KPIs que somam entrada com saída (margem bruta, carga efetiva bruta/líquida) ficam como **card "pendente"**, sem número, até a fórmula ser aprovada (R4/P-06).

## Arquitetura

- Engine atual + nova config `dashboard.nassau.config.json` → `dist/holambra-estilo-nassau.html`. A entrega atual não muda.
- Tema: `tema-moderno.py`, `movimento.css/js`, `claro.css`. As abas viram a navegação lateral e as seções A1…B7 viram o índice.
- Filtros: Empresa → `escopo` · Tipo de Operação → `fluxo` · Classificação da Operação → multiselect de `natureza` · Ano → fixo em 2025 · Ano projetado → 2027–2033 · portão de ano-base → portão de cenário (opção/política/eixo).

## Mapa de seções

| Nassau | Holambra | Fonte |
|---|---|---|
| **Aba 1 · Cenário Atual** | | |
| KPIs valor entradas/saídas, tributos destacados, valor líquido | direto | `historico_2025` |
| KPIs margem bruta, carga efetiva bruta/líquida | pendente (R4) | — |
| Benefícios fiscais ICMS | aviso sem dado | — |
| A1 valor por ano | 2025 por fluxo (adaptado) | `historico_2025` |
| Carga líquida: variação/evolução anual | aviso sem dado (1 ano) | — |
| A2 composição por tributo | direto | `historico_2025` |
| A4 rosca entrada × saída | sem total no centro (R4) | `historico_2025` |
| A8 CFOPs mais movimentados + tabela | direto | `rankings_top10/bases` (cfop) |
| A8 CFOPs mais tributados / carga proporcional | retirados em 26/11 (sem tributos por CFOP na fonte) | — |
| A5 NCMs top + pizza | direto (+ ABC) | `rankings_top10` (ncm), `ncm_abc` |
| A6 Top 10 fornecedores/clientes | direto, pseudônimos, tooltip sem tributos | `rankings_top10` (participante) |
| A7 Sankey UF origem → destino + rankings UF | direto | `origem_destino_2025` |
| A7 tributos por UF / municípios | aviso sem dado | — |
| **Aba 2 · Projeções 2027–2033** | | |
| Portão de ano-base | portão de cenário | `cenarios` |
| KPIs projetados | débito, crédito potencial, saldo, legados | `fechamento_2027_2033` |
| Auditoria CFOP / benefícios projetados | aviso sem dado | — |
| B2 composição por tributo projetado | direto | `projecao_familia` |
| B3 regime atual × IBS+CBS | legados × debito_ibscbs | `fechamento_2027_2033` |
| Carga líquida projetada | saldo simulado; carga integral em aberto | `fechamento_2027_2033` |
| B1 por estabelecimento + total | Consolidado da fonte, sem somar unidades | `fechamento_2027_2033` |
| CFOP/NCM/UF projetados | aviso sem dado | — |
| **Aba 3 · Precificação e fretes (extra)** | componentes atuais | fretes_*, coorte 113, preço pareado, margem PJ, rastreado |

## Etapas

1. ✅ (25/11) Config com as 2 abas da Nassau + a aba extra, reaproveitando os componentes existentes; card de aviso "sem dado" e card "pendente".
2. ✅ (25/11) Componentes novos: barras+pizza de CFOP no formato da Nassau, rankings de UF, tabela-resumo de CFOP com busca e totais, portão de cenário.
3. ✅ (25/11) Aplicar o tema moderno e a camada de movimento ao novo HTML.
4. ✅ (26/11) Testes: E2E atuais adaptados + teste de paridade de estrutura (ordem e quantidade de seções contra a Nassau, sem ler os valores da Nassau).
5. ✅ (26/11) Comparação lado a lado (capturas de tela) e nota de entrega.

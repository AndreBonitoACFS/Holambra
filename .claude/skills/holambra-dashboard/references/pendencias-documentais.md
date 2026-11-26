# Pendências Documentais

Levantamento feito em 2026-10-08 a partir da leitura de `docs/00` a `docs/06`. Referência vigente: **especificação fiscal de 2026-09-21** (`docs/04` + `docs/06`).

Status possíveis: `aberta`, `aprovada` (correção aceita e aplicada em docs/), `adiada` (usuário decidiu postergar), `descartada`.
Coluna "Bloqueia" = primeira etapa da skill que não pode avançar enquanto a pendência estiver aberta.

## Resumo

| ID | Tema | Tipo | Bloqueia | Status |
|---|---|---|---|---|
| P-01 | Título e escopo de `docs/00` ainda descrevem "dashboard operacional" com 3 visuais por público | Conflito | Etapa 1 | aberta |
| P-02 | `docs/01` (públicos) concorre com `docs/04` (abas fiscais) | Conflito | Etapa 5 | aberta |
| P-03 | `docs/06` R1 e `docs/04` toleram CDN; novo requisito exige zero rede | Conflito | Etapa 6 | aberta |
| P-04 | Biblioteca do Sankey e forma de embutir offline | Decisão | Etapa 6 | aberta |
| P-05 | `docs/05` prevê protótipo com dados de amostra; agora é proibido | Conflito | Etapa 1 | aberta |
| P-06 | "Impacto Líquido Anual" e "Montante após benefícios" podem combinar entrada e saída, em choque com a regra "nunca somar" | Lacuna crítica | Etapa 5 | aberta |
| P-07 | Regra de derivação entrada/saída por CFOP não está validada | Lacuna crítica | Etapa 5 | aberta |
| P-08 | Listas de KPIs divergem entre `docs/03` e `docs/04`; natureza do DIFAL indefinida | Conflito | Etapa 5 | aberta |
| P-09 | Grafo em `graphify-out/` reflete a versão antiga (públicos, `cooperado_id`) | Desatualização | — | aberta |
| P-10 | Filtros CNPJ/SETOR globais ou por aba | Decisão | Etapa 5 | aberta |
| P-11 | Como preservar Observações "exatamente como na fonte" em visões agregadas | Lacuna crítica | Etapa 5 | aberta |
| P-12 | "Variação percentual vs. período de referência" sem período definido | Lacuna | Etapa 5 | aberta |
| P-13 | Sankey: o que são Origem e Destino | Lacuna | Etapa 5 | aberta |
| P-14 | Descrições de CFOP/NCM (regra de clareza) podem vir de tabela oficial externa à planilha? | Decisão | Etapa 6 | aberta |
| P-15 | Quais 5 anos (intervalo exato) | Lacuna | Etapa 4 | aberta |
| P-16 | Referência ao comando `/data:validate`, que não existe (`/data:validate-data`) | Ajuste | — | aberta |
| P-17 | Paleta e identidade visual da Holambra | Decisão | Etapa 6 (não bloqueante: usar paleta neutra) | aberta |
| P-18 | Atualização periódica dos dados vs. snapshot | Decisão | — (fora do escopo atual) | adiada |

---

## Detalhamento e correções propostas

### P-01 — `docs/00-visao-geral.md` desatualizado
- **Conflito:** o título é "Dashboard Operacional", o objetivo fala em "toda a operação" e o escopo prevê "Fase de teste: 3 visuais, um para cada público". A atualização de 21/09 está só num parágrafo final.
- **Correção proposta:** renomear para "Dashboard Fiscal/Tributário Holambra", reescrever Objetivo e Escopo com as abas fiscais e mover a framing por público para uma seção "Histórico".

### P-02 — Framing por público vs. abas fiscais
- **Conflito:** `docs/01` define abas Executivo, Operacional e Cooperado; `docs/04` define CNPJ, SETOR, CFOP, NCM, Origem/Destino, Comparativo e Consolidada.
- **Correção proposta:** marcar `docs/01` com um aviso no topo ("Substituído pela especificação fiscal de 2026-09-21 — mantido como histórico").
- **Decisão do usuário:** a visão por público continua existindo (ex.: KPIs executivos no topo) ou foi totalmente substituída?

### P-03 — CDN vs. zero rede
- **Conflito:** `docs/06` regra 1 diz que o "único recurso externo tolerado: o CDN do Chart.js", e `docs/04` aceita a lib Sankey via CDN. O requisito atual é **nenhuma requisição de rede em runtime**.
- **Correção proposta:** reescrever a regra 1 de `docs/06`: "Zero requisições de rede em runtime. Dados, CSS, JS e bibliotecas (Chart.js, Sankey) embutidos inline no HTML". Ajustar a seção Sankey de `docs/04` da mesma forma.

### P-04 — Biblioteca Sankey offline
- **Recomendação:** Chart.js 4.x + `chartjs-chart-sankey`, ambos MIT, embutidos inline a partir de `vendor/` com versão e hash registrados. Somam ~210 KB e reaproveitam a mesma API dos demais gráficos.
- **Alternativa:** D3 + d3-sankey (mais flexível, porém mais código próprio e mais peso).
- **Decisão do usuário:** confirmar a recomendação.

### P-05 — Protótipo com dados de amostra
- **Conflito:** `docs/05`, plano de ação passo 3, diz "Construir protótipo do dashboard com dados de amostra". O padrão do `/data:build-dashboard` também gera dados de exemplo. Ambos agora são proibidos.
- **Correção proposta:** substituir o passo 3 por "Especificação analítica aprovada (docs/07)" e o passo 5 ("substituir dados de amostra") por "Construção com dados reais".

### P-06 — Métricas que combinam entrada e saída ⚠️
- **Conflito:** "Impacto Líquido Anual" e "Montante após benefícios e ajustes" provavelmente envolvem débitos − créditos (apuração) ou valores de ambas as naturezas. `docs/06` regra 2 proíbe somar entrada com saída "em nenhuma agregação, KPI ou gráfico".
- **Pergunta ao usuário:** a regra proíbe apenas **somar volumes** das duas naturezas (ex.: total de operações = entradas + saídas) ou também proíbe **saldos de apuração** (débito − crédito)? Se o saldo é permitido, a fórmula exata de cada métrica precisa ser definida, e a métrica deve ser rotulada como "saldo" e exibida separada dos totais por natureza.
- **Sem essa resposta, as duas métricas não são construídas.**

### P-07 — Regra entrada/saída por CFOP ⚠️
- **Lacuna:** `docs/02` e `docs/05` cogitam derivar a natureza do CFOP, mas nenhuma regra foi validada.
- **Proposta para validação:** primeiro dígito 1/2/3 = entrada; 5/6/7 = saída. A aprovação também precisa cobrir as exceções:
  - Devoluções (ex.: 1.201/1.202 devolução de venda são entradas que estornam saídas; 5.201/5.202 são saídas que estornam entradas): classificar pelo fluxo físico ou pelo efeito econômico?
  - Remessas e retornos (industrialização, conserto, demonstração, armazenagem), que não geram crédito/débito, entram nos totais?
  - Transferências entre CNPJs do próprio grupo: contar nos dois lados ou eliminar?
- **Preferência:** se a planilha já trouxer a natureza marcada, usar a coluna da fonte e tratar o CFOP apenas como verificação cruzada.

### P-08 — KPIs divergentes e natureza do DIFAL
- **Conflito:** `docs/03` inclui "Montante após benefícios e ajustes" nos KPIs de topo; `docs/04` não inclui.
- **Lacuna:** o DIFAL pode surgir na entrada (uso e consumo, ativo imobilizado) e na saída (venda interestadual a não contribuinte). "Total DIFAL" como KPI único pode violar a regra 2.
- **Correção proposta:** unificar a lista de KPIs em `docs/04`, referenciada por `docs/03`, e exibir DIFAL separado por natureza.

### P-09 — Grafo de conhecimento desatualizado
- `graphify-out/GRAPH_REPORT.md` (2026-09-21) contém abas Executivo/Operacional/Cooperado e a chave `cooperado_id`, e nenhum nó sobre CFOP, NCM, DIFAL ou as regras de negócio.
- **Correção proposta:** rodar `/graphify --update` sobre `docs/` depois de aplicar as correções acima.

### P-10 — Escopo dos filtros
- `docs/04` diz que os filtros CNPJ/SETOR "devem atuar como filtros globais (a confirmar)".
- **Recomendação:** filtros globais (CNPJ, SETOR, ano) num cabeçalho fixo, com indicador visível de filtro ativo. **Decisão do usuário.**

### P-11 — Observações em visões agregadas ⚠️
- **Conflito:** `docs/06` regra 3 exige uma coluna de Observações em **toda** tabela, e o novo requisito exige preservá-las exatamente como na fonte. Tabelas agregadas (por CFOP, NCM, tributo) juntam várias linhas da fonte, cada uma com sua própria observação. Concatenar, escolher uma ou resumir alteraria o conteúdo.
- **Opções:**
  - (a) Observações só nas tabelas que estão na granularidade da fonte; nas agregadas, um link "ver linhas de origem" abre o detalhe com as observações originais.
  - (b) Coluna de Observações nas agregadas apenas quando todas as linhas do grupo têm a observação idêntica; caso contrário, fica vazia com um indicador de "múltiplas observações — ver detalhe".
- **Recomendação:** (a). **Decisão do usuário.**

### P-12 — Período de referência da variação percentual
- Comparar com o ano anterior? Com o primeiro ano da série? Com o mesmo mês do ano anterior?
- Também definir a exibição quando a base é zero ou inexistente (proposta: "—" com tooltip "sem base de comparação").

### P-13 — Significado de Origem e Destino (Sankey)
- Candidatos: UF de origem → UF de destino; CNPJ emitente → CNPJ destinatário; natureza da operação.
- Também definir: os fluxos de entrada e de saída vão em diagramas separados? (A regra 2 sugere que sim.)

### P-14 — Descrições de CFOP/NCM
- A regra 4 (clareza) pede nomenclatura explícita. Se a planilha trouxer só os códigos, as descrições teriam de vir de tabelas oficiais (tabela CFOP do Convênio SINIEF; NCM/TIPI).
- **Pergunta:** isso é aceitável? Não é texto gerado por IA, mas é uma fonte além da planilha. Se aprovado, a tabela de referência fica versionada em `dados/referencia/`, com a origem registrada.

### P-15 — Intervalo dos 5 anos
- Confirmar os anos exatos (ex.: 2021–2025 ou 2022–2026) e se o ano corrente, incompleto, entra. Se entrar, o dashboard deve rotulá-lo como parcial (armadilha "período incompleto" do `/data:validate-data`).

### P-16 — Nome do comando de validação
- O comando correto é `/data:validate-data`. Já corrigido na skill.

### P-17 — Identidade visual
- Não bloqueante: usar paleta neutra até o usuário enviar as cores da marca.

### P-18 — Atualização periódica
- Fora do escopo atual (o dashboard é um snapshot). Reavaliar após a primeira entrega.

---
name: holambra-dashboard
description: Orquestra o plugin oficial `data` da Anthropic (/data:explore-data, /data:validate-data, /data:build-dashboard) para construir o dashboard fiscal/tributário da Holambra como um único HTML offline (CSS, JS, bibliotecas e dados embutidos). Use quando o usuário enviar ou mencionar a planilha fiscal, pedir para criar, ajustar, testar ou revisar o dashboard (abas CNPJ, SETOR, CFOP, NCM, Origem/Destino, Créditos x Débitos, Tabela Consolidada), ou perguntar em que etapa o projeto está.
---

# Dashboard Fiscal Holambra — Orquestração

Esta skill conduz o projeto por **7 etapas com portões (gates)**. Nenhuma etapa começa sem que os critérios de saída da anterior estejam cumpridos e registrados. Em caso de dúvida sobre qual etapa está ativa, verifique os artefatos listados em cada critério de saída — eles são a prova de conclusão.

Referências desta skill (ler quando indicado):
- `references/pendencias-documentais.md` — conflitos entre os documentos, correções propostas e decisões que dependem do usuário.
- `references/plano-de-testes.md` — suíte de testes automatizados obrigatória (regras fiscais, cálculos, filtros, offline, segurança).

Fonte da verdade do projeto: `docs/` (cofre Obsidian). **A especificação fiscal de 2026-09-21 (`docs/04` + `docs/06`) prevalece** sobre a framing anterior por público (`docs/01`). Onde os documentos divergem, siga `references/pendencias-documentais.md` e nunca resolva a divergência por conta própria.

---

## Regras invioláveis

Valem em todas as etapas. Violação de qualquer uma reprova a entrega, independentemente do restante.

| # | Regra | Como se aplica |
|---|---|---|
| R1 | **Sem planilha, sem dashboard** | Etapas 6 e 7 ficam bloqueadas até existir a fonte real registrada na Etapa 2. Não gerar protótipo "com dados de amostra". |
| R2 | **Proibido criar dados fictícios** | Nada de valores, CNPJs, setores, observações ou linhas inventadas no dashboard ou em `dados/`. O padrão do `/data:build-dashboard` de "criar dataset de exemplo realista" está **desativado** neste projeto. Fixtures sintéticas existem só em `tests/fixtures/`, marcadas como tal, e nunca entram no HTML entregue (há teste para isso). |
| R3 | **Entrada/saída só com regra validada** | Se a fonte não marca a natureza da operação, a classificação por CFOP só pode ser usada depois que o usuário aprovar a regra **por escrito** (registrada em `docs/07-especificacao-analitica.md`). CFOP fora da regra aprovada → erro explícito, nunca palpite. |
| R4 | **Nunca somar entrada com saída** | Toda agregação, KPI, gráfico, total de tabela e filtro carrega a natureza como dimensão. Nenhum "total geral" mistura as duas. Métricas que combinam naturezas (ex.: saldo) só existem se a fórmula foi aprovada na Etapa 5 e devem ser rotuladas como tal — ver pendência P-06. |
| R5 | **Observações exatamente como na fonte** | Byte a byte: mesmo texto, mesmos espaços, mesmas quebras de linha; vazio continua vazio (nem "—", nem "N/A", nem texto gerado por IA). Renderização sempre como texto: `textContent`, nunca `innerHTML`. |
| R6 | **Zero rede em runtime** | Um único `.html` com CSS, JS, bibliotecas (Chart.js, plugin Sankey) e dados **inline**. Nenhum `<script src>`, `<link href>`, `fetch`, `XMLHttpRequest`, `import()`, fonte web ou imagem remota. CSP no `<head>` bloqueia qualquer tentativa (ver Etapa 6). Isto **substitui** a tolerância a CDN escrita em `docs/06` regra 1 (pendência P-03). |
| R7 | **Clareza** | Moeda `R$ 1.234,56`, percentuais `12,3%`, nomes completos de tributos, rótulos que indicam a natureza ("Créditos (entrada)", "Débitos (saída)"). |
| R8 | **Sigilo** | Dados fiscais reais são sensíveis: não publicar o dashboard como Artifact, não enviar a serviços externos e não colar amostras de linhas reais em documentos compartilháveis sem pedido explícito do usuário. |

---

## Mapa de etapas

```
1 Documentação ─▶ 2 Recebimento da fonte ─▶ 3 Exploração ─▶ 4 Qualidade
                        (GATE R1)                               │
7 Validação ◀─ 6 Construção HTML ◀─ 5 Especificação analítica ◀─┘
                                       (GATE: aprovação do usuário)
```

Ao ser acionada, a skill deve primeiro **diagnosticar a etapa atual** (quais artefatos de saída existem) e informar ao usuário: etapa atual, o que falta para avançar e quais pendências bloqueiam.

---

### Etapa 1 — Documentação

**Objetivo:** garantir que a especificação está coerente antes de tocar em dados.

Ações:
1. Ler todos os arquivos de `docs/`, começando por `docs/06-regras-de-negocio.md`.
2. Ler `references/pendencias-documentais.md` e conferir se alguma pendência já foi resolvida nos docs (atualizar o status).
3. Apresentar ao usuário as pendências com status `aberta` que bloqueiam a próxima etapa.
4. Aplicar correções em `docs/` **somente** quando o usuário aprovar; registrar data e decisão no próprio documento.

**Critérios de saída:**
- [ ] Todas as pendências marcadas como bloqueantes para a Etapa 2 estão resolvidas ou explicitamente adiadas pelo usuário.
- [ ] `references/pendencias-documentais.md` reflete o status atual.

---

### Etapa 2 — Recebimento da fonte (GATE)

**Objetivo:** registrar a planilha real de forma rastreável.

**Bloqueio:** se nenhum arquivo foi fornecido, **pare aqui**. Informe que o dashboard não será gerado sem a planilha (R1) e liste o que o usuário precisa enviar (checklist de `docs/02-fontes-de-dados.md`). Não ofereça protótipo com dados fictícios como alternativa.

Ações:
1. Copiar o arquivo original para `dados/brutos/` sem modificá-lo; nunca editar este arquivo.
2. Registrar em `dados/brutos/MANIFESTO.md`: nome, data de recebimento, tamanho, hash SHA-256, abas (se Excel), encoding e separador (se CSV).
3. Garantir que `dados/` está fora de qualquer publicação (`.gitignore`, se houver repositório).

**Critérios de saída:**
- [ ] Arquivo presente em `dados/brutos/` com hash registrado no manifesto.
- [ ] O arquivo abre sem erro e todas as abas e colunas estão listadas.

---

### Etapa 3 — Exploração de dados (`/data:explore-data`)

**Objetivo:** entender estrutura, granularidade e cobertura.

Ações:
1. Rodar `/data:explore-data dados/brutos/<arquivo>`.
2. Além do perfil padrão do plugin, responder obrigatoriamente:
   - Granularidade (uma linha = nota? item de nota? apuração mensal?).
   - Período coberto, por ano e por CNPJ (os 5 anos estão completos?).
   - Existe coluna de natureza (entrada/saída)? Valores distintos?
   - Lista de tributos presentes.
   - Existe coluna de Observações? Taxa de preenchimento, comprimento máximo, presença de `<`, `>`, `&`, aspas e quebras de linha.
   - Colunas para CNPJ, Setor, CFOP, NCM, Origem, Destino, Créditos, Débitos, Benefícios, DIFAL — mapear coluna da fonte → conceito fiscal.
3. Salvar em `dados/perfil/perfil-<data>.md`. Esse arquivo contém apenas estatísticas agregadas, sem linhas reais (R8).

**Critérios de saída:**
- [ ] Perfil salvo, com o mapeamento coluna → conceito fiscal completo ou com lacunas declaradas.
- [ ] Usuário informado das divergências entre o schema real e as hipóteses de `docs/03-metricas-e-kpis.md`.

---

### Etapa 4 — Verificação de qualidade

**Objetivo:** detectar problemas **sem corrigi-los silenciosamente**.

Verificações (script `scripts/qualidade.py`, saída em `dados/perfil/qualidade-<data>.md`):

| Verificação | Bloqueante? |
|---|---|
| CNPJ com 14 dígitos e dígito verificador válido | Sim |
| CFOP com 4 dígitos, em código existente | Sim |
| NCM com 8 dígitos | Não (sinalizar) |
| Datas dentro do período declarado | Sim |
| Valores monetários numéricos; nenhum valor convertido com perda | Sim |
| Natureza da operação preenchida (ou derivável pela regra aprovada) | Sim |
| Linhas duplicadas exatas | Sim, até o usuário decidir |
| Totais da fonte batem com totais recalculados (por natureza) | Sim |
| Valores negativos, zerados ou outliers | Não (sinalizar) |
| Encoding: acentos preservados em Observações | Sim |

Toda correção (remover duplicata, ajustar tipo, padronizar CNPJ) exige aprovação do usuário e fica registrada no relatório, com o número de linhas afetadas. **Observações nunca são normalizadas** (nem trim, nem troca de encoding que altere bytes visíveis).

**Critérios de saída:**
- [ ] Relatório de qualidade salvo e sem bloqueantes em aberto.
- [ ] Toda transformação aprovada está documentada e é reproduzível pelo script.

---

### Etapa 5 — Especificação analítica (GATE: aprovação do usuário)

**Objetivo:** congelar o que será calculado, antes de construir.

Produzir `docs/07-especificacao-analitica.md` (proposta → aprovação) contendo:
1. **Regra de natureza** entrada/saída: coluna da fonte ou tabela CFOP → natureza, incluindo tratamento de devoluções, remessas, retornos e transferências. Status: `aprovada em AAAA-MM-DD por <usuário>`.
2. **Dicionário de métricas**: para cada KPI e coluna, informar nome exibido, fórmula, colunas de origem, natureza (entrada | saída | combinada-aprovada), granularidade e regra de arredondamento.
   - Obrigatório definir: Impacto Líquido Anual, Montante após benefícios e ajustes, Variação percentual (período de referência), DIFAL (natureza).
3. **Tratamento de Observações** em visões agregadas (pendência P-11).
4. **Filtros**: globais ou por aba (pendência P-10) e interação entre CNPJ, SETOR e ano.
5. **Sankey**: o que são Origem e Destino (UF? CNPJ? natureza?) e o valor dos fluxos.
6. **Totais de referência** (por ano × natureza × tributo), calculados diretamente da fonte, para servirem de oráculo nos testes.

**Critérios de saída:**
- [ ] Usuário aprovou o documento (registrar data e quem aprovou).
- [ ] Nenhuma métrica com fórmula "a definir".
- [ ] Toda métrica que combina naturezas tem aprovação explícita.

---

### Etapa 6 — Construção HTML (`/data:build-dashboard`, com sobrescritas)

**Objetivo:** gerar `dist/dashboard-holambra.html` de forma reproduzível.

Use `/data:build-dashboard` como referência de layout (KPI cards, abas, filtros, tabelas ordenáveis, CSS responsivo), **aplicando estas sobrescritas obrigatórias** aos padrões do plugin:

| Padrão do plugin | Sobrescrita Holambra |
|---|---|
| Cria dataset de exemplo se não houver dados | **Proibido** (R1/R2) |
| Chart.js via `<script src="https://cdn...">` | Biblioteca **inline** a partir de `vendor/` (R6) |
| Dados como variáveis JS no HTML | `<script type="application/json" id="dados">` com `<`, `>`, `&`, U+2028 e U+2029 escapados como `\uXXXX`; leitura via `JSON.parse(el.textContent)` |
| Tabelas montadas com `innerHTML` | `document.createElement` + `textContent` em todas as células |
| Totais calculados livremente | Agregações sempre com chave de natureza (R4) |

**Bibliotecas offline (decisão recomendada, pendência P-04):**
- Chart.js 4.x (`chart.umd.min.js`, MIT) + `chartjs-chart-sankey` (MIT), obtidos uma única vez via `npm pack` ou download em tempo de build e guardados em `vendor/` com versão, licença e SHA-256 em `vendor/VERSOES.md`. A rede só é usada no build, nunca em runtime.
- Peso estimado: ~210 KB minificado, aceitável para um HTML único.
- Alternativa: D3 + d3-sankey (mais pesada e com mais código próprio). Só adotar se o usuário preferir.
- Formatação de datas com `Intl` nativo, sem adapter de datas (evita outra dependência).

**Pipeline de build (scripts Python, reproduzível):**
```
dados/brutos/*  ─▶ scripts/preparar_dados.py ─▶ dados/processados/agregados.json
                                                  (natureza como dimensão; valores em centavos inteiros)
templates/dashboard.html + vendor/* + agregados.json ─▶ scripts/build.py ─▶ dist/dashboard-holambra.html
```
- Valores monetários tratados como `Decimal` ou centavos inteiros, nunca como float acumulado.
- Mais de 10k linhas → pré-agregar (regra do plugin), mantendo a Tabela Consolidada e as tabelas com Observações na granularidade exigida pela P-11.

**Proteções no `<head>`:**
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
```

**Responsividade:** funcionar em larguras a partir de 360 px, sem rolagem horizontal na página (tabelas largas rolam dentro do próprio contêiner) e com abas navegáveis por teclado.

**Critérios de saída:**
- [ ] `dist/dashboard-holambra.html` gerado exclusivamente pelos scripts a partir de `dados/brutos/`.
- [ ] Um único arquivo, sem nenhuma referência a URL externa.
- [ ] `vendor/VERSOES.md` com versão, licença e hash de cada biblioteca.

---

### Etapa 7 — Validação (`/data:validate-data` + testes automatizados)

**Objetivo:** provar que o dashboard está correto, seguro e offline.

Ações:
1. Rodar a suíte `pytest tests/` (especificação completa em `references/plano-de-testes.md`): regras fiscais, cálculos, filtros, Observações/injeção, offline e responsividade (Playwright).
2. Rodar `/data:validate-data` sobre a especificação analítica + `agregados.json`: metodologia, comparações entre períodos, armadilhas (média de médias, período incompleto, explosão de joins).
3. Abrir o HTML no navegador com a rede bloqueada e revisar visualmente cada aba.
4. Entregar ao usuário: caminho do HTML, resultado dos testes, ressalvas do `/data:validate-data` e pendências remanescentes.

**Critérios de aprovação (todos obrigatórios):**
- [ ] 100% dos testes passando; nenhum teste marcado como `skip` sem justificativa aprovada.
- [ ] Reconciliação exata **ao centavo** com os totais de referência da Etapa 5, por ano × natureza × tributo e por CNPJ.
- [ ] Nenhuma agregação mistura entrada e saída (teste estrutural + teste de valor).
- [ ] Observações idênticas à fonte em 100% das linhas exibidas, vazios preservados e payloads de injeção renderizados como texto.
- [ ] Zero requisições de rede e zero erros de console ao abrir o arquivo com a rede bloqueada.
- [ ] Filtros produzem os mesmos números do cálculo independente em pandas.
- [ ] Layout validado em 360 px, 768 px e 1440 px.
- [ ] `/data:validate-data` sem achados de severidade alta em aberto.
- [ ] Usuário aprovou a entrega.

---

## Pós-entrega
- Atualizar `docs/05-proximos-passos.md` (o que foi resolvido, o que surgiu).
- Atualizar o status em `references/pendencias-documentais.md`.
- Sugerir `/graphify --update` sobre `docs/` (o grafo atual está desatualizado — ver P-09).

## Observação sobre comandos do plugin
O plugin `data` instalado expõe `/data:explore-data`, `/data:build-dashboard` e **`/data:validate-data`**. Não existe `/data:validate`; quando alguém pedir "validate", use `/data:validate-data`.

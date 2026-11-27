# Holambra · nota de entrega da prévia

Data: 26/11/2026 · pacote final do Caio (`Holambra - Pacote final para dashboard do Andre - 2026-11-26`), esquema 3.0 · uso interno e offline.

**Prévias (arquivo único, sem internet e sem servidor):**
- `dist/holambra-dashboard.html` (principal) e `dist/holambra-dashboard-moderno.html` (tema escuro).
- `dist/holambra-estilo-nassau.html` e `dist/holambra-estilo-nassau-moderno.html` (leiaute da Nassau).
- `dist/holambra-estilo-nassau-aprovacoes*.html` (cópia de avaliação das caixas 1–5; ver abaixo).

A seleção atual fica no endereço da página: copiando o link, a mesma tela é reaberta. Abre por padrão no Consolidado, 2027, sem opção pela cooperativa, preço total preservado e IBS/CBS fora das bases de ICMS e ISS.

**Como reconstruir:** `npm run build` (principal) e `npm run build:nassau` (Nassau). O build lê o pacote sem alterá-lo, confere o SHA-256 de cada tabela contra o `manifesto.json` do pacote final e recalcula os números por dois caminhos independentes (DuckDB e Polars). Depois de cada build, rode `python tema-moderno.py --origem dist/<arquivo>.html --destino dist/<arquivo>-moderno.html` para regenerar a versão escura correspondente. A cópia de aprovações tem os passos dela mais abaixo.

## O que mudou com o pacote final

- **19 dos 20 CSVs são idênticos ao v2** (mesmo SHA-256): histórico, fechamento 2025, coorte de 113 vendas, rankings, ABC, rotas, fretes e margens.
- **Saiu** `fechamento_2027_2033.csv`, que trazia o saldo simulado com a carga integral em aberto. O pacote a guardou em `apoio/` como memória fora das fontes oficiais, e a dashboard não a usa mais.
- **Entraram quatro tabelas:**
  - `carga_gerencial_auditada_2027_2033`: carga líquida auditada, com 168 linhas;
  - `sensibilidade_creditos_2027_2033`: aproveitamento de 0%, 50% e 100%, com 504 linhas;
  - `beneficios_2025_por_cnpj`: 12 linhas;
  - `beneficios_2025_por_codigo`: 968 linhas.
- **A hipótese SP020745 fica só em sensibilidade, como recomenda o parecer.** Ela tem seção própria e não aparece nos cartões principais.
- **Engine:** passou a aceitar o manifesto em formato de mapa `{caminho: {sha256}}`, além da lista. O teste está em `engine/tests/py`.
- **Filtros por página:** cada área mostra só os filtros que dá para mudar ali (`"ocultar_filtros_fixos": true` no config, propagado às variantes Nassau). Os que não se aplicam e os de opção única somem da barra; o valor fixo continua no resumo "Filtros ativos" e no link.
- **Cópia do estado anterior:** configs, testes e `dist/` estão em `snapshots/pre-pacote-final-2026-11-26/`. O `project.yaml` anterior não foi guardado; ele apontava para o pacote v2 e tinha a tabela `fechamento_2027_2033`.

## Mapa das fontes por tela (dashboard principal)

| Área | Tela | Fontes (`dados/`) |
|---|---|---|
| 1 · Visão geral | Histórico 2025: base somável e documental em quadros separados | `historico_2025` |
| | Referências contábeis e componentes 2025 | `fechamento_2025` |
| | Carga líquida gerencial 2027–2033: cartões da seleção, sem opção e com opção (R$ e % da receita líquida); série anual e percentual, sem × com | `carga_gerencial_auditada_2027_2033` + `cenarios` (eixo) |
| 2 · Benefícios, créditos e ajustes | Cartões: base excluída declarada, efeito em PIS, Cofins e PIS + Cofins, vínculo cadastral e base a comprovar, crédito presumido de ICMS e alerta SP020799; quadros por estabelecimento | `beneficios_2025_por_cnpj` |
| | Detalhe por código e tipo, com busca e soma das linhas exibidas; efeito por tipo de item, com F100 em linha própria. No Consolidado, aviso: a fonte não tem consolidado por código | `beneficios_2025_por_codigo` |
| 3 · Rankings, ABC e fretes | Sem mudança | rankings, ABC, rotas e fretes |
| 4 · Projeções e opção | Composição da carga por ano: saldos por tributo; IBS/CBS (débito, crédito usado, saldo); ICMS e legados; receita, juros e diferimentos | `carga_gerencial_auditada_2027_2033` |
| | Com × sem opção na mesma carteira: por ano e por estabelecimento, com o consolidado da fonte | `carga_gerencial_auditada_2027_2033` |
| | Sensibilidade do aproveitamento: 0%, 50% e 100% | `sensibilidade_creditos_2027_2033` |
| | Hipótese SP020745: principal × hipótese, ICMS sem centralização e a hipótese por aproveitamento | `carga_gerencial_auditada_2027_2033`, `sensibilidade_creditos_2027_2033` |
| | Projeção por família, marcada como "outra cobertura" | `projecao_familia_2027_2033` |
| 5 · Precificação e margem | Sem mudança: coorte de 113 vendas, preço pareado, margem da PJ e subconjuntos | `fechamento_coorte_113` e demais |

**Regras aplicadas:**
- O percentual da carga é a razão carga ÷ receita líquida da mesma linha. Não é média nem soma de percentuais.
- O Consolidado é sempre a linha pronta da fonte. Os testes conferem que, no cenário principal, ele é igual à soma dos 11 CNPJs.
- A carga auditada só existe para preço total preservado e IBS/CBS fora das bases.
  - Na Visão geral, os filtros só oferecem essa combinação.
  - Em Projeções, outra combinação mostra "Fora do escopo auditado" em vez de valor.

**Na versão estilo Nassau:**
- O bloco "Benefícios fiscais" do Cenário Atual agora tem dados.
- Os KPIs das Projeções são os três cartões da carga.
- B3 mostra os tributos legados × IBS/CBS.
- "Carga líquida" usa a tabela auditada.
- B1 é por estabelecimento.
- A sensibilidade e a hipótese SP020745 ficam na 3ª aba, "Sensibilidades, precificação e fretes", para manter a paridade de blocos com a Nassau.
- O `project.yaml` da Nassau passou a ser gerado por `gerar_config.py` a partir do principal.

## Validações

- **Pacote:** os 64 arquivos do manifesto conferem por SHA-256. O build confere de novo cada tabela usada.
- **Build:** 0 erro e 0 aviso nas três variantes. O oráculo DuckDB × Polars concordou em todos os cubos.
- **Controles conferidos contra os pareceres:**
  - Consolidado 2027: R$ 87.597.988,45 sem opção (3,56%) e R$ 92.396.873,53 com opção (3,75%).
  - Consolidado 2033: R$ 183.549.934,14 e R$ 195.121.145,15.
  - Benefícios: R$ 41.526.700,63 de PIS + Cofins; código 15706 da Matriz em linha única com R$ 1.119.133,80; F100 sem código com R$ 67.144,53.
- **Conferências do prompt:** cobertas por 42 testes E2E, todos verdes (`npm test`). Os esperados são lidos dos CSVs e nunca digitados.
  - a Matriz e uma filial;
  - o consolidado;
  - as duas opções da cooperativa;
  - o código 15706 na Matriz;
  - o F100 sem código;
  - a coorte de 113 vendas: 22,29% em 2027 e 36,28% em 2033;
  - os três aproveitamentos de crédito;
  - a hipótese SP020745 isolada na própria seção.
- **Fretes:** o teste de fretes ainda lê o `validacao.json` do v2. O pacote final não traz esse arquivo, mas as tabelas de fretes são idênticas.
- **Privacidade:** participantes com nome na tela e nas exportações, conforme o LEIA-ME do complemento privado; os arquivos e as exportações ficam no ambiente privado da Holambra.

## Pendências e ressalvas

- **Ressalvas do parecer, mostradas nas notas das telas:**
  - RV-02: R$ 1,08 mi de ICMS escriturado fora do recorte regular;
  - RV-03: parcela de ICMS implícita no denominador, com efeito de +0,002 p.p. em 2027;
  - RV-04: continuidade do SP020745 não conferida.
- **2025:** ISS (apuração e pagamento), ICMS-ST e IPI seguem em aberto. A carga integral de 2025 continua "Em aberto" nas referências.
- **Valor líquido nos KPIs do estilo Nassau:** segue pendente, porque os dados de 2025 não mudaram. Nada mudou na decisão da cópia de aprovações.
- **Seção "Carga líquida" do Cenário Atual (estilo Nassau): retirada em 26/11 e volta depois.**
  - Ela saiu porque o histórico só tem 2025 e a carga integral de 2025 está em aberto.
  - O Caio vai enviar os dados que faltam: a série histórica e o ISS, ICMS-ST e IPI de 2025.
  - Quando chegarem:
    1. Recriar a seção `a-carga` em `estilo-nassau/gerar_config.py` e em `estilo-nassau-aprovacoes/gerar_config.py`, com `"a-carga": "carga"` no `REF_NASSAU`.
    2. Tirar `carga` de `BLOCOS_OMITIDOS` em `tests/paridade-nassau.spec.js`.
  - Na mesma data saíram da A7 os avisos "Tributos por UF de destino" e "Análise por municípios", porque a fonte não traz esses recortes.
  - Também saíram da A8 os avisos "CFOPs mais tributados" e "Carga proporcional por CFOP": os rankings de CFOP trazem só valor documental, sem tributos por CFOP.
- **Projeções: quadros só com aviso retirados em 27/11 (decisão do Andre).**
  - Saíram 6 seções: `b-auditoria`, `b-beneficios`, `b-cfop`, `b-ncm`, `b-participantes` e `b-uf`. A aba Projeções foi de 28 para 22 seções.
  - A mudança vale para `estilo-nassau-aprovacoes/gerar_config.py`, que gera a dashboard única, e para o painel R1.4 privado, em `Documentos p Desenvolvimento/Holambra-privado-R1.4`, onde CFOP e NCM estão na aba Consultar operações.
  - O `estilo-nassau` original e `tests/paridade-nassau.spec.js` ficaram como estavam, porque a paridade continua sendo conferida na variante original.
  - Se os rankings de CFOP e NCM projetados forem feitos com o banco da R1.4, recriar as seções com dados e incluir de volta no `REF_NASSAU`.
- **Selo de base:** os quadros da projeção mostram o selo "Valor simulado", que é o rótulo da engine para a base simulada. A nota da seção diz que é uma projeção gerencial auditada.

## Nomes de fornecedores e clientes (complemento privado de 26/11)

- **Fonte:** `Holambra - Complemento privado de rankings com nomes`. Ele traz só o `rankings_top10_2025.csv` com a coluna `descricao` preenchida nas 873 linhas de participante.
- **Conferência:**
  - o arquivo antigo bate com o `sha256_anterior` do manifesto do Caio, e o novo com o `sha256`;
  - fora `descricao`, todas as colunas são idênticas, com as mesmas 2015 linhas;
  - as linhas de CFOP e de NCM não mudaram.
- **Como entrou:** pela troca de tabelas da engine. `rankings_top10` passou a ter `substituivel: true`, e a cópia exata do complemento, com o mesmo SHA-256, está em `fechamento/`. O pacote final continua intacto.
- **Na tela:**
  - o gráfico do Top 10 continua agrupado pelo código `P-…` e mostra o nome como rótulo;
  - a tabela tem a coluna "Participante", e a busca também encontra pelo nome;
  - o CSV exportado leva o código e o nome.
- **Mesmo nome, códigos diferentes:** há 65 casos dentro do mesmo recorte, provavelmente estabelecimentos distintos do mesmo grupo. Eles não são somados, e o rótulo ganha os 4 últimos caracteres do código, como em "NOME · 1a2b".
- **Grafias diferentes:** 26 códigos aparecem com grafia diferente entre recortes. No Consolidado, o Caio usou a grafia do estabelecimento de maior valor.
- **Engine:**
  - opção `rotulo_col` em Bar, Line, Stacked e Donut, para o rótulo vir de uma coluna da linha;
  - opção `rotulos_colunas` na DataTable;
  - os dois têm testes unitários.

## Quadros que exigem uma seleção no filtro (26/11)

Quando um destes quadros fica sem dado por causa do filtro, o estado vazio ganha borda dourada e uma linha em CAIXA ALTA: "SELECIONE NO FILTRO «…»: …". O nome do filtro é o desta versão (Estabelecimento na principal, Empresa nas versões Nassau). Escolhida a seleção certa, o aviso some. A regra fica na config de cada quadro (`selecione`); o levantamento foi feito na tela, percorrendo filtros e cenários.

| Quadros | Exigem | Com os filtros padrão |
|---|---|---|
| Benefícios · detalhe por código (por tipo e tabela) | Estabelecimento/Empresa: uma unidade, não o consolidado | vazios |
| Curva ABC (cobertura e linhas do Excel) | Estabelecimento/Empresa: uma unidade | vazios |
| Baixas rastreadas; subconjunto com preço modelado (margem e tabela) | uma unidade (8 das 11 têm dado); o preço modelado também exige Política «Total preservado» | vazios |
| Carga líquida gerencial, saldos, IBS/CBS, legados, com × sem opção, por estabelecimento, sensibilidades e SP020745 | Política «Total preservado» e Bases «Fora das duas bases» | com dado |
| Coorte de 113 vendas | Cooperativa consolidada, Opção «SEM» e Bases «Fora das duas bases» | com dado |
| Projeção por família (B2, entrada × saída, tabela por família) | com política «IBS e CBS por fora», só Bases «Fora das duas bases» (10 dos 16 cenários) | com dado |
| Preço pareado | Família «Todas» ou «Mercadorias» | com dado |

Ficaram de fora os vazios por falta de dado no recorte, que nenhuma seleção específica resolve (rankings sem linha para a combinação, fretes sem CT-e da classe). Teste: `tests/selecione.spec.js`.

## Troca das tabelas de fechamento

São substituíveis `fechamento_2025`, `fechamento_coorte_113` e `rankings_top10` (complemento de nomes).

1. Conferir sem aplicar: `python ~/.claude/skills/dashboard-engine/adapters/replace_tables.py --projeto . --novas <pasta>/dados`. O adaptador espera o esquema 3.0 e aceita os dois formatos de manifesto.
2. Aplicar com `--aplicar`, reconstruir e rodar `npm test`.

## Cópia de avaliação (caixas 1–5)

`estilo-nassau-aprovacoes/` passou a seguir o pacote final pelo mesmo gerador, com os cartões aprovados de 2025 preservados. O `indicadores_2025.csv` derivado continua com o mesmo SHA, porque o histórico é idêntico.

Para reconstruir:
1. `python estilo-nassau-aprovacoes/derivar_indicadores.py`
2. `python estilo-nassau-aprovacoes/gerar_config.py`
3. `python ~/.claude/skills/dashboard-engine/engine/build/build.py --projeto estilo-nassau-aprovacoes`
4. `python estilo-nassau-aprovacoes/sem_textos_atual.py`
5. `python tema-moderno.py --origem dist/holambra-estilo-nassau-aprovacoes.html --destino dist/holambra-estilo-nassau-aprovacoes-moderno.html`

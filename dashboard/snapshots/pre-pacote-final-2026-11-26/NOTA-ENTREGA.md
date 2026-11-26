# Holambra · nota de entrega da prévia

Data: 24/11/2026 · pacote `holambra_dashboard_2026-11-24`, esquema 1.1.0 · uso interno e offline.

**Prévia:** `dist/holambra-dashboard.html` é um arquivo único (≈ 1 MB) que abre sem internet e sem servidor. A seleção atual fica no endereço da página: copiando o link, a mesma tela é reaberta.

**Como reconstruir a prévia:** `npm run build`, nesta pasta. O build lê o pacote do Caio sem alterá-lo, confere o SHA-256 de cada tabela contra o `manifesto.json` e recalcula os números por dois caminhos independentes.

## Telas concluídas e fontes

| Área | Tela | Fontes (`dados/`) |
|---|---|---|
| 1 · Visão geral | Histórico 2025: base somável e documental em quadros separados, tributos e cobertura de linhas por família | `historico_2025` |
| | Referências contábeis e componentes 2025: grandeza, situação e fonte de cada indicador | `fechamento_2025` |
| | Projeção 2027–2033: débito projetado, crédito potencial, saldo simulado e componentes da carga integral | `fechamento_2027_2033` + `cenarios` |
| 2 · Rankings, ABC e fretes | Top 10 de CFOP, NCM e participantes (pseudônimos), com base, concentração e parcela sem identificação | `rankings_top10_2025`, `rankings_bases_2025` |
| | Curva ABC de NCM por CNPJ e fluxo, com faixa e base de origem (Consolidado: ausente) | `ncm_abc_2025`, `ncm_abc_cobertura_2025` |
| | Rotas por UF: base somável e base documental em diagramas separados | `origem_destino_2025` |
| | Fretes: classe, modelo e rota; cobertura e situação por unidade; inventário geral como outro perímetro | `fretes_classificacao_2025`, `fretes_classificacao_cobertura_2025`, `fretes_documentais_2025` |
| 3 · Projeções e opção | Sete anos da seleção: tributos, legados e saldo; COM − SEM só na interseção calculada pela fonte; projeção por família | `fechamento_2027_2033`, `projecao_familia_2027_2033`, `cenarios` |
| 4 · Precificação e margem | Coorte fixa de 113 vendas nas duas políticas, com cascata receita → resultado | `fechamento_coorte_113` |
| | Comparação parcial de preço, separada do preço final | `preco_pareado_parcial` |
| | Margem declarada da PJ em quadro próprio | `margem_pj_2025` |
| | Subconjuntos rastreados por CNPJ: 2025 e com preço modelado | `resultado_rastreado_2025`, `margem_coortes_2027_2033` |

Cada quadro tem um botão ⓘ que mostra a fonte, o SHA, o cálculo, os filtros aplicados e se a linha de total veio da própria fonte. Cada quadro também exporta o recorte exibido em CSV.

## Validações

- **Pacote:** o `verificar_pacote.py` conferiu os 26 arquivos e o build confere de novo o SHA de cada tabela.
- **Regras do build:** qualquer violação impede gerar a página. As regras cobrem:
  - nunca somar Consolidado ou Todas com seus componentes;
  - campo vazio aparece como indisponível e zero como valor informado;
  - não misturar bases somável, documental, referência e simulada no mesmo quadro;
  - participações e margens calculadas por razão de montantes, sem somar percentuais;
  - COM − SEM só com as variações da fonte, conferidas como idênticas nas duas opções;
  - estados sempre mapeados;
  - dados pessoais fora da página;
  - tamanho dentro do limite.
- **Conferências do prompt:** cobertas por 18 testes automáticos em `tests/`, todos aprovados. Os valores esperados são lidos dos CSVs e do `validacao.json`, nunca digitados.
  - uma unidade, o Consolidado, os dois fluxos e as duas opções;
  - a coorte Por fora: 22,29% em 2027 e 36,28% em 2033;
  - as commodities confirmadas da Matriz: 1.011 CT-e e R$ 4.521.324,87;
  - uma unidade só com indeterminados;
  - a curva ABC de um CNPJ e a ABC ausente no Consolidado.
- **Privacidade:** os participantes aparecem só por pseudônimo. A página não tem nomes de terceiros e as exportações seguem o mesmo recorte.

## Troca das tabelas de fechamento

Quando o Caio enviar o retorno, siga os passos abaixo. Só `fechamento_2025`, `fechamento_2027_2033` e `fechamento_coorte_113` são trocadas. Filtros, rotas, rankings, layout e as demais fontes continuam iguais.

1. Conferir o retorno sem aplicar nada:
   `python ~/.claude/skills/dashboard-engine/adapters/replace_tables.py --projeto . --novas <pasta>/dados`
   - A conferência cobre versão do esquema, manifesto e SHA, cabeçalho, chaves, unidades, domínios e estados.
   - As linhas são completadas por chave: chaves ausentes no retorno mantêm o valor anterior.
2. Aplicar com `--aplicar`. As versões trocadas vão para `fechamento/` e a anterior fica guardada em `snapshots/`. O pacote original não é alterado.
3. Reconstruir e testar com `npm run build && npm test`.

## Estados pendentes

- **Carga integral em aberto** em 2025 e em 2027–2033. Faltam crédito apropriado e utilizado, legados líquidos, receita conciliada e o valor e o percentual integral. Hoje aparecem como "—" e serão preenchidos com o fechamento do Caio.
- **2025:** ISS (apuração e pagamento), ICMS-ST e IPI estão em aberto. PIS, Cofins e receitas de referência não estão rateados por unidade.
- **Alcance da fonte** (a tela avisa em cada caso):
  - projeção por família em 10 dos 16 cenários;
  - coorte de 113 vendas só em Consolidado, Sem opção e Fora das duas bases;
  - subconjuntos com preço modelado só na política Total preservado e sem Consolidado.
- **A confirmar com o André/Caio:**
  - a classificação de "Grandeza" dos indicadores de 2025, que foi derivada dos nomes e das notas do esquema;
  - os rótulos de 4 situações sem texto no esquema;
  - o fluxo padrão Saída;
  - os zeros declarados no Consolidado (subtotal e ICMS, PIS e Cofins a recolher).

## Versão no leiaute da Nassau

Arquivos: `dist/holambra-estilo-nassau.html` (padrão) e `dist/holambra-estilo-nassau-moderno.html` (tema escuro, modo claro opcional). Para gerar: `npm run build:nassau`. A config vem de `estilo-nassau/gerar_config.py`. O plano está em `PLANO-ESTILO-NASSAU.md`.

- **Estrutura:** são 3 abas. As duas primeiras seguem a Nassau bloco a bloco: 9 seções no Cenário Atual e 12 nas Projeções. A 3ª aba (Precificação, fretes e opção) tem o conteúdo que só existe na Holambra. Ao todo são 28 seções e 72 quadros, dos quais 18 são avisos.
- **Paridade (`tests/paridade-nassau.spec.js`):** o teste confere abas, ordem e quantidade de blocos, o portão das projeções e os 9 KPIs do Cenário Atual. Confere também a ordem das seções na tela, nas versões padrão e moderna.
  - A referência é `estilo-nassau/estrutura-nassau.json`, gerada por `extrair_estrutura_nassau.py`. O extrator lê só a marcação da Nassau, nunca os `<script>` de dados.
  - O mapa seção → bloco fica em `estilo-nassau/paridade-nassau.json`.
  - Exceção registrada: as Projeções têm 1 cartão (débito, crédito potencial, saldo e legados) no lugar dos 9 KPIs da Nassau.
- **Comparação lado a lado:** `node comparacao/capturar.mjs` gera `comparacao/comparacao.html`, que mostra cada bloco da Nassau ao lado da seção da Holambra, com o mesmo número.
  - Na Nassau, os valores ficam borrados.
  - A pasta é **só local**: as capturas da Holambra têm dados reais.
- **Diferenças que continuam por decisão:**
  - A8/A5/A6: a Nassau mostra Entrada e Saída lado a lado; na Holambra, o filtro Tipo de operação escolhe o lado.
  - Os tributos destacados aparecem tributo a tributo, sem total (campos vazios ≠ zero).
  - Margem e cargas efetivas ficam "pendente" (R4/P-06).
  - Benefícios fiscais, auditoria de CFOP, carga por CFOP/UF, municípios e CFOP/NCM/participantes/UF projetados mostram o aviso "sem dado na fonte".
  - A1 é por família, porque a fonte tem um único ano.
- **Testes:** `npm test` roda 35 E2E, todos verdes, incluindo os 10 de paridade.

# Plano de Testes Automatizados

Stack: **pytest** + **pandas** (cálculo independente) + **Playwright/Chromium** (comportamento no navegador). Todos já estão disponíveis no ambiente (Python 3.12, pytest 9, playwright).

A suíte é implementada na Etapa 6, junto com o build, e é critério de aprovação da Etapa 7. Ela roda contra o HTML gerado em `dist/` e contra `dados/processados/agregados.json`.

```
tests/
├── conftest.py              # fixtures: caminho do dist, page Playwright com rede bloqueada, oráculo pandas
├── fixtures/                # dados SINTÉTICOS, só para testes (ver regra abaixo)
│   └── fonte_sintetica.csv
├── test_regras_fiscais.py
├── test_calculos.py
├── test_observacoes.py
├── test_filtros.py
├── test_offline.py
└── test_responsivo.py
```

## Regra sobre fixtures sintéticas
- Existem apenas para exercitar os casos de borda (injeção, vazios, devoluções, base zero) sem expor dados reais.
- Cada arquivo traz o marcador `__FIXTURE_SINTETICA_HOLAMBRA__` (em comentário ou em coluna dedicada).
- Testes que usam fixtures geram um HTML **temporário** (`tmp_path`), nunca em `dist/`.
- O teste `test_dist_nao_contem_fixture` falha se o marcador aparecer em `dist/dashboard-holambra.html`.

## Oráculo independente
Os valores esperados são calculados **diretamente de `dados/brutos/`** com pandas, por um código separado do pipeline de build (`tests/oraculo.py`). Assim um bug em `preparar_dados.py` não é "confirmado" por ele mesmo. Comparação ao centavo (inteiros em centavos ou `Decimal`).

---

## 1. Regras fiscais — `test_regras_fiscais.py`
| Teste | Verifica |
|---|---|
| `test_toda_agregacao_tem_natureza` | Todo registro em `agregados.json` possui `natureza ∈ {entrada, saida}` ou `combinada_aprovada` com o ID da métrica aprovada |
| `test_nenhum_total_mistura_naturezas` | Para cada KPI/gráfico/total de tabela, os valores somados vêm de uma única natureza (inspeção da estrutura de dados + valor) |
| `test_kpi_creditos_igual_oraculo_entrada` / `..._debitos_saida` | Os KPIs batem com o oráculo por natureza |
| `test_metricas_combinadas_so_se_aprovadas` | Métrica que usa as duas naturezas existe em `docs/07` com status aprovado |
| `test_cfop_fora_da_regra_falha` | Com a regra CFOP ativa, um CFOP não mapeado faz o build **falhar** (não classifica por palpite) |
| `test_cfop_excecoes_aprovadas` | Devoluções, remessas e transferências seguem a tabela aprovada (fixture) |
| `test_sem_regra_aprovada_sem_derivacao` | Sem coluna de natureza na fonte e sem regra aprovada, o build aborta com mensagem clara |
| `test_difal_separado_por_natureza` | DIFAL nunca aparece como total único misturando naturezas |

## 2. Cálculos — `test_calculos.py`
| Teste | Verifica |
|---|---|
| `test_reconciliacao_ano_natureza_tributo` | Totais por ano × natureza × tributo = oráculo, ao centavo |
| `test_reconciliacao_por_cnpj` / `..._por_setor` | Idem por CNPJ e por setor |
| `test_tabela_consolidada_colunas` | Colunas obrigatórias de `docs/04`, na ordem especificada |
| `test_variacao_percentual` | Fórmula com o período de referência aprovado (P-12); base zero → "—" |
| `test_sem_float_acumulado` | Valores monetários em centavos inteiros/Decimal no JSON |
| `test_formatacao_brl` | Valores renderizados no formato `R$ 1.234,56` e percentuais como `12,3%` |
| `test_ano_parcial_rotulado` | Se o ano corrente estiver incompleto, aparece rotulado como parcial |

## 3. Observações e injeção — `test_observacoes.py`
| Teste | Verifica |
|---|---|
| `test_observacoes_identicas_a_fonte` | Para cada linha exibida, `textContent` da célula == valor da fonte (comparação exata de string) |
| `test_vazio_permanece_vazio` | Fonte vazia/NaN → célula com `textContent == ""` (sem "—", "N/A", "nan") |
| `test_espacos_e_quebras_preservados` | Espaços nas pontas, espaços duplos e `\n` preservados (com `white-space: pre-wrap`) |
| `test_acentos_preservados` | Caracteres acentuados e especiais idênticos à fonte |
| `test_payloads_injecao_como_texto` | Fixture com `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, `</script><script>`, `"><svg onload=…>`, `&lt;` literal: nenhum diálogo disparado, nenhum elemento novo no DOM e texto exibido literalmente |
| `test_json_embutido_escapado` | O bloco `<script type="application/json">` não contém `</script` nem `<!--` literais |
| `test_sem_innerhtml_com_dados` | Análise estática: nenhum `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write` recebendo dados |
| `test_observacoes_agregadas_conforme_p11` | Comportamento das visões agregadas segue a opção aprovada na P-11 |

## 4. Filtros — `test_filtros.py` (Playwright)
| Teste | Verifica |
|---|---|
| `test_filtro_cnpj_atualiza_kpis` | Para uma amostra de CNPJs, os KPIs exibidos = oráculo filtrado |
| `test_filtro_setor_atualiza_kpis` | Idem para setor |
| `test_filtros_combinados` | CNPJ + SETOR + ano = oráculo com os três filtros |
| `test_filtro_global_reflete_em_todas_abas` | (se P-10 = global) trocar de aba mantém o filtro e os números |
| `test_limpar_filtros` | Reset volta exatamente aos totais sem filtro |
| `test_filtro_sem_resultado` | Combinação vazia mostra estado "sem dados" e não "R$ 0,00" ambíguo |
| `test_filtro_nao_mistura_naturezas` | Sob qualquer filtro, os KPIs de entrada e de saída continuam separados |

## 5. Offline — `test_offline.py`
| Teste | Verifica |
|---|---|
| `test_arquivo_unico` | `dist/` contém exatamente um `.html` e nenhum outro arquivo de que ele dependa |
| `test_sem_urls_externas` | Regex: nenhum `src=`/`href=` com `http(s)://` ou `//`, nenhum `url(http`, nenhum `@import` |
| `test_sem_apis_de_rede` | Análise estática: ausência de `fetch(`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `import(`, `navigator.sendBeacon` |
| `test_csp_presente` | Meta CSP com `default-src 'none'` e `connect-src 'none'` |
| `test_zero_requisicoes_runtime` | Playwright abre `file://` com `context.route("**/*")` registrando e abortando tudo que não for o próprio arquivo: 0 requisições |
| `test_sem_erros_console` | Nenhum `console.error` nem `pageerror` ao abrir e navegar por todas as abas |
| `test_graficos_renderizam_offline` | Cada aba tem seus `<canvas>` com conteúdo desenhado (pixel não vazio), Sankey incluído |
| `test_vendor_hash` | Bibliotecas embutidas correspondem ao SHA-256 de `vendor/VERSOES.md` |
| `test_dist_nao_contem_fixture` | Marcador de fixture sintética ausente em `dist/` |

## 6. Responsividade — `test_responsivo.py`
| Teste | Verifica |
|---|---|
| `test_sem_rolagem_horizontal[360,768,1440]` | `document.documentElement.scrollWidth <= innerWidth` |
| `test_tabelas_rolam_no_container` | Tabelas largas rolam dentro do contêiner, não na página |
| `test_abas_navegaveis_teclado` | Tab/Enter alternam abas; foco visível |

## Execução
```
python scripts/build.py && pytest tests/ -v
```
Critério: 100% verde. Um `skip` só é aceito com justificativa ligada a uma pendência `adiada` em `pendencias-documentais.md`.

# Guia de revisão das páginas · estilo Nassau

Este guia nasceu da revisão do **Cenário Atual** em 26/11/2026. Ele serve para revisar mais rápido as duas páginas seguintes, **Projeções 2027–2033** (`projecoes`) e **Sensibilidades, precificação e fretes** (`extras`).

Uso local. Não publique este arquivo e não o envie a serviços externos: ele descreve a estrutura de dados sensíveis.

---

## 1. O que mudou no Cenário Atual (26/11)

| # | Mudança | Motivo | Volta quando |
|---|---|---|---|
| 1 | Seção **Carga líquida** (`a-carga`) retirada | O histórico só tem 2025 e a carga integral de 2025 está em aberto (sem ISS, ICMS-ST e IPI) | O Caio mandar a série histórica ou a carga integral de 2025 |
| 2 | **A7**: retirados os avisos de tributos por UF e de municípios | Dado ausente na fonte | Não há previsão |
| 3 | **A8**: retirados "CFOPs mais tributados" e "Carga proporcional por CFOP" | A fonte só tem o valor documental por CFOP, sem tributos | O Caio mandar os tributos por CFOP no mesmo recorte do ranking |
| 4 | **Nomes dos participantes** nos rankings | Chegou o complemento privado de 26/11 (overlay em `fechamento/`) | (já aplicado) |
| 5 | **Caixas que dependem de seleção no filtro** | O cliente não percebia que precisava selecionar algo | (já aplicado) |

Como a mudança 5 funciona: se uma caixa fica vazia por falta de seleção, ela mostra uma linha em caixa alta, **SELECIONE NO FILTRO «<filtro>»: <alvo>**, com borda dourada. Os rótulos vêm do contexto, por isso a mesma regra mostra "Estabelecimento" no principal e "Empresa" nas versões Nassau.

A A8 ficou com base, ranking, rosca e resumo dos CFOPs. A retirada está registrada no `NOTA-ENTREGA.md` (Pendências) e no `PLANO-ESTILO-NASSAU.md`.

---

## 2. Roteiro para cada página

### Passo 1 · Levantamento
- Crie um script de teste temporário (`tests/zz-levantamento.spec.js`). Ele percorre cada quadro da página em todas as combinações de filtro.
  - Use a URL `#a=<aba>&s.<aba>=<sub>&p.<aba>=1`.
  - Registre só **contagens**: linhas, vazio ou cheio, estado. Nunca registre valores ou nomes.
- Classifique cada quadro vazio em uma de três situações:
  - **(a)** vazio por padrão, até o cliente selecionar algo;
  - **(b)** só tem dado em alguns cenários (por exemplo, 2 de 16 combinações);
  - **(c)** a fonte não tem o dado.
- Ao terminar, **apague** o script temporário (e o `zz-foto.spec.js`, se tiver usado).

### Passo 2 · Situações (a) e (b): regra `selecione`
- No config, acrescente ao componente a regra `selecione: [{filtro, em?, fora?, quando?, texto?}]`:
  - `em`: valores que o cliente precisa escolher;
  - `fora`: valores que ele precisa evitar;
  - `quando`: limita a regra a certos valores de outros filtros;
  - `texto`: substitui o alvo gerado automaticamente.
- A mensagem aparece tanto em caixa sem linhas quanto em caixa com estado de bloqueio.
- Revise o texto de `vazio` para que ele combine com a regra.
- Para os quadros que o `gerar_config.py` deriva, reaproveite as regras dos originais (veja `SELECIONE_FAMILIA`, por exemplo).
- Acrescente um caso em `tests/selecione.spec.js`.
- O que já está pronto nas próximas páginas:
  - **Projeções:** carga, família (`p3-fam-*`) e preço pareado (`pp-*`).
  - **Extras:** rastreados (`rr-tab`), margem (`mc-*`), c113 (`c113-*`) e preço pareado.

### Passo 3 · Situação (c): falta o dado na fonte
- Confirme no pacote, olhando só a estrutura e as colunas, que o dado não existe.
- Leve ao Andre as três opções: **retirar**, **pedir ao Caio** ou **manter o aviso**.
- Se a decisão for retirar:
  - Tire a caixa dos **dois** `gerar_config.py` (`estilo-nassau` e `estilo-nassau-aprovacoes`).
  - No lugar, deixe um comentário com a data e o motivo, por exemplo: `# "X" retirado em DD/MM: a fonte não tem Y.`
  - Se sair um **bloco inteiro** da Nassau, registre a omissão em `BLOCOS_OMITIDOS` (`tests/paridade-nassau.spec.js`) e ajuste o `REF_NASSAU`.

### Passo 4 · Pedido ao Caio
- Junte o que faltar em `PEDIDO-CAIO-NOMES-PARTICIPANTES.md`, na seção de pendências. Hoje lá estão a carga líquida e os tributos por CFOP.

### Passo 5 · Rebuild completo
1. Principal: `npm run build`, depois `tema-moderno.py --origem dist/X.html --destino dist/X-moderno.html`.
2. Nassau: `npm run build:nassau`, que já gera a versão moderna.
3. Aprovações, nesta ordem:
   1. `derivar_indicadores.py`
   2. `gerar_config.py`
   3. `build.py --projeto estilo-nassau-aprovacoes`
   4. `sem_textos_atual.py`
   5. `tema-moderno.py`
- O build tem que terminar com **0 erros**. Confira o número de quadros e de avisos de cada versão (no fim do Cenário Atual: Nassau com 78 quadros e 11 avisos, aprovações com 78 e 6).

### Passo 6 · Validação
- Se mexer no motor (`~/.claude/skills/dashboard-engine/`):
  - rode `vitest`, `pytest` e `eslint`;
  - reconstrua com `build:shell`;
  - acrescente regras ao V11 de `regras.py` quando a mudança criar uma opção nova de spec.
- Sempre rode **todos** os testes de tela (Playwright, channel msedge; eram 48 no fim do Cenário Atual), incluindo a paridade com a Nassau.

### Passo 7 · Registro
- `NOTA-ENTREGA.md`: tabela dos quadros que exigem seleção e linha nas Pendências para cada retirada.
- `PLANO-ESTILO-NASSAU.md`: status de cada bloco alterado.
- Memória: só para o que deve **voltar depois**, como `holambra-carga-liquida-retorno`.

---

## 3. Regras fixas

- **Dados reais são sensíveis.** Não publique e não envie a serviços externos. Leia só a estrutura e as contagens, nunca valores ou nomes.
- O **pacote final é só leitura**.
- Mudanças nos **originais do estilo-nassau** dependem de aprovação do Andre.
- **`descricao`** é o rótulo que aparece na tela; **`codigo`** é a chave técnica. Agrupe sempre pelo código.
- A Nassau é só o caso de teste; a entrega final é a Holambra.

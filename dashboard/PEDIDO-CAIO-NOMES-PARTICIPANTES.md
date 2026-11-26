> **Situação (26/11):** os nomes chegaram no complemento privado de rankings e já estão aplicados (ver NOTA-ENTREGA.md). Continua em aberto só a parte da carga líquida, no fim deste pedido.

# Pedido ao Caio · nomes de fornecedores e clientes

Caio, preciso de uma tabela complementar ao pacote final de 26/11/2026 (esquema 3.0). Ela serve para mostrar os nomes reais dos fornecedores e dos clientes nos rankings da dashboard.

## Situação atual

No `dados/rankings_top10_2025.csv`, as linhas com `tipo = participante` têm `codigo` no formato `P-` mais 16 caracteres hexadecimais, e a coluna `descricao` vem vazia. São 873 linhas e 329 pseudônimos distintos, 526 de entrada e 347 de saída.

O mesmo pseudônimo aparece em mais de um estabelecimento e fluxo. Por isso, parece que cada `P-…` identifica um único participante no pacote todo. Confirme, por favor.

## O que enviar

Um arquivo novo, `dados/participantes_2025.csv`, com uma linha por pseudônimo:

| coluna | conteúdo |
|---|---|
| `codigo` | o pseudônimo exatamente como está no ranking (`P-…`) |
| `nome` | razão social ou nome, como na fonte (cadastro do participante no SPED, registro 0150) |
| `documento` | CNPJ só com dígitos. Para pessoa física, deixe vazio e preencha `tipo_pessoa`. |
| `tipo_pessoa` | `PJ` ou `PF` |
| `uf` | UF do cadastro (opcional) |

## Regras

1. Mande todos os 329 códigos do ranking: nenhum faltando e nenhum a mais. Se algum não tiver nome na fonte, deixe `nome` vazio (vazio quer dizer indisponível) e explique o motivo no LEIA-ME.
2. Não altere o `rankings_top10_2025.csv`. A dashboard junta as duas tabelas pela coluna `codigo`.
3. Inclua o arquivo no `manifesto.json` com o SHA-256 e acrescente a tabela ao esquema. O build da dashboard confere o hash.
4. Pessoa física (LGPD): responda se o nome de PF pode aparecer na tela ou se deve continuar como pseudônimo. Sem resposta, mostro "Pessoa física" no lugar do nome.
5. Atualize o `LEIA-ME.md`: hoje ele diz para usar os pseudônimos "na interface e nas exportações". Escreva a nova regra: se os nomes podem aparecer na tela, nas exportações, ou nos dois.
6. Envie pelo mesmo canal privado do pacote. É um dado cadastral sensível.

## Aproveitando o envio · carga líquida do Cenário Atual

Para trazer de volta a seção "Carga líquida" do Cenário Atual, preciso de uma destas duas coisas:
- a série histórica com mais de um ano;
- o fechamento de 2025 com ISS (apuração e pagamento), ICMS-ST (E210) e IPI (E520), para que a carga integral de 2025 deixe de estar "Em aberto".

Obrigado!
André

"""CÓPIA DE AVALIAÇÃO (26/11/2026): caixas 1–5 do bloco de indicadores aprovadas; ver derivar_indicadores.py.

Gera estilo-nassau-aprovacoes/dashboard.config.json: leiaute da Nassau com os dados da Holambra.

Filtros, dimensões e os quadros já validados vêm de ../dashboard.config.json (por id); este script só
reorganiza na ordem das abas da Nassau, ajusta títulos e acrescenta os quadros novos e os avisos.
Rodar sempre que a config principal mudar:  python estilo-nassau-aprovacoes/gerar_config.py
"""
from __future__ import annotations

import copy
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
BASE = json.loads((AQUI.parent / "dashboard.config.json").read_text(encoding="utf-8"))


def _indice(cfg):
    out = {}
    for a in cfg["areas"]:
        for b in a.get("subabas") or [a]:
            for s in b["secoes"]:
                for c in s["componentes"]:
                    out[c["id"]] = c
    return out


ORIGINAIS = _indice(BASE)


def de(cid: str, **mudancas) -> dict:
    """Quadro da config principal com id próprio (prefixo n-) e ajustes pontuais."""
    c = copy.deepcopy(ORIGINAIS[cid])
    c["id"] = f"n-{cid}"
    c.update(mudancas)
    return c


def aviso(cid: str, titulo: str, motivo: str, situacao: str = "sem_dado", largura: str = "metade", **extra) -> dict:
    return {"id": f"n-{cid}", "tipo": "Aviso", "titulo": titulo, "situacao": situacao, "motivo": motivo, "largura": largura, **extra}


def secao(sid, titulo, selo, bloco, componentes, nota=None):
    s = {"id": sid, "titulo": titulo, "selo": selo, "bloco": bloco, "componentes": componentes}
    if nota:
        s["nota"] = nota
    return s


HIST = ("Histórico · 2025", "historico")
PROJ = ("Projeção · 2027–2033", "projecao")
SOMAVEL = {"ano": "2025", "base": "somavel"}
TRIBUTOS_H = ["h_icms", "h_st", "h_iss", "h_pis", "h_cofins", "h_ipi"]
CENARIO = ["escopo", "opcao", "politica", "eixo"]
RK = ["escopo", "fluxo", "familia_rk", "natureza"]
# Mesma regra dos quadros por família da config principal (p3-fam-bar): só 10 dos 16 cenários têm a tabela.
SELECIONE_FAMILIA = ORIGINAIS["p3-fam-bar"]["selecione"]

PENDENTE_R4 = ("Soma entrada com saída (regra R4). Aguarda fórmula aprovada (P-06) antes de exibir número.")
PENDENTE_VAZIOS = ("A soma dos tributos destacados trataria como zero os campos vazios de ICMS-ST, ISS e IPI "
                   "(vazio ≠ zero). Aguarda confirmação de como compor o total.")


def kpi_fluxo(cid, titulo, fluxo, metricas):
    return {"id": f"n-{cid}", "tipo": "KPICard", "titulo": titulo, "tabela": "historico", "metricas": metricas,
            "fixo": {**SOMAVEL, "fluxo": fluxo}, "responds_to": ["escopo", "familia"], "largura": "terco"}


APROVADO = "Saldo (saída − entrada) aprovado na revisão de 26/11/2026."
LIQ = ("Valor − tributos destacados. Só exibe número quando os seis tributos estão preenchidos na fonte; "
       "com algum campo vazio, mostra —.")


def kpi_ind(cid, titulo, metrica, nota):
    return {"id": f"n-{cid}", "tipo": "KPICard", "titulo": titulo, "tabela": "indicadores", "metricas": [metrica],
            "fixo": {"ano": "2025"}, "responds_to": ["escopo", "familia"], "largura": "terco", "rodape": nota}


def tabela_top(cid, titulo, **extra):
    """Tabela do Top 10 com busca e soma das linhas exibidas (valor somável só dentro do recorte)."""
    c = de(cid, titulo=titulo, busca=True, soma_exibidas=True, **extra)
    c["metricas"] = ["rk_valor_fatia" if m == "rk_valor" else m for m in c["metricas"]]
    return c


def rosca_ranking(cid, tipo, titulo):
    return {"id": f"n-{cid}", "tipo": "Donut", "titulo": titulo, "tabela": "rankings_top10", "x": "codigo",
            "metricas": ["rk_valor_fatia"], "top_n": 6, "fixo": {"ano": "2025", "tipo": tipo}, "responds_to": RK,
            "largura": "metade", "vazio": "Sem ranking para este recorte na fonte",
            "rodape": "Fatias entre os itens do Top 10 da fonte; a base do recorte está no cartão acima."}


def ranking_uf(cid, titulo, coluna):
    return {"id": f"n-{cid}", "tipo": "Bar", "titulo": titulo, "tabela": "origem_destino", "x": coluna,
            "metricas": ["od_som"], "ordenar": "desc", "top_n": 10, "horizontal": True, "fixo": SOMAVEL,
            "somar_sobre": ["familia", "natureza", "uf_destino" if coluna == "uf_origem" else "uf_origem"],
            "responds_to": ["escopo", "fluxo"], "largura": "metade"}


# ------------------------------------------------------------------ Aba 1 · Cenário Atual
atual = {
    "id": "atual",
    "titulo": "Cenário Atual · 2025",
    "descricao": "Operações de 2025 por empresa, tipo de operação e classificação. Mesma ordem de quadros da referência Nassau; "
                 "quadros sem dado na fonte da Holambra aparecem com o motivo.",
    "secoes": [
        secao("a-kpis", "Indicadores do período", *HIST, [
            kpi_fluxo("k-ent-valor", "Valor total de entradas", "Entrada", ["h_valor_som"]),
            kpi_fluxo("k-sai-valor", "Valor total de saídas", "Saída", ["h_valor_som"]),
            kpi_ind("k-margem", "Margem bruta de saídas", "i_margem", f"(valor saídas − valor entradas) ÷ valor entradas. {APROVADO}"),
            kpi_fluxo("k-ent-trib", "Tributos destacados nas entradas", "Entrada", TRIBUTOS_H),
            kpi_fluxo("k-sai-trib", "Tributos destacados nas saídas", "Saída", TRIBUTOS_H),
            kpi_ind("k-carga-bruta", "Carga tributária efetiva bruta", "i_carga_bruta", f"(tributos saídas − tributos entradas) ÷ valor saídas. {APROVADO}"),
            kpi_ind("k-ent-liq", "Valor líquido de entradas", "i_liq_ent", LIQ),
            kpi_ind("k-sai-liq", "Valor líquido de saídas", "i_liq_sai", LIQ),
            kpi_ind("k-carga-liq", "Carga tributária efetiva líquida", "i_carga_liq", f"(tributos saídas − tributos entradas) ÷ valor líquido das saídas. {APROVADO}"),
        ], nota="Base somável. Totais de entrada e de saída ficam separados; margem e cargas são saldos (saída − entrada) aprovados em 26/11/2026."),
        secao("a-beneficios", "Benefícios fiscais · 2025", *HIST, [
            de("ben-kpi"),
            de("ben-kpi-vinculo"),
            de("ben-kpi-icms"),
            de("ben-cnpj-tab"),
            de("ben-tipo"),
            de("ben-cod-tab"),
        ], nota="Livros de Benefícios Fiscais 2025 auditados: base excluída declarada e efeito calculado em PIS e Cofins. "
                "Crédito presumido de ICMS identificado: zero. O SP020799 fica em alerta, fora do efeito. "
                "O detalhe por código é por CNPJ (chave CNPJ + código + tipo); o F100 sem código fica em linha própria."),
        secao("a1", "A1 · Valor das operações", *HIST, [
            {"id": "n-a1-familia", "tipo": "Bar", "titulo": "Valor das operações por família · entrada × saída",
             "tabela": "historico", "x": "familia", "series": "fluxo", "metricas": ["h_valor_som"], "ordenar": "dimensao",
             "fixo": SOMAVEL, "responds_to": ["escopo"], "largura": "inteira"},
        ]),
        secao("a2", "A2 · Composição por tributo · A4 · Entrada × Saída", *HIST, [
            {"id": "n-a2-tributos", "tipo": "Bar", "titulo": "A2 · Composição por tributo", "tabela": "historico",
             "x": "fluxo", "metricas": TRIBUTOS_H, "ordenar": "dimensao", "fixo": SOMAVEL,
             "responds_to": ["escopo", "familia"], "largura": "dois_tercos"},
            {"id": "n-a4-fluxo", "tipo": "Donut", "titulo": "A4 · Entrada × Saída", "tabela": "historico", "x": "fluxo",
             "metricas": ["h_valor_som"], "top_n": 2, "centro_total": False, "fixo": SOMAVEL,
             "responds_to": ["escopo", "familia"], "largura": "terco",
             "rodape": "Proporção entre os dois fluxos; sem total no centro (entrada e saída não se somam)."},
            {"id": "n-a2-legenda", "tipo": "DataTable", "titulo": "Totais por tributo", "tabela": "historico",
             "chaves": ["fluxo"], "metricas": ["h_valor_som", *TRIBUTOS_H], "fixo": SOMAVEL,
             "responds_to": ["escopo", "familia"], "largura": "inteira"},
        ], nota="Base somável. Campo vazio = indisponível na fonte; não entra como zero."),
        secao("a8", "A8 · CFOPs", *HIST, [
            de("rk-cfop-base"),
            de("rk-cfop-bar", titulo="CFOPs mais movimentados"),
            rosca_ranking("cfop-rosca", "cfop", "Participação dos CFOPs mais movimentados"),
            tabela_top("rk-cfop-tab", "Resumo dos CFOPs", largura="inteira"),
            # "CFOPs mais tributados" e "Carga proporcional por CFOP" retirados em 26/11: a fonte não tem tributos por CFOP.
        ], nota=ORIGINAIS["rk-cfop-bar"].get("nota") or "Base documental do recorte (empresa, tipo de operação, família e classificação)."),
        secao("a5", "A5 · NCMs", *HIST, [
            de("rk-ncm-base"),
            de("rk-ncm-bar", titulo="NCMs mais movimentados"),
            rosca_ranking("ncm-rosca", "ncm", "Participação dos NCMs mais movimentados"),
            tabela_top("rk-ncm-tab", "Top NCMs", largura="inteira"),
            de("abc-cob"),
            de("abc-tab"),
        ], nota="Ranking: base documental do recorte. Curva ABC: faixa e base copiadas do Excel de cada estabelecimento."),
        secao("a6", "A6 · Top 10 fornecedores e clientes", *HIST, [
            de("rk-participante-bar", titulo="Top 10 participantes (Entrada = fornecedores · Saída = clientes)"),
            tabela_top("rk-participante-tab", "Detalhe dos participantes"),
        ], nota="Nome do participante como nos Excels de origem; o código P-… é a chave técnica. O tipo de operação define o lado: Entrada mostra fornecedores e Saída, clientes. "
                "A fonte não traz tributos por participante."),
        secao("a7", "A7 · Geografia", *HIST, [
            de("rotas-som", titulo="Fluxo econômico · UF origem → destino (base somável)"),
            de("rotas-doc", titulo="Fluxo econômico · UF origem → destino (base documental)"),
            ranking_uf("uf-origem", "Ranking por UF de origem", "uf_origem"),
            ranking_uf("uf-destino", "Ranking por UF de destino", "uf_destino"),
        ], nota="Linha de rota não é documento. NI = UF não identificada."),
    ],
}

# ------------------------------------------------------------------ Aba 2 · Projeções
proj = {
    "id": "projecoes",
    "titulo": "Projeções 2027–2033",
    "descricao": "Uma seleção por vez: ano projetado, opção da cooperativa, política de preço e eixo das bases de ICMS/ISS "
                 "(na Holambra, o cenário ocupa o lugar do ano-base da Nassau).",
    "portao": {
        "titulo": "Escolha o cenário da projeção",
        "texto": "Como o ano-base na referência, a Holambra pede uma escolha consciente antes de mostrar números projetados: "
                 "opção da cooperativa, política de preço, eixo das bases de ICMS/ISS e ano. Ajuste na barra de filtros e confirme.",
        "filtros": ["opcao", "politica", "eixo", "ano"],
        "botao": "Ver projeções com este cenário",
    },
    "secoes": [
        secao("b-kpis", "Indicadores projetados", *PROJ, [
            de("c-kpi", titulo="Carga líquida gerencial no ano projetado"),
            de("c-kpi-sem"),
            de("c-kpi-com"),
        ], nota="Projeção gerencial auditada: preço total preservado, IBS/CBS fora das bases de ICMS e ISS, mesma carteira "
                "com e sem opção. Carga = saldos de IBS, CBS e ICMS + ST + ISS + IPI; % sobre a receita líquida da mesma seleção."),
        secao("b-auditoria", "Auditoria da classificação de CFOPs", *PROJ, [
            aviso("auditoria", "Auditoria da classificação de CFOPs",
                  "A projeção da Holambra não é montada por CFOP; não há grupos de cálculo (débitos, créditos, excluídos) para auditar.",
                  largura="inteira"),
        ]),
        secao("b-beneficios", "Benefícios fiscais projetados", *PROJ, [
            aviso("beneficios-proj", "Benefícios fiscais projetados",
                  "Os benefícios de 2025 (exclusões de base de PIS e Cofins) estão no Cenário Atual. A fonte não projeta "
                  "benefícios para 2027–2033; a hipótese SP020745 fica na aba de sensibilidades.", largura="inteira"),
        ]),
        secao("b2", "B2 · Composição por tributo projetado", *PROJ, [
            {"id": "n-b2-ano", "tipo": "Bar", "titulo": "Tributos projetados por ano", "tabela": "projecao_familia", "x": "ano",
             "metricas": ["pf_ibs", "pf_cbs", "pf_icms", "pf_iss", "pf_st", "pf_ipi"], "ordenar": "dimensao",
             "responds_to": [*CENARIO, "fluxo", "familia"], "largura": "inteira",
             "vazio": "Cenário sem projeção por família na fonte (10 dos 16 cenários têm esta tabela).", "selecione": SELECIONE_FAMILIA},
        ], nota="IBS/CBS de entrada é crédito potencial; de saída é débito projetado. Família Todas: subtotal da fonte."),
        secao("b3", "B3 · Regime atual × novo regime", *PROJ, [
            de("p3-saldos", titulo="Tributos legados (ICMS, ST, ISS, IPI) × IBS e CBS · saldo por ano"),
            de("p3-ibscbs"),
            de("p3-legados"),
        ]),
        secao("b-carga", "Carga líquida projetada", *PROJ, [
            de("c-ano-bar"),
            de("c-ano-pct"),
            de("p3-cs-tab"),
        ], nota="Carga líquida gerencial auditada, com e sem opção pela cooperativa na mesma carteira."),
        secao("b-comp", "Composição e Entrada × Saída projetadas", *PROJ, [
            {"id": "n-b-fluxo", "tipo": "Bar", "titulo": "IBS e CBS · entrada × saída", "tabela": "projecao_familia",
             "x": "fluxo", "metricas": ["pf_ibs", "pf_cbs"], "ordenar": "dimensao",
             "responds_to": [*CENARIO, "ano", "familia"], "largura": "metade",
             "vazio": "Cenário sem projeção por família na fonte.", "selecione": SELECIONE_FAMILIA},
            de("p3-fam-tab", titulo="Tributos projetados por família"),
        ]),
        secao("b1", "B1 · Evolução por estabelecimento", *PROJ, [
            de("p3-cs-escopo"),
            de("p3-escopo-tab", titulo="Por estabelecimento e total do grupo"),
        ]),
        secao("b-cfop", "CFOPs projetados", *PROJ, [
            aviso("cfop-proj", "CFOPs projetados", "A projeção da fonte é por família, não por CFOP.", largura="inteira"),
        ]),
        secao("b-ncm", "NCMs projetados", *PROJ, [
            aviso("ncm-proj", "NCMs projetados", "A projeção da fonte é por família, não por NCM.", largura="inteira"),
        ]),
        secao("b-participantes", "Top 10 fornecedores e clientes projetados", *PROJ, [
            aviso("participantes-proj", "Fornecedores e clientes projetados",
                  "A projeção da fonte é por família, não por participante.", largura="inteira"),
        ]),
        secao("b-uf", "UFs e municípios projetados", *PROJ, [
            aviso("uf-proj", "UFs e municípios projetados", "A projeção da fonte não tem recorte geográfico.", largura="inteira"),
        ]),
    ],
}

# ------------------------------------------------------------------ Aba 3 · exclusivos da Holambra
extra = {
    "id": "extras",
    "titulo": "Sensibilidades, precificação e fretes",
    "descricao": "Conteúdo que só existe na Holambra: sensibilidade do aproveitamento de créditos, hipótese SP020745 "
                 "(fora do cenário principal), fretes, coorte de 113 vendas, preço pareado, margem declarada da PJ e "
                 "subconjuntos rastreados.",
    "secoes": [],
}
for a in BASE["areas"]:
    blocos = a.get("subabas") or [a]
    for b in blocos:
        for s in b["secoes"]:
            if s["id"] in ("p3-sens", "p3-sp", "fretes-s") or a["id"] == "precificacao":
                s2 = copy.deepcopy(s)
                s2["id"] = f"x-{s['id']}"
                for c in s2["componentes"]:
                    c["id"] = f"n-{c['id']}"
                extra["secoes"].append(s2)

# Rótulos dos filtros no vocabulário da Nassau
filtros = copy.deepcopy(BASE["filtros"])
ROTULOS = {"escopo": "Empresa", "fluxo": "Tipo de operação", "natureza": "Classificação da operação", "ano": "Ano projetado"}
for f in filtros:
    f["rotulo"] = ROTULOS.get(f["id"], f["rotulo"])

# Seção da Holambra → bloco da Nassau (estilo-nassau/estrutura-nassau.json); conferido em tests/paridade-nassau.spec.js
REF_NASSAU = {
    "atual": {"a-kpis": "kpis", "a-beneficios": "beneficios", "a1": "a1", "a2": "a2-a4",
              "a8": "a8", "a5": "a5", "a6": "a6", "a7": "a7"},
    "projecoes": {"b-kpis": "kpis", "b-auditoria": "auditoria", "b-beneficios": "beneficios", "b2": "b2", "b3": "b3",
                  "b-carga": "carga", "b-comp": "comp", "b1": "b1", "b-cfop": "cfop", "b-ncm": "ncm",
                  "b-participantes": "participantes", "b-uf": "uf"},
}
# Fica fora da config (o schema da engine não aceita chaves extras na seção).
(AQUI / "paridade-nassau.json").write_text(json.dumps(REF_NASSAU, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# project.yaml: cabeçalho próprio + tabelas, estados, tema e orçamento copiados da dashboard principal.
CABECALHO_PROJETO = """# CÓPIA DE AVALIAÇÃO (26/11/2026) · estilo-nassau com as caixas 1–5 aprovadas. Não substitui ../estilo-nassau.
# Antes do build: python estilo-nassau-aprovacoes/derivar_indicadores.py
# GERADO por estilo-nassau-aprovacoes/gerar_config.py.
# Fonte: pacote final do Caio de 26/11/2026, esquema 3.0 (somente leitura). Tabelas e estados vêm de ../project.yaml.
# Build: python ~/.claude/skills/dashboard-engine/engine/build/build.py --projeto estilo-nassau-aprovacoes
# Métricas: as da principal + indicadores aprovados (metrics.yaml desta pasta, regravado por gerar_config.py).
nome: holambra-estilo-nassau-aprovacoes
titulo: Holambra
subtitulo: Histórico 2025, benefícios 2025 e carga líquida gerencial 2027–2033
versao_dados: Holambra - dashboard - 26-11-2026 · esquema 3.0
engine: 0.1.0
fontes:
  dir: "../../Documentos p Desenvolvimento/Holambra - Pacote final para dashboard do Andre - 2026-11-26/dados"
  manifesto: "../../Documentos p Desenvolvimento/Holambra - Pacote final para dashboard do Andre - 2026-11-26/manifesto.json"
  overlay: ../fechamento
saida: ../dist/holambra-estilo-nassau-aprovacoes.html
metricas: metrics.yaml
codificacao: gzip-b64
adaptador: ../adaptador.py

"""
principal = (AQUI.parent / "project.yaml").read_text(encoding="utf-8")
INDICADORES = """  indicadores:
    arquivo: ../../../dashboard/estilo-nassau-aprovacoes/derivados/indicadores_2025.csv
    sha256: {sha}
    chaves: [escopo_id, ano, familia]
    descricao: "Derivada de historico_2025 (base somável): Entrada e Saída pareadas por escopo e família; saldos aprovados em 26/11/2026"
"""
import hashlib
_sha = hashlib.sha256((AQUI / "derivados" / "indicadores_2025.csv").read_bytes()).hexdigest()
_tab = principal[principal.index("tabelas:"):]
_i = _tab.index("  historico:")
_tab = _tab[:_i] + INDICADORES.format(sha=_sha) + _tab[_i:]
# Benefício por código: descrição sem o prefixo do código (derivar_beneficios_codigo.py).
_sha_ben = hashlib.sha256((AQUI / "derivados" / "beneficios_2025_por_codigo.csv").read_bytes()).hexdigest()
_ben_fonte = "    arquivo: beneficios_2025_por_codigo.csv\n"
assert _tab.count(_ben_fonte) == 1, "beneficios_codigo: arquivo não encontrado no project.yaml principal"
_tab = _tab.replace(_ben_fonte, "    arquivo: ../../../dashboard/estilo-nassau-aprovacoes/derivados/beneficios_2025_por_codigo.csv\n"
                    f"    sha256: {_sha_ben}\n")
(AQUI / "project.yaml").write_text(CABECALHO_PROJETO + _tab, encoding="utf-8")

# metrics.yaml da cópia: métricas da principal + bloco dos indicadores aprovados (preservado da própria cópia).
_m_cop = (AQUI / "metrics.yaml").read_text(encoding="utf-8")
_marca = "  # ---------------------------------------------------------------- CÓPIA DE AVALIAÇÃO"
_bloco = _m_cop[_m_cop.index(_marca):]
_m_pri = (AQUI.parent / "metrics.yaml").read_text(encoding="utf-8").rstrip(chr(10)) + chr(10) * 2
(AQUI / "metrics.yaml").write_text(_m_pri + _bloco, encoding="utf-8")

# Todas as abas sem textos explicativos (descrição, notas de seção, fórmulas e rodapés dos quadros).
# O que a engine escreve sozinha (resumo de filtros, rodapés automáticos, selos) some via sem_textos_atual.py.
# Avisos (quadros sem dado) e mensagens de vazio continuam.
for area in (atual, proj, extra):
    area.pop("descricao", None)
    for s in area["secoes"]:
        s.pop("nota", None)
        for c in s["componentes"]:
            for k in ("rodape", "nota", "notas", "subtitulo"):
                c.pop(k, None)

cfg = {"ocultar_filtros_fixos": BASE.get("ocultar_filtros_fixos", False), "filtros": filtros, "dimensoes": BASE["dimensoes"], "areas": [atual, proj, extra]}
destino = AQUI / "dashboard.config.json"
destino.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
n = sum(len(s["componentes"]) for a in cfg["areas"] for s in a["secoes"])
av = sum(1 for a in cfg["areas"] for s in a["secoes"] for c in s["componentes"] if c["tipo"] == "Aviso")
print(f"{destino.name}: {len(cfg['areas'])} abas, {sum(len(a['secoes']) for a in cfg['areas'])} seções, {n} quadros ({av} avisos)")

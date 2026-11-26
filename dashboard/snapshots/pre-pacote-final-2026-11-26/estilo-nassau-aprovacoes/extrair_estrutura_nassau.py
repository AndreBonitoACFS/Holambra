"""Extrai só a ESTRUTURA do dashboard da Nassau (abas, blocos na ordem, contagem de KPIs, gráficos e tabelas).

Lê apenas a marcação entre `panel-atual` e o rodapé; os <script> de dados nunca são lidos (dados de outro cliente).
Grava estilo-nassau/estrutura-nassau.json, a referência congelada do teste de paridade (tests/paridade-nassau.spec.js).
Rodar só se o HTML da Nassau mudar:  python estilo-nassau/extrair_estrutura_nassau.py [--verificar]
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
NASSAU = AQUI.parents[1] / "Dashboard - Projeções Nassau.html"
DESTINO = AQUI / "estrutura-nassau.json"

# Bloco de cada peça pelo id do canvas/tabela (ordem importa: o primeiro padrão que casar vence).
REGRAS = {
    "atual": [
        (r"^(chart|table)BenefAtual", "beneficios"),
        (r"^chartA1$", "a1"),
        (r"^chartCargaLiquida", "carga"),
        (r"^chartA[24]$", "a2-a4"),
        (r"^(chart|table)A8", "a8"),
        (r"^(chart|table)A5", "a5"),
        (r"^chartA6", "a6"),
        (r"^(chart|table)A7", "a7"),
    ],
    "projecoes": [
        (r"^tableCFOPAuditoria$", "auditoria"),
        (r"^(chart|table)Benef", "beneficios"),
        (r"^chartB2$", "b2"),
        (r"^chartB3$", "b3"),
        (r"^chartProjCargaLiquida", "carga"),
        (r"^chartProj(ComposicaoTributo|EntradaSaida)$", "comp"),
        (r"^chartB1$", "b1"),
        (r"^(chart|table)ProjCFOP", "cfop"),
        (r"^(chart|table)ProjNCM", "ncm"),
        (r"^chartProj(Fornecedores|Clientes)$", "participantes"),
        (r"^(chart|table)Proj(UF|Municipios)", "uf"),
    ],
}
# Marcadores que abrem um bloco de KPIs (os cards não têm id de bloco próprio).
MARCADORES = [
    (r'id="beneficios-module-atual"', "beneficios"),
    (r'cfop-audit-card', "auditoria"),
    (r'class="section-hdr">Impacto dos Benef', "beneficios"),
]
PECA = re.compile(
    r'<canvas[^>]*\bid="(?P<canvas>[^"]+)"|<table[^>]*\bid="(?P<table>[^"]+)"|class="kpi-card[ "]|<h3[^>]*>(?P<h3>.*?)</h3>'
    r'|id="proj-gate"|' + "|".join(f"(?:{m})" for m, _ in MARCADORES)
)


def _marcacao() -> dict[str, str]:
    txt = NASSAU.read_text(encoding="utf-8", errors="replace")
    ini = txt.index('<div id="panel-atual"')
    meio = txt.index('<div id="panel-proj"')
    fim = txt.index('<div class="footer"')
    assert "<script" not in txt[ini:fim], "marcação das abas contém <script>; o extrator não deve ler dados"
    return {"atual": txt[ini:meio], "projecoes": txt[meio:fim]}


def _blocos(aba: str, html: str) -> dict:
    blocos: list[dict] = []
    portao = False
    atual = "kpis"
    pendente: list[str] = []  # títulos <h3> vêm antes do canvas: vão para o bloco da próxima peça

    def bloco(bid: str) -> dict:
        if not blocos or blocos[-1]["id"] != bid:
            assert all(b["id"] != bid for b in blocos), f"{aba}: bloco '{bid}' reaparece fora de ordem"
            blocos.append({"id": bid, "kpis": 0, "graficos": 0, "tabelas": 0, "titulos": [], "pecas": []})
        return blocos[-1]

    for m in PECA.finditer(html):
        s = m.group(0)
        if s == 'id="proj-gate"':
            portao = True
            continue
        marcador = next((b for pad, b in MARCADORES if re.search(pad, s)), None)
        if marcador:
            atual = marcador
            bloco(atual)
            continue
        ident = m.group("canvas") or m.group("table")
        if ident:
            atual = next((b for pad, b in REGRAS[aba] if re.search(pad, ident)), None)
            assert atual, f"{aba}: peça '{ident}' sem bloco nas REGRAS"
            b = bloco(atual)
            b["graficos" if m.group("canvas") else "tabelas"] += 1
            b["pecas"].append(ident)  # ids da marcação (âncoras das capturas da etapa 5)
        elif m.group("h3") is not None:
            titulo = re.sub(r"<[^>]+>", "", m.group("h3")).strip()
            pendente.append(titulo)
            continue
        else:
            bloco(atual)["kpis"] += 1
        if pendente and blocos:
            blocos[-1]["titulos"].extend(pendente)
            pendente.clear()
    return {"id": aba, "portao": portao, "blocos": blocos}



def extrair() -> dict:
    abas = [_blocos(aba, html) for aba, html in _marcacao().items()]
    return {
        "fonte": NASSAU.name,
        "nota": "Somente estrutura (ordem de blocos e contagem de peças). Nenhum valor da Nassau é lido.",
        "abas": abas,
    }


if __name__ == "__main__":
    est = extrair()
    novo = json.dumps(est, ensure_ascii=False, indent=2) + "\n"
    if "--verificar" in sys.argv:
        ok = DESTINO.exists() and DESTINO.read_text(encoding="utf-8") == novo
        print("estrutura-nassau.json em dia" if ok else "estrutura-nassau.json DESATUALIZADO")
        sys.exit(0 if ok else 1)
    DESTINO.write_text(novo, encoding="utf-8")
    for a in est["abas"]:
        print(a["id"], "portão" if a["portao"] else "", [f'{b["id"]}({b["kpis"]}k/{b["graficos"]}g/{b["tabelas"]}t)' for b in a["blocos"]])

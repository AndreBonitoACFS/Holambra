"""Bateria de estresse da dashboard-engine: extrai os cubos do HTML da Nassau para CSVs locais.

Nassau é SÓ caso de teste (escala e regressão do validador), não entrega. Os CSVs gerados contêm dados
reais de outro cliente: ficam nesta pasta, fora de qualquer publicação (R8). Este script lê o HTML como texto
(json.loads das constantes literais), não executa JavaScript e imprime só contagens e nomes de campos.

Uso: python extrair.py [--forma]   (--forma: só mostra a estrutura, sem gravar)
"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

AQUI = Path(__file__).resolve().parent
HTML = AQUI.parent / "Dashboard - Projeções Nassau.html"
DADOS = AQUI / "dados"
CONSTANTES = ["DADOS_ATUAL", "DADOS_PROJ", "CARGA_ATUAL_TIPO_ANO", "CFOP_ATUAL_TIPO_ANO",
              "NCM_ATUAL_TIPO_ANO", "RELACOES_ATUAL_TIPO_ANO", "MUNICIPIOS_ATUAL_TIPO_ANO"]


def carregar() -> dict:
    out = {}
    with open(HTML, encoding="utf-8") as f:
        for linha in f:
            s = linha.strip()
            for nome in CONSTANTES:
                pre = f"const {nome}"
                if s.startswith(pre) and nome not in out:
                    corpo = s.split("=", 1)[1].strip().rstrip(";")
                    out[nome] = json.loads(corpo)
    faltam = set(CONSTANTES) - set(out)
    if faltam:
        raise SystemExit(f"constantes não encontradas: {sorted(faltam)}")
    return out


def forma(x, prof=0, maxprof=5) -> str:
    if prof >= maxprof:
        return type(x).__name__
    if isinstance(x, dict):
        ks = list(x)
        amostra = forma(x[ks[0]], prof + 1, maxprof) if ks else "∅"
        return f"dict[{len(ks)}]→{amostra}"
    if isinstance(x, list):
        if x and isinstance(x[0], dict):
            campos = Counter(k for r in x for k in r)
            return f"list[{len(x)}] de registros {sorted(campos)}"
        return f"list[{len(x)}]"
    return type(x).__name__


def gravar(nome: str, linhas: list[dict]) -> int:
    campos = list(dict.fromkeys(k for r in linhas for k in r))
    DADOS.mkdir(exist_ok=True)
    with open(DADOS / f"{nome}.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=campos, extrasaction="ignore")
        w.writeheader()
        for r in linhas:
            w.writerow({k: ("" if r.get(k) is None else r.get(k)) for k in campos})
    return len(linhas)


def achatar_empresa_ano_tipo(cubo: dict, chave_lista: str | None = None) -> list[dict]:
    """empresa → ano → tipo → [registros] (ou → {grupo: [registros]}) em linhas planas."""
    linhas = []
    for emp, anos in cubo.items():
        for ano, tipos in anos.items():
            for tipo, regs in tipos.items():
                if isinstance(regs, list):
                    for i, r in enumerate(regs):
                        if isinstance(r, dict):
                            linhas.append({"empresa": emp, "ano": ano, "tipo": tipo, "ordem": i + 1, **r})
                elif isinstance(regs, (int, float)) or regs is None:
                    linhas.append({"empresa": emp, "ano": ano, "tipo": tipo, "valor": regs})
    return linhas


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    d = carregar()
    for nome in CONSTANTES:
        if isinstance(d[nome], dict) and nome in ("DADOS_ATUAL", "DADOS_PROJ"):
            print(f"{nome}: blocos {[k for k in d[nome] if k not in ('anos', 'empresas')]}")
            for k, v in d[nome].items():
                if k not in ("anos", "empresas", "por_ano_base"):
                    print(f"  {k}: {forma(v)}")
        else:
            print(f"{nome}: {forma(d[nome])}")
    if "--forma" in sys.argv:
        return 0
    n = {}
    n["carga"] = gravar("carga", achatar_empresa_ano_tipo(d["CARGA_ATUAL_TIPO_ANO"]))
    n["cfop"] = gravar("cfop", achatar_empresa_ano_tipo(d["CFOP_ATUAL_TIPO_ANO"]))
    n["ncm"] = gravar("ncm", achatar_empresa_ano_tipo(d["NCM_ATUAL_TIPO_ANO"]))
    n["municipios"] = gravar("municipios", achatar_empresa_ano_tipo(d["MUNICIPIOS_ATUAL_TIPO_ANO"]))
    n["relacoes"] = gravar("relacoes", achatar_empresa_ano_tipo(d["RELACOES_ATUAL_TIPO_ANO"]))
    # empresa → ano → tributo → valor (formato longo)
    for nome, cubo in (("hist_tributos", d["DADOS_ATUAL"]["A2"]), ("proj_tributos", d["DADOS_PROJ"]["B2"]),
                       ("proj_tipo", d["DADOS_PROJ"]["B5"]), ("proj_b3", d["DADOS_PROJ"]["B3"])):
        linhas = [{"empresa": e, "ano": a, "item": t, "valor": v}
                  for e, anos in cubo.items() for a, ts in anos.items() for t, v in ts.items()]
        n[nome] = gravar(nome, linhas)
    print("itens:", {k: sorted({r["item"] for r in [{"item": t} for e in c.values() for a in e.values() for t in a]})
                     for k, c in (("B2", d["DADOS_PROJ"]["B2"]), ("B3", d["DADOS_PROJ"]["B3"]), ("B5", d["DADOS_PROJ"]["B5"]))})
    print("linhas gravadas:", n)
    return 0


if __name__ == "__main__":
    sys.exit(main())

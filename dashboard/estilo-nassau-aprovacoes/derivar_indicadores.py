"""CÓPIA DE AVALIAÇÃO · gera derivados/indicadores_2025.csv a partir de historico_2025.csv (somente leitura).

Uma linha por escopo × família (base somável, 2025), pareando Entrada e Saída da mesma linha da fonte.
Aprovado na revisão de 26/11/2026: margem bruta, carga efetiva bruta e líquida como SALDO (saída − entrada).
Caixas 3 e 4 (valor líquido) seguem a opção (b): só há número quando os seis tributos estão preenchidos;
qualquer campo vazio deixa o total de tributos e o valor líquido vazios (vazio ≠ zero).
Atualiza o sha256 da tabela em project.yaml. Rodar antes do build:  python estilo-nassau-aprovacoes/derivar_indicadores.py
"""
from __future__ import annotations

import csv
import hashlib
import re
from pathlib import Path

AQUI = Path(__file__).resolve().parent
FONTE = AQUI.parents[1] / "Documentos p Desenvolvimento" / "Holambra - Pacote final para dashboard do Andre - 2026-11-26" / "dados" / "historico_2025.csv"
DESTINO = AQUI / "derivados" / "indicadores_2025.csv"
TRIBUTOS = ["icms", "st", "iss", "pis", "cofins", "ipi"]
COLUNAS = ["escopo_id", "ano", "familia", "valor_ent", "valor_sai", "trib_ent", "trib_sai",
           "liq_ent", "liq_sai", "dif_valor", "saldo_trib"]


def num(s: str) -> float | None:
    return float(s) if s.strip() else None


def tributos(r: dict | None) -> float | None:
    if r is None:
        return None
    vals = [num(r[c]) for c in TRIBUTOS]
    return None if any(v is None for v in vals) else sum(vals)


def menos(a, b):
    return None if a is None or b is None else a - b


par: dict[tuple, dict] = {}
with FONTE.open(encoding="utf-8", newline="") as f:
    for r in csv.DictReader(f):
        if r["base"] == "somavel" and r["ano"] == "2025":
            par.setdefault((r["escopo_id"], r["ano"], r["familia"]), {})[r["fluxo"]] = r

linhas = []
for (esc, ano, fam), fl in par.items():
    e, s = fl.get("Entrada"), fl.get("Saída")
    ve, vs = (num(e["valor"]) if e else None), (num(s["valor"]) if s else None)
    te, ts = tributos(e), tributos(s)
    linhas.append({"escopo_id": esc, "ano": ano, "familia": fam, "valor_ent": ve, "valor_sai": vs,
                   "trib_ent": te, "trib_sai": ts, "liq_ent": menos(ve, te), "liq_sai": menos(vs, ts),
                   "dif_valor": menos(vs, ve), "saldo_trib": menos(ts, te)})

DESTINO.parent.mkdir(exist_ok=True)
with DESTINO.open("w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, COLUNAS, lineterminator="\n")
    w.writeheader()
    for l in linhas:
        w.writerow({k: ("" if v is None else repr(v) if isinstance(v, float) else v) for k, v in l.items()})

sha = hashlib.sha256(DESTINO.read_bytes()).hexdigest()
proj = AQUI / "project.yaml"
proj.write_text(re.sub(r"(arquivo: \S*indicadores_2025\.csv\n\s+sha256: )\w+", rf"\g<1>{sha}",
                       proj.read_text(encoding="utf-8")), encoding="utf-8")
vazios = {c: sum(1 for l in linhas if l[c] is None) for c in COLUNAS[3:]}
print(f"{DESTINO.name}: {len(linhas)} linhas; vazios por coluna: {vazios}")

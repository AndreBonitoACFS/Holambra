"""Gera derivados/beneficios_2025_por_codigo.csv a partir do CSV do pacote final (somente leitura).

Única diferença para a fonte: a coluna descricao perde o prefixo "<codigo_fiscal> — ", que repetia a coluna
do código no quadro "Benefício por código e tipo" (pedido de 26/11/2026). Linhas sem o prefixo (F100) ficam iguais.
Rodar antes de gerar_config.py, que lê o SHA-256 deste arquivo.
"""
from __future__ import annotations

import csv
from pathlib import Path

AQUI = Path(__file__).resolve().parent
FONTE = AQUI.parents[1] / "Documentos p Desenvolvimento" / "Holambra - Pacote final para dashboard do Andre - 2026-11-26" / "dados" / "beneficios_2025_por_codigo.csv"
DESTINO = AQUI / "derivados" / "beneficios_2025_por_codigo.csv"

with FONTE.open(encoding="utf-8-sig", newline="") as f:
    leitor = csv.DictReader(f)
    colunas, linhas = leitor.fieldnames, list(leitor)

tiradas = 0
for r in linhas:
    prefixo = f"{r['codigo_fiscal']} — "
    if r["codigo_fiscal"] and r["descricao"].startswith(prefixo):
        r["descricao"] = r["descricao"][len(prefixo):]
        tiradas += 1

DESTINO.parent.mkdir(exist_ok=True)
with DESTINO.open("w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, colunas, lineterminator="\n")
    w.writeheader()
    w.writerows(linhas)
print(f"{DESTINO.name}: {len(linhas)} linhas; prefixo do código retirado em {tiradas}")

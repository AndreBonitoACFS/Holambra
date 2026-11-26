"""Validações da Holambra para a troca das tabelas de fechamento (esquema.json 3.0 do pacote final).

Chamadas por ~/.claude/skills/dashboard-engine/adapters/replace_tables.py:
  validar_pacote(dir_novas, arquivos) — uma vez: versão do esquema e manifesto (bytes + SHA-256) do retorno do Caio;
  validar_troca(tid, atual, novo)     — por tabela: domínios de ano/cenário/opção/política, unidades e estados.
As mensagens trazem só contagens e nomes de colunas, nunca valores de linhas.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import polars as pl
import yaml

AQUI = Path(__file__).resolve().parent
VERSAO_ESQUEMA = "3.0"
ANOS_PROJECAO = {str(a) for a in range(2027, 2034)}
CENARIOS = {str(c) for c in range(16)}
OPCOES = {"SEM", "COM"}
POLITICAS = {"Total preservado", "IBS e CBS por fora"}
UNIDADES_2025 = {"BRL", "fracao"}
COLUNAS_FRACAO = {"percentual_integral", "margem_percentual"}


def _estados_conhecidos() -> set[str]:
    p = yaml.safe_load((AQUI / "project.yaml").read_text(encoding="utf-8"))
    return set((p.get("estados") or {}).keys())


def _indicadores_conhecidos() -> set[str]:
    c = json.loads((AQUI / "dashboard.config.json").read_text(encoding="utf-8"))
    return set(c["dimensoes"]["indicador"]["rotulos"])


def _achar(dir_novas: Path, nome: str) -> Path | None:
    for d in (dir_novas, dir_novas.parent):
        if (d / nome).exists():
            return d / nome
    return None


def validar_pacote(dir_novas: Path, arquivos: list[str]) -> list[tuple[str, str, str]]:
    out = []
    esq = _achar(dir_novas, "esquema.json")
    if esq is None:
        out.append(("TROCA-VERSAO", "erro", "esquema.json não encontrado no retorno"))
    else:
        v = json.loads(esq.read_text(encoding="utf-8")).get("versao", "")
        if v.split(".")[0] != VERSAO_ESQUEMA.split(".")[0]:
            out.append(("TROCA-VERSAO", "erro", f"versão do esquema {v or '(vazia)'} incompatível com {VERSAO_ESQUEMA}"))
        elif v != VERSAO_ESQUEMA:
            out.append(("TROCA-VERSAO", "aviso", f"versão do esquema {v} difere de {VERSAO_ESQUEMA}; conferir colunas e estados"))
    man = _achar(dir_novas, "manifesto.json")
    if man is None:
        out.append(("TROCA-MANIFESTO", "erro", "manifesto.json não encontrado no retorno"))
        return out
    entradas = json.loads(man.read_text(encoding="utf-8")).get("arquivos", [])
    if isinstance(entradas, dict):  # pacote final: {caminho: {bytes, sha256, ...}}
        entradas = [{"arquivo": k, **v} for k, v in entradas.items()]
    for arq in arquivos:
        f = dir_novas / arq
        if not f.exists():
            continue
        e = next((x for x in entradas if (man.parent / x["arquivo"]).resolve() == f.resolve()), None)
        if e is None:
            out.append(("TROCA-MANIFESTO", "erro", f"{arq}: fora do manifesto"))
            continue
        dados = f.read_bytes()
        if len(dados) != e.get("bytes", len(dados)) or hashlib.sha256(dados).hexdigest() != e.get("sha256"):
            out.append(("TROCA-MANIFESTO", "erro", f"{arq}: tamanho ou SHA-256 difere do manifesto"))
    return out


def _fora(df: pl.DataFrame, col: str, permitidos: set[str]) -> int:
    if col not in df.columns:
        return 0
    return df.filter(pl.col(col).is_null() | ~pl.col(col).is_in(sorted(permitidos))).height


def validar_troca(tid: str, atual: pl.DataFrame, novo: pl.DataFrame) -> list[tuple[str, str, str]]:
    out = []
    regras = {
        "fechamento_2025": [("ano", {"2025"}), ("unidade", UNIDADES_2025), ("indicador", _indicadores_conhecidos())],
        "fechamento_2027_2033": [("ano", ANOS_PROJECAO), ("cenario_id", CENARIOS)],
        "fechamento_coorte_113": [("ano", ANOS_PROJECAO), ("opcao", OPCOES), ("politica", POLITICAS)],
    }.get(tid, [])
    for col, perm in regras:
        n = _fora(novo, col, perm)
        if n:
            out.append(("TROCA-DOMINIO", "erro", f"{tid}.{col}: {n} linhas fora do domínio esperado"))
    if "estado" in novo.columns:
        desconhecidos = set(novo.get_column("estado").drop_nulls().unique().to_list()) - _estados_conhecidos()
        if desconhecidos:
            out.append(("TROCA-ESTADOS", "erro", f"{tid}.estado: {len(desconhecidos)} código(s) sem mapeamento em project.yaml"))
    for col in COLUNAS_FRACAO & set(novo.columns):
        x = novo.get_column(col).cast(pl.Float64, strict=False)
        if x.drop_nulls().abs().gt(1.5).any():
            out.append(("TROCA-UNIDADES", "erro", f"{tid}.{col}: valores acima de 1,5 numa coluna de fração (pontos percentuais por engano?)"))
    if tid == "fechamento_2025" and {"indicador", "unidade"} <= set(novo.columns):
        pct = novo.filter(pl.col("indicador").str.starts_with("percentual") & (pl.col("unidade") != "fracao")).height
        if pct:
            out.append(("TROCA-UNIDADES", "erro", f"{tid}: {pct} indicador(es) percentuais sem unidade fracao"))
    return out

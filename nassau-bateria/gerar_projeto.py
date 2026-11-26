"""Gera a camada de projeto da bateria Nassau (project.yaml, metrics.yaml, dashboard.config.json) em ./projeto.

Escala comparável à referência (≈55 gráficos) sobre os cubos extraídos por extrair.py. Não é entrega:
serve para medir tamanho/tempo de build e exercitar o planner (somar_sobre sem linha de total, total só
na tabela, chaves derivadas) e o validador. Nenhum nome de empresa é escrito na configuração.
"""
from __future__ import annotations

import json
from pathlib import Path

import yaml

AQUI = Path(__file__).resolve().parent
PROJ = AQUI / "projeto"

TRIB_CF = ["icms", "icms_st", "ipi", "pis", "cofins", "iss"]
ROT_TRIB = {"icms": "ICMS", "icms_st": "ICMS-ST", "ipi": "IPI", "pis": "PIS", "cofins": "Cofins", "iss": "ISS"}


def project() -> dict:
    return {
        "nome": "nassau-bateria",
        "titulo": "Bateria de estresse · referência Nassau",
        "subtitulo": "Teste de escala da engine — não é entrega; dados de outro cliente, uso local",
        "versao_dados": "extraído de Dashboard - Projeções Nassau.html",
        "fontes": {"dir": "../dados"},
        "saida": "dist/nassau-bateria.html",
        "codificacao": "gzip-b64",
        "tabelas": {
            "carga": {"arquivo": "carga.csv", "chaves": ["empresa", "ano", "tipo"]},
            "hist_tributos": {"arquivo": "hist_tributos.csv", "chaves": ["empresa", "ano", "item"]},
            "proj_tributos": {"arquivo": "proj_tributos.csv", "chaves": ["empresa", "ano", "item"], "totais": {"item": "Total"}},
            "proj_b3": {"arquivo": "proj_b3.csv", "chaves": ["empresa", "ano", "item"], "totais": {"item": "total"}},
            "proj_tipo": {"arquivo": "proj_tipo.csv", "chaves": ["empresa", "ano", "item"]},
            "cfop": {"arquivo": "cfop.csv", "chaves": ["empresa", "ano", "tipo", "cfop"]},
            "ncm": {"arquivo": "ncm.csv", "chaves": ["empresa", "ano", "tipo", "ncm", "ordem"],
                    "descricao": "NCM repete por (empresa, ano, tipo): a ordem da linha entra na chave"},
            "municipios": {"arquivo": "municipios.csv", "chaves": ["empresa", "ano", "tipo", "uf_norm", "cidade", "ordem"],
                           "derivadas": {"uf_norm": "COALESCE(uf, uf_participante, 'NI')"},
                           "descricao": "UF vem em uf ou uf_participante conforme a empresa; normalizada por derivada"},
            "relacoes": {"arquivo": "relacoes.csv", "chaves": ["empresa", "ano", "tipo", "ordem"], "pii": ["razao_social", "cnpj"]},
        },
        "orcamento": {"html_mb": 8, "codigo_mb": 1.2},
    }


def met(tab, col, rot, uni="BRL", **kw):
    return {"rotulo": rot, "tabela": tab, "coluna": col, "unidade": uni, "base": "documental", "agregacao": "soma", **kw}


def metrics() -> dict:
    m = {
        "carga_v": met("carga", "valor", "Carga"),
        "ht_v": met("hist_tributos", "valor", "Tributo (histórico)"),
        "pt_v": met("proj_tributos", "valor", "Tributo projetado"),
        "pb3_v": met("proj_b3", "valor", "Composição projetada"),
        "ptipo_v": met("proj_tipo", "valor", "Projeção por tipo"),
        "cf_valor": met("cfop", "valor_total", "Valor (CFOP)"), "cf_carga": met("cfop", "carga_total", "Carga (CFOP)"),
        "nc_valor": met("ncm", "valor_total", "Valor (NCM)"), "nc_carga": met("ncm", "carga_total", "Carga (NCM)"),
        "nc_aliq": {"rotulo": "Alíquota efetiva (NCM)", "tabela": "ncm", "num": "carga_total", "den": "valor_total",
                    "unidade": "fracao", "base": "documental", "agregacao": "razao"},
        "mu_valor": met("municipios", "valor_total", "Valor (município)"), "mu_carga": met("municipios", "carga_total", "Carga (município)"),
        "mu_docs": met("municipios", "qtd_documentos", "Documentos", "contagem"),
        "re_valor": met("relacoes", "valor_total", "Valor (relações)"), "re_carga": met("relacoes", "carga_total", "Carga (relações)"),
    }
    for t in TRIB_CF:
        m[f"cf_{t}"] = met("cfop", t, f"{ROT_TRIB[t]} (CFOP)")
        m[f"nc_{t}"] = met("ncm", t, f"{ROT_TRIB[t]} (NCM)")
    return {"metricas": m}


def comp(i, tipo, titulo, tabela, **kw):
    return {"id": f"n{i:02d}", "tipo": tipo, "titulo": titulo, "tabela": tabela, "largura": "metade", **kw}


def config() -> dict:
    H, P = ["empresa", "ano_h"], ["empresa", "ano_p"]
    c = []
    i = iter(range(1, 200))
    # Cenário atual · carga
    s_carga = [
        comp(next(i), "KPICard", "Carga do recorte", "carga", metricas=["carga_v"], responds_to=H + ["tipo"]),
        comp(next(i), "Stacked", "Carga por ano e tipo", "carga", x="ano", series="tipo", metricas=["carga_v"], somar_sobre=["empresa"]),
        comp(next(i), "Bar", "Carga por empresa", "carga", x="empresa", metricas=["carga_v"], responds_to=["ano_h", "tipo"], ordenar="desc"),
        comp(next(i), "Line", "Carga por ano e empresa", "carga", x="ano", series="empresa", metricas=["carga_v"], responds_to=["tipo"]),
        comp(next(i), "DataTable", "Carga · detalhe", "carga", chaves=["empresa", "ano", "tipo"], metricas=["carga_v"], largura="inteira"),
    ]
    s_trib = [
        comp(next(i), "Stacked", "Tributos por ano", "hist_tributos", x="ano", series="item", metricas=["ht_v"], somar_sobre=["empresa"]),
        comp(next(i), "Bar", "Tributos da empresa no ano", "hist_tributos", x="item", metricas=["ht_v"], responds_to=H),
        comp(next(i), "Line", "Tributos por ano (empresa)", "hist_tributos", x="ano", series="item", metricas=["ht_v"], responds_to=["empresa"]),
        comp(next(i), "Bar", "Tributos por empresa", "hist_tributos", x="empresa", metricas=["ht_v"], responds_to=["ano_h"], somar_sobre=["item"]),
        comp(next(i), "DataTable", "Tributos · detalhe", "hist_tributos", chaves=["empresa", "item"], metricas=["ht_v"], responds_to=["ano_h"]),
    ]
    R = ["ano_h", "tipo"]
    s_cfop = [
        comp(next(i), "Bar", "Top 15 CFOP por valor", "cfop", x="cfop", metricas=["cf_valor"], top_n=15, ordenar="desc", horizontal=True, responds_to=R, somar_sobre=["empresa"]),
        comp(next(i), "Bar", "Top 15 CFOP por carga", "cfop", x="cfop", metricas=["cf_carga"], top_n=15, ordenar="desc", horizontal=True, responds_to=R, somar_sobre=["empresa"]),
    ] + [comp(next(i), "Bar", f"Top 10 CFOP · {ROT_TRIB[t]}", "cfop", x="cfop", metricas=[f"cf_{t}"], top_n=10, ordenar="desc", horizontal=True,
              responds_to=R, somar_sobre=["empresa"], largura="terco") for t in TRIB_CF] + [
        comp(next(i), "DataTable", "CFOP · detalhe", "cfop", chaves=["cfop"], metricas=["cf_valor", "cf_carga"] + [f"cf_{t}" for t in TRIB_CF],
             responds_to=H + ["tipo"], ordenar="desc", top_n=50, largura="inteira"),
        comp(next(i), "Line", "Valor CFOP por ano e tipo", "cfop", x="ano", series="tipo", metricas=["cf_valor"], responds_to=["empresa"], somar_sobre=["cfop"]),
    ]
    s_ncm = [
        comp(next(i), "Bar", "Top 15 NCM por valor", "ncm", x="ncm", metricas=["nc_valor"], top_n=15, ordenar="desc", horizontal=True, responds_to=R, somar_sobre=["empresa", "ordem"]),
        comp(next(i), "Bar", "Top 15 NCM por carga", "ncm", x="ncm", metricas=["nc_carga"], top_n=15, ordenar="desc", horizontal=True, responds_to=R, somar_sobre=["empresa", "ordem"]),
    ] + [comp(next(i), "Bar", f"Top 10 NCM · {ROT_TRIB[t]}", "ncm", x="ncm", metricas=[f"nc_{t}"], top_n=10, ordenar="desc", horizontal=True,
              responds_to=R, somar_sobre=["empresa", "ordem"], largura="terco") for t in TRIB_CF] + [
        comp(next(i), "DataTable", "NCM · detalhe", "ncm", chaves=["ncm"], metricas=["nc_valor", "nc_carga", "nc_aliq"],
             responds_to=H + ["tipo"], somar_sobre=["ordem"], ordenar="desc", top_n=100, largura="inteira"),
        comp(next(i), "Bar", "Valor NCM por empresa", "ncm", x="empresa", metricas=["nc_valor"], responds_to=R, somar_sobre=["ncm", "ordem"]),
        comp(next(i), "Bar", "Top 15 NCM · alíquota efetiva", "ncm", x="ncm", metricas=["nc_aliq"], top_n=15, ordenar="desc", horizontal=True,
             responds_to=H + ["tipo"], somar_sobre=["ordem"]),
    ]
    s_mun = [
        comp(next(i), "Bar", "Valor por UF", "municipios", x="uf_norm", metricas=["mu_valor"], top_n=15, ordenar="desc", responds_to=R, somar_sobre=["empresa", "cidade", "ordem"]),
        comp(next(i), "Sankey", "Tipo → UF", "municipios", origem="tipo", destino="uf_norm", metricas=["mu_valor"], top_n=20, responds_to=["ano_h"],
             somar_sobre=["empresa", "cidade", "ordem"]),
        comp(next(i), "DataTable", "Municípios · top 30", "municipios", chaves=["uf_norm", "cidade"], metricas=["mu_valor", "mu_carga", "mu_docs"],
             responds_to=H + ["tipo"], somar_sobre=["ordem"], ordenar="desc", top_n=30),
        comp(next(i), "Bar", "Documentos por UF", "municipios", x="uf_norm", metricas=["mu_docs"], top_n=15, ordenar="desc", responds_to=R, somar_sobre=["empresa", "cidade", "ordem"]),
        comp(next(i), "Stacked", "Valor por ano e tipo (municípios)", "municipios", x="ano", series="tipo", metricas=["mu_valor"],
             somar_sobre=["empresa", "uf_norm", "cidade", "ordem"]),
    ]
    s_rel = [
        comp(next(i), "Bar", "Relações por tipo", "relacoes", x="tipo", metricas=["re_valor"], responds_to=H, somar_sobre=["ordem"]),
        comp(next(i), "Line", "Relações por ano e tipo", "relacoes", x="ano", series="tipo", metricas=["re_valor"], somar_sobre=["empresa", "ordem"]),
        comp(next(i), "Bar", "Carga nas relações por empresa", "relacoes", x="empresa", metricas=["re_carga"], responds_to=["ano_h", "tipo_rel"], somar_sobre=["ordem"]),
        comp(next(i), "DataTable", "Relações · resumo", "relacoes", chaves=["empresa", "tipo"], metricas=["re_valor", "re_carga"], responds_to=["ano_h"], somar_sobre=["ordem"]),
    ]
    s_proj = [
        comp(next(i), "KPICard", "Total projetado", "proj_tributos", metricas=["pt_v"], responds_to=P),
        comp(next(i), "Stacked", "Tributos projetados por ano", "proj_tributos", x="ano", series="item", metricas=["pt_v"], somar_sobre=["empresa"]),
        comp(next(i), "Bar", "Tributos projetados da empresa no ano", "proj_tributos", x="item", metricas=["pt_v"], responds_to=P),
        comp(next(i), "Line", "Total projetado por empresa", "proj_tributos", x="ano", series="empresa", metricas=["pt_v"], fixo={"item": "Total"}),
        comp(next(i), "Bar", "IBS por empresa", "proj_tributos", x="empresa", metricas=["pt_v"], fixo={"item": "IBS"}, responds_to=["ano_p"]),
        comp(next(i), "Bar", "CBS por empresa", "proj_tributos", x="empresa", metricas=["pt_v"], fixo={"item": "CBS"}, responds_to=["ano_p"]),
        comp(next(i), "DataTable", "Tributos projetados · detalhe", "proj_tributos", chaves=["empresa", "item"], metricas=["pt_v"], responds_to=["ano_p"], incluir_total=True, largura="inteira"),
        comp(next(i), "Stacked", "Regime antigo e IBS/CBS por ano", "proj_b3", x="ano", series="item", metricas=["pb3_v"], somar_sobre=["empresa"]),
        comp(next(i), "Line", "Composição por ano (empresa)", "proj_b3", x="ano", series="item", metricas=["pb3_v"], responds_to=["empresa"]),
        comp(next(i), "KPICard", "IBS/CBS no ano", "proj_b3", metricas=["pb3_v"], fixo={"item": "ibs_cbs"}, responds_to=P),
        comp(next(i), "Bar", "Projeção por tipo e ano", "proj_tipo", x="ano", series="item", metricas=["ptipo_v"], somar_sobre=["empresa"]),
        comp(next(i), "Line", "Saídas projetadas por empresa", "proj_tipo", x="ano", series="empresa", metricas=["ptipo_v"], fixo={"item": "Saída"}),
        comp(next(i), "DataTable", "Projeção por tipo · detalhe", "proj_tipo", chaves=["empresa", "ano", "item"], metricas=["ptipo_v"], largura="inteira"),
    ]
    secoes_atual = [
        {"titulo": "Carga", "bloco": "historico", "componentes": s_carga},
        {"titulo": "Tributos", "bloco": "historico", "componentes": s_trib},
        {"titulo": "CFOP", "bloco": "historico", "componentes": s_cfop},
        {"titulo": "NCM", "bloco": "historico", "componentes": s_ncm},
        {"titulo": "Municípios", "bloco": "historico", "componentes": s_mun},
        {"titulo": "Relações (sem identificação de parceiros)", "bloco": "historico", "componentes": s_rel},
    ]
    return {
        "filtros": [
            {"id": "empresa", "rotulo": "Empresa", "coluna": "empresa", "padrao": None},
            {"id": "ano_h", "rotulo": "Ano (histórico)", "coluna": "ano", "padrao": "2025"},
            {"id": "ano_p", "rotulo": "Ano (projeção)", "coluna": "ano", "padrao": "2026"},
            {"id": "tipo", "rotulo": "Tipo", "coluna": "tipo", "padrao": "Entrada"},
            {"id": "tipo_rel", "rotulo": "Relação", "coluna": "tipo", "padrao": "fornecedores"},
        ],
        "dimensoes": {
            "empresa": {"rotulo": "Empresa"}, "ano": {"rotulo": "Ano"}, "tipo": {"rotulo": "Tipo"}, "item": {"rotulo": "Item"},
            "cfop": {"rotulo": "CFOP"}, "ncm": {"rotulo": "NCM"}, "uf_norm": {"rotulo": "UF", "rotulos": {"NI": "UF não identificada"}},
            "cidade": {"rotulo": "Município"},
        },
        "areas": [
            {"id": "atual", "titulo": "Cenário atual", "secoes": secoes_atual},
            {"id": "proj", "titulo": "Projeções", "secoes": [{"titulo": "Projeções 2026–2033", "bloco": "projecao", "componentes": s_proj}]},
        ],
    }


def main():
    PROJ.mkdir(exist_ok=True)
    (PROJ / "project.yaml").write_text(yaml.safe_dump(project(), allow_unicode=True, sort_keys=False), encoding="utf-8")
    (PROJ / "metrics.yaml").write_text(yaml.safe_dump(metrics(), allow_unicode=True, sort_keys=False), encoding="utf-8")
    cfg = config()
    (PROJ / "dashboard.config.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
    n = sum(len(s["componentes"]) for a in cfg["areas"] for s in a["secoes"])
    g = sum(1 for a in cfg["areas"] for s in a["secoes"] for k in s["componentes"] if k["tipo"] not in ("KPICard", "DataTable"))
    print(f"componentes: {n} (gráficos: {g})")


if __name__ == "__main__":
    main()

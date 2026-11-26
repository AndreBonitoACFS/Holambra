"""Bateria de estresse da dashboard-engine sobre a referência Nassau (só teste; nunca entrega).

1. build limpo: tem de passar; mede tempo, tamanho e cubos;
2. variantes: cada uma provoca uma regra do validador usando inconsistências REAIS do arquivo de referência
   (NCM com várias descrições, NCM repetido por chave, ano "0" no CFOP, UF em outra coluna, PII nas relações);
3. runtime (Edge, offline): abertura, troca de filtro e de área, sem erros e sem rede.

Saída: relatorio.json (só contagens, tempos e códigos de regra — nenhum valor de linha).
Uso: python rodar.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import yaml

AQUI = Path(__file__).resolve().parent
ENGINE = Path.home() / ".claude/skills/dashboard-engine/engine"
sys.path.insert(0, str(ENGINE / "build"))
import build as B  # noqa: E402

ORIGINAL = AQUI.parent / "Dashboard - Projeções Nassau.html"


def editar(dirp: Path, nome: str, fn):
    p = dirp / nome
    if nome.endswith(".json"):
        d = json.loads(p.read_text(encoding="utf-8"))
        fn(d)
        p.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    else:
        d = yaml.safe_load(p.read_text(encoding="utf-8"))
        fn(d)
        p.write_text(yaml.safe_dump(d, allow_unicode=True, sort_keys=False), encoding="utf-8")


def comp(cfg, cid):
    for a in cfg["areas"]:
        for s in a["secoes"]:
            for k in s["componentes"]:
                if k["id"] == cid:
                    return k
    raise KeyError(cid)


def ncm_tab(cfg):
    return next(k for a in cfg["areas"] for s in a["secoes"] for k in s["componentes"] if k["titulo"] == "NCM · detalhe")


def rel_tab(cfg):
    return next(k for a in cfg["areas"] for s in a["secoes"] for k in s["componentes"] if k["titulo"] == "Relações · resumo")


def bar_ncm(cfg):
    return next(k for a in cfg["areas"] for s in a["secoes"] for k in s["componentes"] if k["titulo"] == "Top 15 NCM por valor")


# (regra esperada, severidade, descrição, alteração)
VARIANTES = [
    ("V10", "erro", "NCM com mais de uma descrição na referência",
     lambda d: editar(d, "dashboard.config.json", lambda c: ncm_tab(c).update(atributos=["desc_ncm"]))),
    ("V06", "erro", "NCM repete por (empresa, ano, tipo) — chave sem a ordem da linha",
     lambda d: editar(d, "project.yaml", lambda p: p["tabelas"]["ncm"].update(chaves=["empresa", "ano", "tipo", "ncm"]))
     or editar(d, "dashboard.config.json", lambda c: [k.update(somar_sobre=[x for x in k.get("somar_sobre", []) if x != "ordem"])
                                                       for a in c["areas"] for s in a["secoes"] for k in s["componentes"] if k["tabela"] == "ncm"])),
    ("V13", "erro", "razão social de parceiro levada a uma tabela",
     lambda d: editar(d, "dashboard.config.json", lambda c: rel_tab(c).update(atributos=["razao_social"]))),
    ("V20", "aviso", "CFOP com ano '0' fora do domínio",
     lambda d: editar(d, "dashboard.config.json", lambda c: c["dimensoes"]["ano"].update(dominio=[str(a) for a in range(2019, 2034)]))),
    ("V21", "aviso", "mapa de rótulos de UF incompleto",
     lambda d: editar(d, "dashboard.config.json", lambda c: c["dimensoes"]["uf_norm"].update(checar_rotulos=True))),
    ("V12", "erro", "Top NCM sem top_n (milhares de categorias)",
     lambda d: editar(d, "dashboard.config.json", lambda c: bar_ncm(c).pop("top_n"))),
    ("V15", "erro", "orçamento de HTML apertado (0,5 MB)",
     lambda d: editar(d, "project.yaml", lambda p: p["orcamento"].update(html_mb=0.5))),
    ("V19", "erro", "UF normalizada fora do eixo e sem somar_sobre",
     lambda d: editar(d, "dashboard.config.json", lambda c: [k.update(somar_sobre=[x for x in k["somar_sobre"] if x != "uf_norm"])
                                                       for a in c["areas"] for s in a["secoes"] for k in s["componentes"]
                                                       if k["tabela"] == "municipios" and "uf_norm" in k.get("somar_sobre", [])])),
]


def copia() -> Path:
    tmp = Path(tempfile.mkdtemp(prefix="nassau-var-"))
    shutil.copytree(AQUI / "projeto", tmp / "projeto", ignore=shutil.ignore_patterns("dist"))
    p = yaml.safe_load((tmp / "projeto/project.yaml").read_text(encoding="utf-8"))
    p["fontes"]["dir"] = str((AQUI / "dados").resolve())
    (tmp / "projeto/project.yaml").write_text(yaml.safe_dump(p, allow_unicode=True, sort_keys=False), encoding="utf-8")
    return tmp / "projeto"


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    rel = {"limpo": {}, "variantes": [], "runtime": {}}
    t0 = time.perf_counter()
    r = B.construir(AQUI / "projeto")
    rel["limpo"] = {
        "ok": r["ok"], "erros": r["erros"], "avisos": r["avisos"], "cubos": len(r["cubos"]),
        "segundos_build": round(time.perf_counter() - t0, 2),
        "html_mb": round(r["tamanhos"]["html_bytes"] / 1048576, 2) if r["tamanhos"] else None,
        "dados_mb": round(r["tamanhos"]["dados_bytes"] / 1048576, 2) if r["tamanhos"] else None,
        "referencia_mb": round(ORIGINAL.stat().st_size / 1048576, 2),
        "linhas_fonte_max_por_cubo": max(c.get("linhas_fonte", 0) for c in r["cubos"].values()),
    }
    print("limpo:", rel["limpo"])
    falhas = 0 if r["ok"] else 1
    for regra, sev, desc, alterar in VARIANTES:
        d = copia()
        try:
            alterar(d)
            rv = B.construir(d, so_validar=(regra != "V15"))
            achou = any(p["regra"] == regra and p["severidade"] == sev for p in rv["problemas"])
            outras = sorted({p["regra"] for p in rv["problemas"]} - {regra})
        finally:
            shutil.rmtree(d.parent, ignore_errors=True)
        rel["variantes"].append({"regra": regra, "severidade": sev, "caso": desc, "disparou": achou, "outras_regras": outras})
        print(f"{'OK ' if achou else 'FALHA'} {regra} ({sev}): {desc}" + (f" · também {outras}" if outras else ""))
        falhas += 0 if achou else 1

    html = AQUI / "projeto/dist/nassau-bateria.html"
    tmp_js = ENGINE / ".runtime-nassau.mjs"  # ESM resolve 'playwright' a partir da pasta do script
    shutil.copy2(AQUI / "runtime.mjs", tmp_js)
    try:
        out = subprocess.run(["node", str(tmp_js), str(html)], cwd=ENGINE, capture_output=True, text=True, encoding="utf-8")
    finally:
        tmp_js.unlink(missing_ok=True)
    try:
        rel["runtime"] = json.loads(out.stdout.strip().splitlines()[-1])
    except (IndexError, json.JSONDecodeError):
        rel["runtime"] = {"erro_execucao": (out.stderr or out.stdout)[-500:]}
    print("runtime:", rel["runtime"])
    if rel["runtime"].get("erros") or rel["runtime"].get("rede") or "erro_execucao" in rel["runtime"]:
        falhas += 1
    rel["ok"] = falhas == 0
    (AQUI / "relatorio.json").write_text(json.dumps(rel, ensure_ascii=False, indent=2), encoding="utf-8")
    print("BATERIA", "OK" if rel["ok"] else f"FALHOU ({falhas})")
    return 0 if rel["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())

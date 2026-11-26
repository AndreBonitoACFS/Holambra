"""Cópias "clique" do estilo Nassau: clicar numa barra/ponto/fatia filtra os demais quadros.

Lê a config JÁ GERADA da pasta de origem (não altera a origem) e grava, numa pasta irmã:
  - project.yaml  (mesmas fontes; só nome, saída e caminho das métricas ajustados)
  - dashboard.config.json  (mesma config + `ao_clicar` nos quadros do mapa abaixo)

Uso (depois de regenerar a origem, se ela mudou):
    python aplicar-clique.py estilo-nassau
    python aplicar-clique.py estilo-nassau-aprovacoes
Em seguida, build + (aprovações) sem_textos_atual.py + tema-moderno.py; ver NOTA-CLIQUE.md.

O build confere cada `ao_clicar` (V23): filtro existente, mesma coluna do eixo e quadro que não responde
ao próprio filtro. Quadros cujo eixo não tem filtro (código, UF, tipo de benefício, % de aproveitamento) ficam de fora.
"""
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent

# id do quadro → filtro que o clique define (iguais nas duas variantes do estilo Nassau).
CLIQUE = {
    # Cenário atual 2025
    "n-a1-familia": "familia",   # → KPIs do topo, tributos por fluxo, rosca e legenda
    "n-a2-tributos": "fluxo",    # → rankings, rotas e UFs
    "n-a4-fluxo": "fluxo",
    # Projeções 2027–2033
    "n-b2-ano": "ano",           # → KPIs, tributos por fluxo, tabelas do ano
    "n-p3-saldos": "ano",
    "n-c-ano-bar": "ano",
    "n-c-ano-pct": "ano",
    "n-b-fluxo": "fluxo",        # → composição por ano e tabela por família
    "n-p3-cs-escopo": "escopo",  # → praticamente toda a aba
    # Precificação e fretes
    "n-fr-classe": "classe",     # → Sankey de rotas de frete
    "n-p3-sens-line": "ano",
    "n-p3-sp-ano": "ano",
    "n-c113-margem": "ano",
    "n-pp-ano": "ano",
    "n-mc-margem": "ano",
}


def componentes(config):
    for area in config["areas"]:
        for bloco in area.get("subabas") or [area]:
            for sec in bloco["secoes"]:
                yield from sec["componentes"]


def main():
    if len(sys.argv) != 2:
        sys.exit("uso: python aplicar-clique.py <estilo-nassau|estilo-nassau-aprovacoes>")
    origem = AQUI / sys.argv[1]
    destino = AQUI / f"{sys.argv[1]}-clique"
    destino.mkdir(exist_ok=True)

    config = json.loads((origem / "dashboard.config.json").read_text(encoding="utf-8"))
    vistos = set()
    for spec in componentes(config):
        fid = CLIQUE.get(spec["id"])
        if fid:
            spec["ao_clicar"] = {"filtro": fid}
            vistos.add(spec["id"])
    faltam = sorted(set(CLIQUE) - vistos)
    if faltam:
        sys.exit(f"quadros do mapa ausentes em {origem.name}: {faltam}")
    (destino / "dashboard.config.json").write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    yaml = (origem / "project.yaml").read_text(encoding="utf-8")
    nome = re.search(r"^nome:\s*(\S+)", yaml, re.M).group(1)
    yaml = re.sub(r"^nome:.*$", f"nome: {nome}-clique", yaml, count=1, flags=re.M)
    yaml = re.sub(r"^saida:.*$", f"saida: ../dist/{nome}-clique.html", yaml, count=1, flags=re.M)
    met = re.search(r"^metricas:\s*(\S+)", yaml, re.M).group(1)
    if not met.startswith("../"):  # métricas locais da origem (aprovações) continuam sendo lidas de lá
        yaml = re.sub(r"^metricas:.*$", f"metricas: ../{origem.name}/{met}", yaml, count=1, flags=re.M)
    cab = (f"# CÓPIA \"CLIQUE\" de {origem.name}/ (GERADO por aplicar-clique.py; não editar à mão).\n"
           f"# Igual à origem + filtro por clique em {len(CLIQUE)} quadros. A origem não muda.\n")
    (destino / "project.yaml").write_text(cab + yaml, encoding="utf-8")
    print(f"{destino.name}: {len(vistos)} quadros com ao_clicar → saída dist/{nome}-clique.html")


if __name__ == "__main__":
    main()

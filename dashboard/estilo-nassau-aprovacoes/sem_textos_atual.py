"""Esconde, em todas as abas, os textos que a engine gera sozinha.

Resumo "Filtros ativos", rodapés automáticos dos quadros, notas dos KPIs, selos de base ("Base somável")
e o parágrafo explicativo do portão das projeções.
Os textos vindos da config já saem em gerar_config.py. Os avisos (quadros sem dado) continuam.

Rodar depois do build e antes do tema-moderno (o tema copia o <head> da origem):
    python estilo-nassau-aprovacoes/sem_textos_atual.py
"""
import sys
from pathlib import Path

HTML = Path(__file__).resolve().parent.parent / "dist" / "holambra-estilo-nassau-aprovacoes.html"

ALVOS = [".area-desc", ".secao-nota", ".filters-resumo", ".card-foot", ".kpi small", ".card-head .sub", ".card-head .selos",
         ".portao > p"]
CSS = f'<style id="sem-textos-atual">{",".join(ALVOS)}{{display:none!important}}</style>'


def main():
    alvo = Path(sys.argv[1]) if len(sys.argv) > 1 else HTML
    txt = alvo.read_text(encoding="utf-8")
    if 'id="sem-textos-atual"' in txt:
        print(f"{alvo.name}: já aplicado")
        return
    if "</head>" not in txt:
        sys.exit("</head> não encontrado.")
    alvo.write_text(txt.replace("</head>", f"{CSS}\n</head>", 1), encoding="utf-8")
    print(f"{alvo.name}: textos automáticos ocultos em todas as abas")


if __name__ == "__main__":
    main()

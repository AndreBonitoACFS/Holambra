"""Gera a ÚNICA dashboard em uso: dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html.

Cadeia completa a partir do pacote (somente leitura):
  indicadores derivados → config das aprovações → cópia "clique" → build (validador + oráculo + SHA)
  → textos automáticos ocultos → tema moderno. O HTML claro intermediário é apagado no fim.
Nenhuma outra variante é gerada. Usado por `npm run build` e pelo globalSetup do `npm test`.
"""
import os
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
BUILD = Path.home() / ".claude/skills/dashboard-engine/engine/build/build.py"
INTERMEDIARIO = AQUI / "dist/holambra-estilo-nassau-aprovacoes-clique.html"
FINAL = AQUI / "dist/holambra-estilo-nassau-aprovacoes-clique-moderno.html"

PASSOS = [
    ["estilo-nassau-aprovacoes/derivar_indicadores.py"],
    ["estilo-nassau-aprovacoes/derivar_beneficios_codigo.py"],
    ["estilo-nassau-aprovacoes/gerar_config.py"],
    ["aplicar-clique.py", "estilo-nassau-aprovacoes"],
    [str(BUILD), "--projeto", "estilo-nassau-aprovacoes-clique"],
    ["estilo-nassau-aprovacoes/sem_textos_atual.py", str(INTERMEDIARIO)],
    ["tema-moderno.py", "--origem", str(INTERMEDIARIO), "--destino", str(FINAL)],
]


def main():
    env = {**os.environ, "PYTHONIOENCODING": "utf-8"}
    for passo in PASSOS:
        # Qualquer falha (validador, oráculo, SHA) interrompe a cadeia.
        subprocess.run([sys.executable, *passo], cwd=AQUI, env=env, check=True)
    INTERMEDIARIO.unlink(missing_ok=True)
    print(f"OK: {FINAL.relative_to(AQUI)}")


if __name__ == "__main__":
    main()

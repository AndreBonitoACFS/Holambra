"""Gera dist/holambra-dashboard-moderno.html a partir de dist/holambra-dashboard.html.

Cópia com visual "Noturno Holambra" (skill awesome-dashboard): tema escuro e navegação lateral.
Só muda o tema:
- `tema` do payload (tokens CSS + paleta do ECharts);
- uma camada de CSS acrescentada depois do CSS da engine;
- a camada de movimento (movimento.css + movimento.js, regras da skill web-motion);
- o modo claro opcional (claro.css + botão no movimento.js, preferência no localStorage).
Os datasets saem idênticos: o script confere o SHA-256 antes e depois.

Uso: python tema-moderno.py   (rodar de novo depois de cada `npm run build`)
     python tema-moderno.py --origem dist/holambra-estilo-nassau.html --destino dist/holambra-estilo-nassau-moderno.html
"""
import argparse
import base64
import gzip
import hashlib
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).parent
ORIGEM = AQUI / "dist" / "holambra-dashboard.html"
DESTINO = AQUI / "dist" / "holambra-dashboard-moderno.html"

# Tema escuro com o dourado da marca como acento.
# Paleta de séries conferida em OKLCH: L 0.48–0.67 e C ≥ 0.10 sobre fundo escuro.
TEMA = {
    "navy": "#0A1020",
    "navy2": "#4C9BE8",
    "gold": "#D4A24C",
    "gold2": "#E9C27A",
    "ink": "#E6ECF5",
    "muted": "#8A97AD",
    "line": "rgba(148,163,184,0.14)",
    "bg": "#0A1020",
    "surface": "#111A2C",
    "entrada": "#4C9BE8",
    "saida": "#C08A35",
    "favoravel": "#34D399",
    "desfavoravel": "#F87171",
    "neutro": "#8A97AD",
    "aviso_bg": "rgba(212,162,76,0.10)",
    "aviso_ink": "#F1D39A",
    "bloqueio_bg": "rgba(248,113,113,0.10)",
    "bloqueio_ink": "#FCA5A5",
    "info_bg": "rgba(76,155,232,0.10)",
    "info_ink": "#BBD7F7",
    "paleta": ["#4C9BE8", "#C08A35", "#14A89A", "#9B7BE0", "#DB664C", "#7E9B2A", "#D9669B", "#6C8CF5"],
}

CSS = """
/* Tema "Noturno Holambra" (tema-moderno.py): escuro, navegação lateral, KPIs em destaque. */
:root{color-scheme:dark;--lado:256px;--raio:16px;--raio-s:10px;--card:#111A2C;--card2:#0D1526;--campo:#0C1424;--borda:rgba(148,163,184,.12);--borda-f:rgba(148,163,184,.22);--brilho:inset 0 1px 0 rgba(255,255,255,.04);--sombra:0 10px 30px -12px rgba(0,0,0,.6);--ouro-g:linear-gradient(135deg,#E9C27A,#B8832F)}
html{background:#0A1020}
body{font:13.5px/1.55 "Segoe UI Variable Text","Segoe UI",Inter,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;min-height:100vh;
  background:radial-gradient(900px 500px at 85% -10%,rgba(76,155,232,.10),transparent 60%),radial-gradient(700px 400px at 20% 0%,rgba(212,162,76,.07),transparent 60%),#0A1020;background-attachment:fixed}
::selection{background:rgba(212,162,76,.35)}
*{scrollbar-color:rgba(148,163,184,.25) transparent;scrollbar-width:thin}

/* Esqueleto: barra lateral + conteúdo */
#app{display:grid;grid-template-columns:var(--lado) minmax(0,1fr);grid-template-rows:1fr auto;min-height:100vh}
.topo{grid-column:1;grid-row:1/span 2;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;flex-wrap:nowrap;gap:0;padding:24px 18px;
  background:linear-gradient(180deg,#0D1628,#0A1222);border:0;border-right:1px solid var(--borda);color:var(--ink)}
.topo>div:first-child{padding:0 6px 22px;border-bottom:1px solid var(--borda)}
.topo h1{margin:0;font-size:18px;font-weight:700;letter-spacing:-.01em;display:flex;align-items:center;gap:12px;color:#fff}
.topo h1::before{content:"H";flex:none;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--ouro-g);color:#1A1205;font-size:17px;font-weight:800;box-shadow:0 6px 18px -6px rgba(212,162,76,.7)}
.topo p{margin:10px 0 0;font-size:12px;line-height:1.45;color:var(--muted)}
.topo-acoes{margin-top:auto;display:flex;flex-direction:column;gap:8px;padding-top:16px;border-top:1px solid var(--borda)}
.btn-claro{width:100%;text-align:left;border-radius:var(--raio-s);padding:9px 12px;font-size:12.5px;color:var(--ink);background:rgba(255,255,255,.03);border:1px solid var(--borda);transition:.15s}
.btn-claro:hover{background:rgba(255,255,255,.07);border-color:var(--borda-f)}
.conteudo{grid-column:2;grid-row:1;max-width:1480px;width:100%;margin:0 auto;padding:28px 36px 48px}

/* Navegação principal: fixa dentro da barra lateral */
.nav-host{position:fixed;left:18px;top:150px;width:calc(var(--lado) - 36px);z-index:40}
.tabs{border:0;margin:0}
.tabs::before{content:"Áreas";display:block;padding:0 12px 8px;font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#5E6B82}
.tabs [role=tablist]{flex-direction:column;gap:4px}
.tabs button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin:0;border:0;border-radius:var(--raio-s);padding:10px 12px;font-size:13.5px;font-weight:500;color:var(--muted);transition:.15s}
.tabs button::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:#2A3650;transition:.15s}
.tabs button:hover{color:var(--ink);background:rgba(255,255,255,.04)}
.tabs button.ativo{color:#fff;font-weight:600;background:linear-gradient(90deg,rgba(212,162,76,.16),rgba(212,162,76,.02));box-shadow:inset 2px 0 0 var(--gold)}
.tabs button.ativo::before{background:var(--gold);box-shadow:0 0 10px var(--gold)}

/* Filtros: faixa compacta */
.filters{background:rgba(17,26,44,.7);backdrop-filter:blur(10px);border:1px solid var(--borda);border-radius:var(--raio);padding:14px 16px;box-shadow:var(--brilho)}
.filters-campos{gap:10px}
.campo{min-width:140px;font-size:10.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6B7890}
.campo select{margin-top:3px;font-size:13px;font-weight:500;letter-spacing:0;text-transform:none;color:var(--ink);background:var(--campo) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238A97AD' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 10px center;
  border:1px solid var(--borda);border-radius:var(--raio-s);padding:7px 28px 7px 10px;-webkit-appearance:none;appearance:none;transition:.15s}
.campo select:hover{border-color:var(--borda-f)}
.campo select option{background:#111A2C;color:var(--ink)}
.campo-na select{color:#55627A;background-color:rgba(12,20,36,.5);border-style:dashed}
.filters-acoes{margin-top:12px;padding-top:10px;border-top:1px solid var(--borda)}
.filters-resumo{font-size:11.5px;color:#6B7890}
.btn{border-radius:var(--raio-s);padding:7px 14px;font-size:12.5px;font-weight:600;color:#1A1205;background:var(--ouro-g);border:0;box-shadow:0 6px 16px -8px rgba(212,162,76,.8)}
.btn:hover{filter:brightness(1.08)}
.btn-ghost{border-radius:8px;color:var(--muted);background:transparent;border:1px solid var(--borda)}
.btn-ghost:hover:not(:disabled){color:var(--ink);border-color:var(--borda-f)}
button:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--gold);outline-offset:2px}

/* Subabas: chips */
.subtabs{border:0;margin:22px 0 4px}
.subtabs [role=tablist]{gap:6px}
.subtabs button{margin:0;border:1px solid var(--borda);border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:500;color:var(--muted);background:rgba(255,255,255,.02);transition:.15s}
.subtabs button:hover{color:var(--ink);border-color:var(--borda-f)}
.subtabs button.ativo{color:#1A1205;font-weight:600;background:var(--gold);border-color:var(--gold)}
.area-desc{margin:18px 0 0;font-size:13.5px;color:var(--muted);max-width:880px}

/* Seções */
.secao{margin:36px 0 0}
.secao-head{flex-direction:row-reverse;justify-content:flex-end;align-items:center;gap:12px}
.secao-head h2{font-size:22px;font-weight:700;letter-spacing:-.02em;color:#fff}
.selo-bloco,.bloco-projecao .selo-bloco{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:3px 9px;border-radius:6px;border:1px solid rgba(212,162,76,.35);color:var(--gold2);background:rgba(212,162,76,.08)}
.bloco-projecao .selo-bloco{border-color:rgba(76,155,232,.4);color:#9CC7F3;background:rgba(76,155,232,.08)}
.secao-nota{margin-top:6px;font-size:13px;color:var(--muted);max-width:960px}
.grade{gap:16px;margin-top:16px}

/* Cards */
.card{background:linear-gradient(180deg,var(--card),var(--card2));border:1px solid var(--borda);border-radius:var(--raio);padding:18px 20px 14px;box-shadow:var(--brilho),var(--sombra);transition:border-color .2s}
.card:hover{border-color:var(--borda-f)}
.card-head{border:0;padding:0;margin-bottom:12px}
.card-head h3{font-size:14.5px;font-weight:600;color:#fff}
.sub{font-size:12px;color:var(--muted)}
.selo{font-size:10.5px;font-weight:500;padding:2px 8px;border-radius:6px;color:#9AA7BD;background:rgba(255,255,255,.04);border:1px solid var(--borda)}
.selo-documental{border-style:dashed;border-color:var(--borda-f)}
.trace summary{border:1px solid var(--borda);border-radius:8px;color:var(--muted);padding:1px 7px}
.trace summary:hover{color:var(--ink);border-color:var(--borda-f)}
.trace-body{background:#162138;border:1px solid var(--borda-f);border-radius:12px;box-shadow:0 20px 50px -10px rgba(0,0,0,.7);color:var(--ink)}
.trace dt{color:var(--muted)}
.card-foot{font-size:11.5px;color:#6B7890}

.notice{border:1px solid;border-left-width:3px;border-radius:var(--raio-s);font-size:12.5px;padding:8px 12px}
.notice-aviso{border-color:rgba(212,162,76,.25);border-left-color:var(--gold)}
.notice-info{border-color:rgba(76,155,232,.25);border-left-color:#4C9BE8}
.notice-bloqueio{border-color:rgba(248,113,113,.25);border-left-color:#F87171}
.empty{background:rgba(255,255,255,.02);border:1px dashed var(--borda-f);border-radius:var(--raio-s);color:var(--muted)}
.empty strong{color:var(--ink)}
.empty.empty-acao{border:2px solid rgba(212,162,76,.7);background:rgba(212,162,76,.08)}
.empty-selecione{color:var(--gold2)}

/* KPIs */
.kpis{gap:12px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.kpi{position:relative;min-width:0;overflow:hidden;gap:6px;padding:16px 16px 14px;border:1px solid var(--borda);border-radius:14px;background:linear-gradient(160deg,rgba(255,255,255,.035),rgba(255,255,255,.01))}
.kpi::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,var(--gold),transparent 70%)}
.kpi::after{content:"";position:absolute;right:-30px;top:-30px;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle,rgba(212,162,76,.12),transparent 70%);pointer-events:none}
.kpi-rotulo{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7D8AA2}
.kpi-valor{font-size:21px;font-weight:700;color:#fff;letter-spacing:-.02em;line-height:1.2;overflow-wrap:anywhere}
.kpi-vazio::before{background:linear-gradient(90deg,#3A465E,transparent 70%)}
.kpi-vazio::after{display:none}
.kpi-vazio .kpi-valor{font-size:15px;font-weight:500;color:#6B7890}
.kpi small{font-size:11.5px;color:var(--muted)}
.kpi .kpi-parcial{color:var(--aviso-ink)}

/* Tabelas (o host é o próprio .tabela.tabulator) */
.tabulator.tabela{background:transparent;border:1px solid var(--borda);border-radius:12px;font-size:12.5px;color:var(--ink)}
.tabulator.tabela .tabulator-header{background:rgba(255,255,255,.03);border-bottom:1px solid var(--borda);color:#7D8AA2;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.tabulator.tabela .tabulator-header .tabulator-col{background:transparent;border-right:0}
.tabulator.tabela .tabulator-header .tabulator-col .tabulator-col-content{padding:8px 8px}
.tabulator.tabela .tabulator-header .tabulator-col .tabulator-col-content .tabulator-col-sorter .tabulator-arrow{border-bottom-color:#3A465E}
@media (hover:hover) and (pointer:fine){.tabulator.tabela .tabulator-header .tabulator-col.tabulator-sortable:hover{background:rgba(255,255,255,.04)}}
.tabulator.tabela .tabulator-tableholder{background:transparent}
.tabulator.tabela .tabulator-tableholder .tabulator-table{background:transparent;color:var(--ink)}
.tabulator.tabela .tabulator-row,.tabulator.tabela .tabulator-row.tabulator-row-even{background:transparent;color:var(--ink);border-bottom:1px solid rgba(148,163,184,.07);min-height:26px}
@media (hover:hover) and (pointer:fine){.tabulator.tabela .tabulator-row.tabulator-selectable:hover,.tabulator.tabela .tabulator-row:hover{background:rgba(76,155,232,.07)}}
.tabulator.tabela .tabulator-row .tabulator-cell{border-right:0;padding:4px 8px}
.tabulator.tabela .tabulator-footer{background:rgba(255,255,255,.02);border-top:1px solid var(--borda);color:var(--muted)}
.tabulator.tabela .tabulator-placeholder span{color:var(--muted)}
.tabulator.tabela .tabulator-calcs-holder,.tabulator.tabela .tabulator-calcs-holder .tabulator-row{background:rgba(212,162,76,.06)!important;border-top:1px solid rgba(212,162,76,.25);color:var(--ink);font-weight:600}
.tabela-busca{background:var(--campo);color:var(--ink);border:1px solid var(--borda);border-radius:var(--raio-s);padding:7px 12px;font-size:12.5px}
.tabela-busca::placeholder{color:#55627A}
.tabela-busca:focus-visible{outline:2px solid var(--gold);outline-offset:1px}

/* Quadros sem número (Aviso) e portão de cenário */
.card-aviso .empty{min-height:92px;background:repeating-linear-gradient(135deg,rgba(255,255,255,.015) 0 10px,transparent 10px 20px)}
.card-aviso-pendente .empty{border-color:rgba(212,162,76,.45)}
.card-aviso-pendente .empty strong{color:var(--gold2)}
.portao{background:linear-gradient(180deg,var(--card),var(--card2));border:1px solid rgba(212,162,76,.35);border-radius:var(--raio);padding:28px 30px;box-shadow:var(--brilho),var(--sombra),0 0 0 6px rgba(212,162,76,.04);max-width:760px}
.portao h2{color:var(--ink);font-size:20px;letter-spacing:-.01em}
.portao p{color:var(--muted)}
.portao-sel{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 18px}
.portao-sel li{background:rgba(255,255,255,.03);border:1px solid var(--borda);border-radius:var(--raio-s);padding:8px 12px}
.portao-rot{display:block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#7D8AA2}
.portao-sel b{color:var(--gold2);font-weight:600}
.portao-ok{padding:10px 18px;font-size:13px}
@media (max-width:700px){.portao-sel{grid-template-columns:1fr}}
.barra-cel i{height:8px;border-radius:4px;background:linear-gradient(90deg,#B8832F,#E9C27A)}
.barra-cel i.neg{background:#F87171;opacity:.8}

/* Rodapé e diálogo */
footer{grid-column:2;grid-row:2;background:transparent;color:#5E6B82;border-top:1px solid var(--borda);padding:16px 36px 24px;font-size:11.5px}
footer .hash{font-family:"Cascadia Mono",Consolas,ui-monospace,monospace;color:#7D8AA2}
dialog{background:#111A2C;color:var(--ink);border:1px solid var(--borda-f);border-radius:var(--raio);box-shadow:0 30px 80px rgba(0,0,0,.6)}
dialog::backdrop{background:rgba(5,8,16,.7);backdrop-filter:blur(4px)}
dialog h2{color:#fff;font-size:18px}
dialog th{background:rgba(255,255,255,.03);color:#7D8AA2;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase}
dialog td,dialog th{border-bottom:1px solid var(--borda)}

/* Telas estreitas: barra lateral vira cabeçalho, áreas viram chips roláveis */
@media (max-width:1000px){
  #app{display:block}
  .topo{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-right:0;border-bottom:1px solid var(--borda)}
  .topo>div:first-child{padding:0;border:0}
  .topo p{display:none}
  .topo-acoes{margin:0;padding:0;border:0;flex-direction:row}
  .btn-claro{width:auto}
  .conteudo{padding:16px 16px 32px}
  .nav-host{position:static;width:auto;margin-top:14px}
  .tabs::before{display:none}
  .tabs [role=tablist]{flex-direction:row;flex-wrap:nowrap;overflow-x:auto}
  .tabs button{width:auto;white-space:nowrap}
  footer{padding:14px 16px}
  .campo{min-width:calc(50% - 5px)}
  .kpis{grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))}
  .card{padding:14px 12px 12px}
  .tabulator.tabela{font-size:11.5px}
  .tabulator.tabela .tabulator-row .tabulator-cell{padding:4px 5px}
  .tabulator.tabela .tabulator-header .tabulator-col .tabulator-col-content{padding:7px 5px}
}
@media print{
  html,body{background:#fff;color:#111}
  #app{display:block}.topo{position:static;height:auto}.nav-host{display:none}
  .card,.kpi,.filters{background:#fff;box-shadow:none;border-color:#ccc}
  .card-head h3,.secao-head h2,.kpi-valor{color:#111}
}
"""

RE_DADOS = re.compile(r'(<script type="application/json" id="dash-data">)(.*?)(</script>)', re.S)


def ler(env):
    if env["enc"] == "json":
        return env["d"]
    return json.loads(gzip.decompress(base64.b64decode(env["d"])).decode("utf-8"))


def gravar(env_original, payload):
    if env_original["enc"] == "json":
        txt = json.dumps({"enc": "json", "d": payload}, ensure_ascii=False, separators=(",", ":"))
    else:
        bruto = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        comp = gzip.compress(bruto, compresslevel=9, mtime=0)
        txt = json.dumps({"enc": "gzip-b64", "d": base64.b64encode(comp).decode("ascii")})
    # Mesmo cuidado do injetar.py: nada que feche a tag <script>.
    return txt.replace("<", "\\u003c")


def sha_dados(payload):
    sem_tema = {k: v for k, v in payload.items() if k != "tema"}
    return hashlib.sha256(json.dumps(sem_tema, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()


def main():
    ap = argparse.ArgumentParser(description="Aplica o tema moderno a um HTML gerado pela engine.")
    ap.add_argument("--origem", default=str(ORIGEM))
    ap.add_argument("--destino", default=str(DESTINO))
    args = ap.parse_args()
    origem, destino = Path(args.origem), Path(args.destino)
    html = origem.read_text(encoding="utf-8")
    m = RE_DADOS.search(html)
    if not m:
        sys.exit("Payload dash-data não encontrado.")
    env = json.loads(m.group(2))
    payload = ler(env)
    antes = sha_dados(payload)
    payload["tema"] = {**(payload.get("tema") or {}), **TEMA}
    if sha_dados(payload) != antes:
        sys.exit("Dados mudaram ao trocar o tema; nada foi gravado.")

    novo = html[: m.start(2)] + gravar(env, payload) + html[m.end(2):]
    if "</head>" not in novo:
        sys.exit("</head> não encontrado.")
    mov_css = (AQUI / "movimento.css").read_text(encoding="utf-8")
    mov_js = (AQUI / "movimento.js").read_text(encoding="utf-8")
    if "</script" in mov_js.lower() or "</body>" not in novo:
        sys.exit("movimento.js inválido ou </body> ausente.")
    claro_css = (AQUI / "claro.css").read_text(encoding="utf-8")
    # Aplica o modo salvo antes da primeira pintura (evita piscar escuro ao abrir no claro).
    boot_tema = "<script>try{if(localStorage.getItem('holambra-tema')==='claro')document.documentElement.dataset.tema='claro'}catch(e){}</script>"
    novo = novo.replace(
        "</head>",
        f'<style id="tema-moderno">{CSS}</style>\n<style id="movimento">{mov_css}</style>\n<style id="tema-claro">{claro_css}</style>\n{boot_tema}\n</head>',
        1,
    )
    # Script clássico no fim do body: roda antes do módulo da engine (adiado) e já encontra o #app.
    novo = novo.replace("</body>", f'<script id="movimento-js">{mov_js}</script>\n</body>', 1)
    novo = re.sub(r"<title>([^<]*)</title>", lambda m: f"<title>{m.group(1)} · moderno</title>", novo, count=1)

    # Confere de novo lendo o arquivo final.
    env2 = json.loads(RE_DADOS.search(novo).group(2))
    if sha_dados(ler(env2)) != antes:
        sys.exit("Conferência final dos dados falhou; nada foi gravado.")
    destino.write_text(novo, encoding="utf-8", newline="\n")
    print(f"OK {destino.name} · {len(novo.encode('utf-8')) / 1e6:.2f} MB · dados sha {antes[:12]} (iguais à original)")


if __name__ == "__main__":
    main()

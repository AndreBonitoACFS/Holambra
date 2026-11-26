// Camada de movimento e navegação da cópia moderna (injetada por tema-moderno.py).
// - Entrada em cascata de cards e KPIs, contagem dos KPIs e marcador lateral deslizante.
// - Transições entre áreas (View Transitions API) e revelação dos cards abaixo da dobra.
// - Índice de seções com scroll-spy, barra de progresso e paleta de comandos (Ctrl+K).
// - Aurora de fundo e holofote que segue o cursor sobre os cards.
// Não altera dados nem o texto dos KPIs: o odômetro é uma sobreposição aria-hidden.
(() => {
  const app = document.getElementById('app');
  if (!app || !window.MutationObserver) return;
  const raiz = document.documentElement;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const estreito = matchMedia('(max-width: 1000px)');
  const TETO = 300;
  const DUR_ODO = 1100; // igual a --dur-odo no movimento.css
  const ODO_PASSO = 45;
  const ODO_TETO = 360;
  const passo = () => (reduz.matches ? 0 : 40);
  const comportamento = () => (reduz.matches ? 'auto' : 'smooth');
  const el = (tag, props = {}, ...filhos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else e.setAttribute(k, v);
    }
    e.append(...filhos);
    return e;
  };

  /* ---------- Marcador lateral ---------- */
  let indicador = null;
  function posicionar(animar) {
    const topo = app.querySelector('.topo');
    const ativo = app.querySelector('.tabs button.ativo');
    if (!topo || !ativo || estreito.matches) {
      raiz.classList.remove('com-indicador');
      if (indicador) indicador.hidden = true;
      return;
    }
    if (!indicador || !topo.contains(indicador)) {
      indicador = el('span', { class: 'nav-indicador', 'aria-hidden': 'true' });
      topo.append(indicador);
      animar = false;
    }
    const a = ativo.getBoundingClientRect();
    const t = topo.getBoundingClientRect();
    indicador.hidden = false;
    indicador.classList.toggle('sem-transicao', !animar);
    indicador.style.width = `${a.width}px`;
    indicador.style.height = `${a.height}px`;
    indicador.style.transform = `translate(${a.left - t.left}px, ${a.top - t.top}px)`;
    raiz.classList.add('com-indicador');
    if (!animar) requestAnimationFrame(() => requestAnimationFrame(() => indicador.classList.remove('sem-transicao')));
  }

  /* ---------- Odômetro dos KPIs ---------- */
  // Cada dígito do texto final vira uma fita 0–9 (duas voltas) que rola até o algarismo certo.
  // Separadores, sinal e unidade ficam parados, então a largura final é a do texto original.
  function rolar(valor, atraso) {
    const txt = valor.textContent;
    if (!/\d/.test(txt)) return;
    const cs = getComputedStyle(valor);
    if (valor.offsetHeight > parseFloat(cs.lineHeight) * 1.5) return; // quebrou linha: mostra direto
    const sombra = el('span', { class: 'kpi-contador', 'aria-hidden': 'true' });
    for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'color', 'fontVariantNumeric']) sombra.style[p] = cs[p];
    let i = 0;
    let ultima = null;
    for (const ch of txt) {
      if (ch < '0' || ch > '9') {
        sombra.append(ch);
        continue;
      }
      const fita = el('span', { class: 'odo-fita' });
      for (let volta = 0; volta < 2; volta++) for (let d = 0; d < 10; d++) fita.append(el('span', { text: String(d) }));
      const cel = el('span', { class: 'odo-digito' }, fita);
      cel.style.setProperty('--d', ch);
      cel.style.setProperty('--i', `${Math.min(i++ * ODO_PASSO, ODO_TETO)}ms`);
      sombra.append(cel);
      ultima = fita;
    }
    sombra.style.left = `${valor.offsetLeft}px`;
    sombra.style.top = `${valor.offsetTop}px`;
    sombra.style.width = `${valor.offsetWidth}px`;
    sombra.style.setProperty('--atraso', `${atraso}ms`);
    valor.parentElement.append(sombra);
    valor.classList.add('contando');
    let feito = false;
    const fim = () => {
      if (feito) return;
      feito = true;
      sombra.remove();
      valor.classList.remove('contando');
    };
    ultima.addEventListener('animationend', fim);
    ultima.addEventListener('animationcancel', fim);
    setTimeout(fim, atraso + ODO_TETO + DUR_ODO + 400); // rede de segurança
  }

  function animarKpi(k, atraso) {
    k.style.setProperty('--atraso', `${atraso}ms`);
    const v = k.querySelector('.kpi-valor');
    if (v && !reduz.matches) rolar(v, atraso);
  }

  function animarCard(card, atraso) {
    card.style.setProperty('--atraso', `${atraso}ms`);
    const base = atraso + (reduz.matches ? 0 : 80);
    card.querySelectorAll('.kpi').forEach((k, j) => animarKpi(k, base + Math.min(j * passo(), TETO)));
  }

  /* ---------- Revelação dos cards abaixo da dobra ---------- */
  const revelar = window.IntersectionObserver
    ? new IntersectionObserver(
        (entradas) => {
          const visiveis = entradas.filter((e) => e.isIntersecting).map((e) => e.target);
          visiveis.forEach((card, i) => {
            revelar.unobserve(card);
            animarCard(card, Math.min(i * passo(), TETO));
            card.classList.remove('aguarda');
          });
        },
        { rootMargin: '0px 0px -8% 0px' },
      )
    : null;

  /* ---------- Transições entre áreas (View Transitions API) ---------- */
  let reenvio = false;
  let vtAtual = null;
  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target.closest && e.target.closest('.tabs button, .subtabs button');
      if (!btn || reenvio || btn.classList.contains('ativo') || !document.startViewTransition || reduz.matches) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const irmaos = [...btn.parentElement.children];
      const atual = irmaos.findIndex((b) => b.classList.contains('ativo'));
      raiz.dataset.vt = irmaos.indexOf(btn) >= atual ? 'avanca' : 'volta';
      raiz.dataset.vtNivel = btn.closest('.tabs') ? 'area' : 'sub';
      const vt = document.startViewTransition(() => {
        reenvio = true;
        try {
          btn.click();
        } finally {
          reenvio = false;
        }
      });
      vtAtual = vt;
      // Uma troca nova interrompe a anterior (ex.: área e depois subaba pela paleta); não é erro.
      vt.ready.catch(() => {});
      vt.finished
        .catch(() => {})
        .finally(() => {
          if (vtAtual === vt) {
            delete raiz.dataset.vt;
            delete raiz.dataset.vtNivel;
            vtAtual = null;
          }
        });
    },
    true,
  );
  const aguardarTroca = () => (vtAtual ? vtAtual.updateCallbackDone.catch(() => {}) : Promise.resolve());

  /* ---------- Índice de seções, scroll-spy e barra de progresso ---------- */
  const barra = el('div', { class: 'progresso', 'aria-hidden': 'true' });
  document.body.append(barra);
  let secoes = [];
  let itensIndice = [];

  function montarIndice() {
    const host = app.querySelector('.nav-host');
    if (!host) return;
    host.querySelector('.indice')?.remove();
    secoes = [...app.querySelectorAll('#area > .secao')];
    itensIndice = [];
    if (secoes.length < 2) return;
    const lista = el('ol');
    secoes.forEach((s) => {
      const h2 = s.querySelector('.secao-head h2');
      const b = el('button', { type: 'button', text: h2 ? h2.textContent : '' });
      b.addEventListener('click', () => irParaSecao(s));
      itensIndice.push(b);
      lista.append(el('li', {}, b));
    });
    host.append(el('nav', { class: 'indice', 'aria-label': 'Seções desta área' }, el('p', { text: 'Nesta área' }), lista));
    espiar();
  }

  function irParaSecao(s) {
    s.scrollIntoView({ behavior: comportamento(), block: 'start' });
    const h2 = s.querySelector('.secao-head h2');
    if (h2) {
      h2.tabIndex = -1;
      h2.focus({ preventScroll: true });
    }
  }

  function espiar() {
    if (!itensIndice.length) return;
    const fimDaPagina = innerHeight + scrollY >= raiz.scrollHeight - 2;
    let ativo = 0;
    secoes.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.35) ativo = i;
    });
    if (fimDaPagina) ativo = secoes.length - 1;
    itensIndice.forEach((b, i) => {
      b.classList.toggle('ativo', i === ativo);
      if (i === ativo) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  }

  let rolando = false;
  function aoRolar() {
    if (rolando) return;
    rolando = true;
    requestAnimationFrame(() => {
      rolando = false;
      const max = raiz.scrollHeight - innerHeight;
      barra.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      espiar();
    });
  }
  addEventListener('scroll', aoRolar, { passive: true });

  /* ---------- Paleta de comandos (Ctrl+K) ---------- */
  let catalogo = null;
  async function carregarCatalogo() {
    if (catalogo) return catalogo;
    const env = JSON.parse(document.getElementById('dash-data').textContent);
    let d = env.d;
    if (env.enc === 'gzip-b64') {
      const bin = atob(env.d);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      d = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    }
    const itens = [];
    for (const a of d.config.areas) {
      itens.push({ tipo: 'Área', titulo: a.titulo, area: a.id });
      for (const s of a.subabas || []) {
        itens.push({ tipo: 'Subaba', titulo: s.titulo, contexto: a.titulo, area: a.id, sub: s.id });
        for (const sec of s.secoes || []) if (sec.titulo && sec.titulo !== s.titulo) itens.push({ tipo: 'Seção', titulo: sec.titulo, contexto: `${a.titulo} › ${s.titulo}`, area: a.id, sub: s.id, secao: sec.id });
      }
      for (const sec of a.secoes || []) if (sec.titulo) itens.push({ tipo: 'Seção', titulo: sec.titulo, contexto: a.titulo, area: a.id, secao: sec.id });
    }
    const clicarTexto = (sel) => () => app.querySelector(sel)?.click();
    itens.push(
      { tipo: 'Ação', titulo: 'Dicionário de métricas', acao: () => document.getElementById('dicionario')?.showModal() },
      { tipo: 'Ação', titulo: 'Restaurar filtros padrão', acao: clicarTexto('.filters-acoes .btn') },
      { tipo: 'Ação', titulo: 'Imprimir', acao: () => print() },
      { tipo: 'Ação', titulo: 'Alternar modo claro/escuro', acao: () => botaoTema.click() },
      { tipo: 'Ação', titulo: 'Voltar ao topo', acao: () => scrollTo({ top: 0, behavior: comportamento() }) },
    );
    catalogo = itens;
    return itens;
  }

  async function clicarAba(id) {
    const b = document.getElementById(`tab-${id}`);
    if (b && !b.classList.contains('ativo')) {
      b.click();
      await aguardarTroca();
    }
  }

  async function navegar(it) {
    if (it.acao) return it.acao();
    await clicarAba(it.area);
    if (it.sub) await clicarAba(it.sub);
    // Rolar só depois da transição: durante ela a página é um instantâneo.
    if (vtAtual) await vtAtual.finished.catch(() => {});
    const s =it.secao && app.querySelector(`#area > .secao[data-secao="${CSS.escape(it.secao)}"]`);
    if (s) irParaSecao(s);
    else scrollTo({ top: 0, behavior: comportamento() });
  }

  const normal = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const busca = el('input', {
    type: 'search',
    placeholder: 'Ir para área, subaba, seção ou ação…',
    role: 'combobox',
    'aria-controls': 'paleta-lista',
    'aria-expanded': 'true',
    'aria-autocomplete': 'list',
    'aria-label': 'Buscar destino',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const lista = el('ul', { id: 'paleta-lista', role: 'listbox', 'aria-label': 'Destinos' });
  const paleta = el(
    'dialog',
    { class: 'paleta', 'aria-label': 'Ir para' },
    el('div', { class: 'paleta-busca' }, busca, el('kbd', { text: 'Esc' })),
    lista,
    el('footer', {}, el('span', { text: '↑ ↓ navegar' }), el('span', { text: 'Enter abrir' }), el('span', { text: 'Esc fechar' })),
  );
  document.body.append(paleta);
  let resultados = [];
  let sel = 0;

  function marcar(i) {
    sel = Math.max(0, Math.min(i, resultados.length - 1));
    [...lista.children].forEach((li, j) => li.setAttribute('aria-selected', j === sel ? 'true' : 'false'));
    const li = lista.children[sel];
    if (li) {
      busca.setAttribute('aria-activedescendant', li.id);
      li.scrollIntoView({ block: 'nearest' });
    } else busca.removeAttribute('aria-activedescendant');
  }

  function filtrar() {
    const termos = normal(busca.value).split(/\s+/).filter(Boolean);
    // Quem tem os termos no próprio título vem primeiro; o contexto só desempata.
    resultados = (catalogo || [])
      .map((it, ordem) => {
        const titulo = normal(it.titulo);
        const alvo = normal(`${it.tipo} ${it.titulo} ${it.contexto || ''}`);
        if (!termos.every((t) => alvo.includes(t))) return null;
        const noTitulo = termos.filter((t) => titulo.includes(t)).length;
        const inicio = termos.length && titulo.startsWith(termos[0]) ? 1 : 0;
        return { it, nota: noTitulo * 2 + inicio, ordem };
      })
      .filter(Boolean)
      .sort((a, b) => b.nota - a.nota || a.ordem - b.ordem)
      .slice(0, 40)
      .map((x) => x.it);
    lista.replaceChildren(
      ...resultados.map((it, i) => {
        const li = el(
          'li',
          { id: `paleta-op-${i}`, role: 'option', 'aria-selected': 'false', 'data-tipo': it.tipo },
          el('span', { class: 'paleta-tipo', text: it.tipo }),
          el('span', { class: 'paleta-titulo', text: it.titulo }),
          el('span', { class: 'paleta-contexto', text: it.contexto || '' }),
        );
        li.addEventListener('mousemove', () => sel !== i && marcar(i));
        li.addEventListener('click', () => executar(i));
        return li;
      }),
    );
    if (!resultados.length) lista.append(el('li', { class: 'paleta-vazio', text: 'Nada encontrado.' }));
    marcar(0);
  }

  function executar(i) {
    const it = resultados[i];
    if (!it) return;
    paleta.close();
    navegar(it);
  }

  async function abrirPaleta() {
    if (paleta.open) return;
    busca.value = '';
    paleta.showModal();
    busca.focus();
    try {
      await carregarCatalogo();
    } catch {
      catalogo = [];
    }
    filtrar();
  }

  busca.addEventListener('input', filtrar);
  busca.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); marcar(sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(sel - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); executar(sel); }
  });
  paleta.addEventListener('click', (e) => {
    if (e.target === paleta) paleta.close();
  });
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (paleta.open) paleta.close();
      else abrirPaleta();
    }
  });

  function botaoPaleta() {
    const acoes = app.querySelector('.topo-acoes');
    if (!acoes || acoes.querySelector('.btn-paleta')) return;
    const b = el('button', { type: 'button', class: 'btn-claro btn-paleta', 'aria-keyshortcuts': 'Control+K' }, el('span', { text: 'Ir para…' }), el('kbd', { text: 'Ctrl K' }));
    b.addEventListener('click', abrirPaleta);
    acoes.prepend(b);
    acoes.append(botaoTema);
  }

  /* ---------- Modo claro ---------- */
  // O <head> já aplica a preferência salva antes da primeira pintura (script de tema-moderno.py).
  const CHAVE_TEMA = 'holambra-tema';
  const botaoTema = el('button', { type: 'button', class: 'btn-claro btn-tema' });
  const ehClaro = () => raiz.dataset.tema === 'claro';
  function rotularTema() {
    botaoTema.textContent = ehClaro() ? 'Modo escuro' : 'Modo claro';
    botaoTema.title = ehClaro() ? 'Voltar ao tema escuro' : 'Mudar para o tema claro';
  }
  function aplicarTema(claro) {
    if (claro) raiz.dataset.tema = 'claro';
    else delete raiz.dataset.tema;
    try {
      localStorage.setItem(CHAVE_TEMA, claro ? 'claro' : 'escuro');
    } catch {}
    rotularTema();
  }
  botaoTema.addEventListener('click', () => {
    const claro = !ehClaro();
    if (!document.startViewTransition || reduz.matches || vtAtual) return aplicarTema(claro);
    // O tema novo se abre num círculo a partir do botão.
    const r = botaoTema.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    raiz.dataset.vt = 'tema';
    const vt = document.startViewTransition(() => aplicarTema(claro));
    vt.ready
      .then(() =>
        raiz.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
          { duration: 560, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
        ),
      )
      .catch(() => {});
    vt.finished
      .catch(() => {})
      .finally(() => {
        if (raiz.dataset.vt === 'tema') delete raiz.dataset.vt;
      });
  });
  rotularTema();

  /* ---------- Luz e profundidade ---------- */
  document.body.prepend(el('div', { class: 'aurora', 'aria-hidden': 'true' }));

  // Holofote: o card sob o cursor recebe --mx/--my (px) e a classe .luz; um quadro por vez.
  const ponteiroFino = matchMedia('(hover: hover) and (pointer: fine)');
  let cardLuz = null;
  let ultimoPonto = null;
  let pintando = false;
  function apagar() {
    cardLuz?.classList.remove('luz');
    cardLuz = null;
  }
  function iluminar() {
    pintando = false;
    const e = ultimoPonto;
    const card = e.target.closest?.('.card');
    if (card !== cardLuz) {
      apagar();
      if (card) (cardLuz = card).classList.add('luz');
    }
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || !ponteiroFino.matches) return;
      ultimoPonto = e;
      if (!pintando) {
        pintando = true;
        requestAnimationFrame(iluminar);
      }
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', apagar);

  /* ---------- Guia de filtro ("Selecione no filtro …") ---------- */
  // Quadro vazio que pede uma seleção ganha um botão por filtro citado: sobe até a barra de filtros
  // e destaca o campo. Ao mudar esse campo, aparece "Ver quadro ↓", que volta ao quadro já atualizado.
  // O texto do aviso (.empty-selecione) não muda: os botões ficam numa linha à parte.
  const normalUp = (t) => t.trim().toLocaleUpperCase('pt-BR');
  let guia = null; // { filtro, comp, titulo }
  let alvoTimer = 0;

  function campoPorRotulo(rotulo) {
    for (const c of app.querySelectorAll('.filters .campo')) {
      if (c.hidden) continue;
      const s = c.querySelector(':scope > span');
      if (s && normalUp(s.textContent) === rotulo) return c;
    }
    return null;
  }

  function pedidosDoAviso(aviso) {
    // "SELECIONE NO FILTRO «EMPRESA»: UMA UNIDADE …" → { rotulo: 'EMPRESA', pedido: 'UMA UNIDADE …' }
    return [...aviso.querySelectorAll('b')]
      .map((b) => b.textContent.match(/«([^»]+)»\s*:\s*(.*)$/))
      .filter(Boolean)
      .map(([, rotulo, pedido]) => ({ rotulo: normalUp(rotulo), pedido }));
  }

  function decorarAvisos(raizBusca) {
    for (const aviso of achar(raizBusca, '.empty-selecione')) {
      const vazio = aviso.parentElement;
      if (!vazio || vazio.querySelector('.selecione-ir')) continue;
      const card = aviso.closest('.card');
      const botoes = pedidosDoAviso(aviso)
        .map(({ rotulo, pedido }) => {
          const campo = campoPorRotulo(rotulo);
          const sel = campo?.querySelector('select[data-filtro]');
          if (!sel || sel.disabled) return null;
          const nome = campo.querySelector(':scope > span').textContent.trim();
          const b = el('button', { type: 'button', class: 'btn-selecione-ir' }, el('span', { 'aria-hidden': 'true', text: '↑' }), el('span', { text: `Ir ao filtro «${nome}»` }));
          b.addEventListener('click', () => irAoFiltro(sel.dataset.filtro, pedido, card));
          return b;
        })
        .filter(Boolean);
      if (botoes.length) aviso.after(el('div', { class: 'selecione-ir' }, ...botoes));
    }
  }

  function aposRolar(alvo, fn) {
    // Executa quando a rolagem suave termina (scrollend) ou, no máximo, em 900 ms.
    let feito = false;
    const ok = () => {
      if (feito) return;
      feito = true;
      removeEventListener('scrollend', ok);
      fn();
    };
    addEventListener('scrollend', ok, { once: true });
    setTimeout(ok, reduz.matches ? 0 : 900);
    const topo = alvo.getBoundingClientRect().top + scrollY - 16;
    if (Math.abs(topo - scrollY) < 2) ok();
    else scrollTo({ top: Math.max(0, topo), behavior: comportamento() });
  }

  function limparAlvo() {
    clearTimeout(alvoTimer);
    app.querySelectorAll('.campo-alvo').forEach((c) => {
      c.classList.remove('campo-alvo');
      c.querySelector('.campo-dica')?.remove();
    });
    app.querySelector('.filters.guiando')?.classList.remove('guiando');
  }

  function irAoFiltro(filtro, pedido, card) {
    const sel = app.querySelector(`select[data-filtro="${CSS.escape(filtro)}"]`);
    const barraFiltros = sel?.closest('.filters');
    if (!sel || !barraFiltros) return;
    fecharVolta();
    limparAlvo();
    guia = { filtro, comp: card?.dataset.comp, titulo: card?.querySelector('.card-head h3')?.textContent.trim() || 'quadro' };
    aposRolar(barraFiltros, () => {
      const campo = sel.closest('.campo');
      campo.append(el('span', { class: 'campo-dica', 'aria-hidden': 'true', text: pedido.toLocaleLowerCase('pt-BR') }));
      void campo.offsetWidth; // reinicia a animação se o mesmo campo for destacado de novo
      campo.classList.add('campo-alvo');
      barraFiltros.classList.add('guiando');
      sel.focus({ preventScroll: true });
      alvoTimer = setTimeout(() => barraFiltros.classList.remove('guiando'), 2400);
    });
  }

  const volta = el('div', { class: 'guia-volta', role: 'status', hidden: '' });
  const voltaIr = el('button', { type: 'button', class: 'guia-volta-ir' });
  const voltaFechar = el('button', { type: 'button', class: 'guia-volta-fechar', 'aria-label': 'Fechar', text: '✕' });
  volta.append(voltaIr, voltaFechar);
  document.body.append(volta);

  function fecharVolta() {
    volta.hidden = true;
    volta.classList.remove('visivel');
  }

  function mostrarVolta() {
    const card = guia.comp && app.querySelector(`.card[data-comp="${CSS.escape(guia.comp)}"]`);
    if (!card) return fecharVolta();
    const falta = card.querySelectorAll('.empty-selecione b').length;
    voltaIr.replaceChildren(
      el('span', { class: 'guia-volta-seta', 'aria-hidden': 'true', text: '↓' }),
      el('span', { class: 'guia-volta-txt' }, el('strong', { text: `Ver «${guia.titulo}»` }), el('small', { text: falta ? `ainda falta ${falta === 1 ? '1 filtro' : `${falta} filtros`}` : 'já com os dados novos' })),
    );
    volta.classList.toggle('pendente', falta > 0);
    volta.hidden = false;
    requestAnimationFrame(() => volta.classList.add('visivel'));
  }

  voltaIr.addEventListener('click', () => {
    const card = guia && app.querySelector(`.card[data-comp="${CSS.escape(guia.comp)}"]`);
    fecharVolta();
    limparAlvo();
    if (!card) return;
    card.classList.remove('aguarda');
    card.scrollIntoView({ behavior: comportamento(), block: 'center' });
    card.classList.remove('card-destaque');
    void card.offsetWidth;
    card.classList.add('card-destaque');
    setTimeout(() => card.classList.remove('card-destaque'), 2600);
    // Se ainda falta filtro, o próprio aviso do quadro guia o próximo passo.
  });
  voltaFechar.addEventListener('click', () => {
    fecharVolta();
    limparAlvo();
    guia = null;
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !volta.hidden && !paleta.open) voltaFechar.click();
  });

  document.addEventListener('change', (e) => {
    const s = e.target;
    if (!guia || !s.matches?.('select[data-filtro]') || s.dataset.filtro !== guia.filtro) return;
    limparAlvo();
    // A engine redesenha o quadro na mesma tarefa ou logo depois: confere no quadro seguinte.
    requestAnimationFrame(() => requestAnimationFrame(mostrarVolta));
  });
  // Trocar de área ou subaba encerra o guia.
  document.addEventListener('click', (e) => {
    if (guia && e.target.closest?.('.tabs button, .subtabs button')) {
      fecharVolta();
      limparAlvo();
      guia = null;
    }
  });

  /* ---------- Observador do #app ---------- */
  const achar = (n, s) => (n.matches(s) ? [n] : [...n.querySelectorAll(s)]);

  new MutationObserver((muts) => {
    const cards = new Set();
    const kpis = new Set();
    let nav = false;
    let area = false;
    for (const m of muts) {
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1 || n.classList.contains('indice') || n.classList.contains('kpi-contador') || n.classList.contains('odo-digito')) continue;
        if (n.matches('.secao') || n.querySelector('.secao')) area = true;
        achar(n, '.card').forEach((c) => cards.add(c));
        achar(n, '.kpi').forEach((k) => kpis.add(k));
        decorarAvisos(n);
        if (n.matches('.tabs') || n.querySelector('.tabs')) nav = true;
        if (n.matches('.topo') || n.querySelector('.topo')) botaoPaleta();
        if (raiz.dataset.vtNivel === 'sub') achar(n, '.subtabs').forEach((s) => s.classList.add('sem-entrada'));
      }
    }

    // Cards visíveis entram em cascata; os de baixo esperam a rolagem.
    let i = 0;
    for (const c of cards) {
      const abaixo = revelar && !reduz.matches && c.getBoundingClientRect().top > innerHeight;
      if (abaixo) {
        c.classList.add('aguarda');
        revelar.observe(c);
      } else animarCard(c, Math.min(i++ * passo(), TETO));
    }
    // KPIs recriados em cards que já estavam na tela (troca de filtro).
    const porGrade = new Map();
    for (const k of kpis) {
      const card = k.closest('.card');
      if (cards.has(card) || card?.classList.contains('aguarda')) continue;
      const j = porGrade.get(k.parentElement) || 0;
      porGrade.set(k.parentElement, j + 1);
      animarKpi(k, Math.min(j * passo(), TETO));
    }
    if (nav) {
      posicionar(true);
      montarIndice();
    } else if (area) montarIndice();
  }).observe(app, { childList: true, subtree: true });

  decorarAvisos(app);

  addEventListener('resize', () => {
    posicionar(false);
    aoRolar();
  });
  estreito.addEventListener('change', () => posicionar(false));
  addEventListener('beforeprint', () => app.querySelectorAll('.card.aguarda').forEach((c) => c.classList.remove('aguarda')));
})();

// PLAYER · mesas que juntam o melhor dos outros criadores de jogos: Quando e faça, Mapa do jogo, Animação, Partículas, Sons e Controles.
// As ideias de tela vieram de outros programas (ver origens.js); o código daqui é próprio.
'use strict';
(function () {
  const { h, $, $$, toast } = App;
  const cab = (t, p) => h('div', { class: 'cab' }, h('h2', {}, t), h('p', { class: 'fraco' }, p));
  const campo = (rot, el) => h('label', { class: 'campo' }, h('span', {}, rot), el);
  const num = (v, min, max, passo, muda, id) => h('input', { type: 'number', value: v, min, max, step: passo, id: id || null, onchange: e => { const n = Math.max(min, Math.min(max, +e.target.value || 0)); e.target.value = n; muda(n); App.mudou(); } });
  const regua = (v, min, max, passo, muda) => { const o = h('output', {}, v); return h('span', { class: 'regua' }, h('input', { type: 'range', min, max, step: passo, value: v, oninput: e => { o.textContent = e.target.value; muda(+e.target.value); App.mudou(); } }), o); };
  const lista = (ops, v, muda, id) => h('select', { id: id || null, onchange: e => { muda(e.target.value); App.mudou(); } }, ...ops.map(([k, n]) => h('option', { value: k, selected: k === v ? true : null }, n)));
  const cor = (v, muda) => h('input', { type: 'color', value: v, oninput: e => { muda(e.target.value); App.mudou(); } });

  // ================================================================== QUANDO E FAÇA (folha de eventos)
  let evEscolha = null;
  const R = () => BlocosRun;
  App.mesa('eventos', {
    nome: 'Quando e faça', icone: '⚡', precisaProjeto: true, dica: 'Regras em frases prontas: quando acontecer isto, faça aquilo.',
    montar(box) {
      box.append(cab('Quando e faça', 'Cada linha é uma regra do jogo. À esquerda fica o que acontece, à direita o que o jogo faz. Clique em um valor para trocar.'),
        h('div', { class: 'linha' }, h('button', { class: 'bt forte', id: 'ev-nova', onclick: () => abrirEscolha({ evento: true }) }, '＋ Nova regra'),
          h('button', { class: 'bt', id: 'ev-exemplo', onclick: exemploEv }, 'Colocar um exemplo'), h('button', { class: 'bt', id: 'ev-texto', onclick: () => { const t = $('#ev-leitura'); t.hidden = !t.hidden; } }, 'Ler como texto')),
        h('div', { class: 'ev-corpo' }, h('div', { id: 'ev-folha', class: 'ev-folha' }), h('div', { class: 'cartao', id: 'ev-escolha' })), h('pre', { id: 'ev-leitura', hidden: true }));
    },
    abrir() { evEscolha = null; desenharEv(); },
  });
  const pilhas = () => (App.p.blocos = App.p.blocos || []);
  function argumentos(b) {
    const d = R().DEF[b.tipo];
    return d.texto.split(/(\{\w+\})/).map(t => {
      const m = t.match(/^\{(\w+)\}$/); if (!m) return t; const k = m[1], op = d.opcoes && d.opcoes[k], grava = v => { b.args[k] = v; lerEv(); };
      if (op) return lista(Object.entries(op), b.args[k], grava);
      if (d.cor) return cor(b.args[k], grava);
      return h('input', { value: b.args[k], class: 'ev-valor', style: { width: Math.max(4, String(b.args[k]).length + 2) + 'ch' }, onchange: e => { grava(e.target.value); App.mudou(); } });
    });
  }
  function frase(b, dono, i) {
    const d = R().DEF[b.tipo], el = h('div', { class: 'ev-frase', style: { borderLeftColor: R().CATS[d.cat].cor } }, h('div', { class: 'ev-txt' }, ...argumentos(b),
      h('button', { class: 'ev-x', 'aria-label': 'Tirar', onclick: () => { dono.splice(i, 1); muda(); } }, '×')));
    if (b.filhos) el.append(h('div', { class: 'ev-filhos' }, ...b.filhos.map((f, k) => frase(f, b.filhos, k)), h('button', { class: 'ev-mais', onclick: () => abrirEscolha({ alvo: b.filhos }) }, '＋ ação aqui dentro')));
    return el;
  }
  const muda = () => { App.mudou(); desenharEv(); };
  function desenharEv() {
    const f = $('#ev-folha'); f.replaceChildren(h('div', { class: 'ev-linha ev-topo' }, h('div', {}, 'Quando'), h('div', {}, 'Faça')));
    pilhas().forEach((p, i) => {
      const [topo] = p.blocos; if (!topo) return;
      f.append(h('div', { class: 'ev-linha' }, h('div', {}, h('div', { class: 'ev-frase', style: { borderLeftColor: R().CATS.eventos.cor } }, h('div', { class: 'ev-txt' }, ...argumentos(topo))),
        h('div', { class: 'linha' }, h('button', { class: 'ev-mais', onclick: () => { pilhas().splice(i + 1, 0, App.clonar(p)); muda(); } }, 'Duplicar'), h('button', { class: 'ev-mais', onclick: () => { pilhas().splice(i, 1); muda(); } }, 'Apagar regra'))),
      h('div', {}, ...p.blocos.slice(1).map((b, k) => frase(b, p.blocos, k + 1)), h('button', { class: 'ev-mais', onclick: () => abrirEscolha({ alvo: p.blocos }) }, '＋ ação'))));
    });
    if (!pilhas().length) f.append(h('p', { class: 'fraco vazio' }, 'Nenhuma regra ainda. Clique em “Nova regra” para começar.'));
    desenharEscolha(); lerEv();
  }
  function lerEv() { $('#ev-leitura').textContent = R().comoTexto(pilhas()) || 'Nenhuma regra ainda.'; }
  function abrirEscolha(o) { evEscolha = o; desenharEscolha(); const b = $('#ev-busca'); if (b) b.focus(); }
  function desenharEscolha() {
    const c = $('#ev-escolha'); c.replaceChildren();
    const evento = !evEscolha || !evEscolha.alvo; c.append(h('h4', {}, evento ? 'Quando acontecer…' : 'O jogo faz…'));
    c.append(h('input', { id: 'ev-busca', placeholder: 'Procurar…', oninput: e => { const q = e.target.value.toLowerCase(); $$('.ev-op', c).forEach(b => b.hidden = !b.textContent.toLowerCase().includes(q)); } }));
    for (const [id, cat] of Object.entries(R().CATS)) {
      const ds = Object.entries(R().DEF).filter(([, d]) => d.cat === id && (d.tipo === 'evento') === evento); if (!ds.length) continue;
      c.append(h('h5', { style: { color: cat.cor } }, cat.nome), ...ds.map(([t, d]) => h('button', { class: 'ev-op', 'data-tipo': t, onclick: () => {
        const b = R().bloco(t); if (evento) { const p = { blocos: [b] }; pilhas().push(p); evEscolha = { alvo: p.blocos }; } else evEscolha.alvo.push(b); muda();
      } }, d.texto.replace(/\{(\w+)\}/g, (_, k) => d.opcoes && d.opcoes[k] ? '▾' : d.args[k]))));
    }
  }
  function exemploEv() {
    const b = (t, a, f) => { const x = R().bloco(t); Object.assign(x.args, a); if (f) x.filhos = f; return x; };
    pilhas().push({ blocos: [b('ao_comecar'), b('dizer', { t: 'Vamos lá!', s: 2 })] }, { blocos: [b('ao_moeda'), b('pontos', { n: 5 }), b('se', { q: 'moedas', op: '=', v: 5 }, [b('vida', { n: 1 }), b('dizer', { t: 'Vida extra!', s: 2 })])] }, { blocos: [b('ao_dano'), b('tremer')] }); muda();
  }

  // ================================================================== MAPA DO JOGO (telas e fases ligadas por setas)
  let mapa = { sel: null, liga: null };
  const M = () => App.p.mapaJogo;
  const SETAS = { seguir: ['ao continuar', '#8fb8e8'], vencer: ['ao vencer', '#7bd3a0'], perder: ['ao perder', '#f09a9a'] };
  App.mesa('mapa_jogo', {
    nome: 'Mapa do jogo', icone: '🗺️', precisaProjeto: true, dica: 'Ligue a tela inicial, as fases, a história e o fim com setas.',
    montar(box) {
      box.append(cab('Mapa do jogo', 'Cada quadro é uma tela ou fase. Arraste para arrumar. Com o mapa ligado, Testar e Exportar levam o jogo inteiro.'),
        h('div', { class: 'linha', id: 'mj-barra' }), h('div', { class: 'mj-corpo' }, h('div', { class: 'mj-quadro', id: 'mj-quadro' }), h('div', { class: 'cartao', id: 'mj-painel' })), h('p', { id: 'mj-aviso', role: 'status' }));
    },
    abrir() { mapa = { sel: null, liga: null }; desenharMapa(); },
  });
  function novaTela(tipo) { const m = M(), n = m.telas.length, id = 't' + Date.now().toString(36); m.telas.push({ id, tipo, titulo: tipo === 'fase' ? App.p.fases[0].nome : PlayerFluxo.TIPOS[tipo], texto: '', fase: tipo === 'fase' ? 0 : undefined, x: 40 + n % 4 * 200, y: 330 }); mapa.sel = id; App.mudou(); desenharMapa(); }
  function desenharMapa() {
    const m = M(), barra = $('#mj-barra'), q = $('#mj-quadro'), pn = $('#mj-painel'), av = $('#mj-aviso'); barra.replaceChildren(); q.replaceChildren(); pn.replaceChildren(); av.textContent = '';
    if (!m) {
      barra.append(h('button', { class: 'bt forte', id: 'mj-criar', onclick: () => { App.p.mapaJogo = PlayerFluxo.mapaPadrao(App.p); App.mudou(); desenharMapa(); } }, 'Criar o mapa com as minhas fases'));
      q.append(h('p', { class: 'fraco vazio' }, 'Hoje o jogo toca só a fase aberta. Crie o mapa para ligar tudo: começo, fases e fim.')); pn.append(h('p', { class: 'fraco' }, 'As ligações aparecem aqui.')); return;
    }
    barra.append(...[['historia', '＋ Tela de história'], ['fase', '＋ Fase'], ['fim', '＋ Tela final'], ['derrota', '＋ Tela de derrota']].map(([t, r]) => h('button', { class: 'bt', onclick: () => novaTela(t) }, r)),
      h('button', { class: 'bt', onclick: () => { if (confirm('Refazer o mapa do zero com as fases atuais?')) { App.p.mapaJogo = PlayerFluxo.mapaPadrao(App.p); App.mudou(); desenharMapa(); } } }, 'Refazer'),
      h('button', { class: 'bt forte', id: 'mj-testar', onclick: () => App.testar() }, '▶ Jogar do começo ao fim'));
    const W = Math.max(...m.telas.map(t => t.x)) + 220, H = Math.max(...m.telas.map(t => t.y)) + 150, NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', W); svg.setAttribute('height', H); q.append(svg);
    const setas = () => {
      svg.replaceChildren();
      for (const l of m.ligacoes) {
        const a = m.telas.find(t => t.id === l.de), b = m.telas.find(t => t.id === l.para); if (!a || !b) continue; const c = SETAS[l.quando][1];
        const volta = b.x < a.x, baixo = b.y > a.y + 100, sobe = b.y < a.y - 100 && Math.abs(b.x - a.x) < 170, x1 = baixo || sobe ? a.x + 80 : volta ? a.x : a.x + 160, y1 = baixo ? a.y + 92 : sobe ? a.y : a.y + 46, x2 = baixo || sobe ? b.x + 80 : volta ? b.x + 80 : b.x, y2 = baixo ? b.y : sobe || volta ? b.y + 92 : b.y + 46;
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', baixo ? `M${x1} ${y1} C${x1} ${y1 + 50} ${x2} ${y2 - 50} ${x2} ${y2}` : sobe ? `M${x1} ${y1} C${x1} ${y1 - 30} ${x2} ${y2 + 30} ${x2} ${y2}` : volta ? `M${x1} ${y1} C${x2} ${y1} ${x2} ${y1} ${x2} ${y2}` : `M${x1} ${y1} C${x1 + 40} ${y1} ${x2 - 40} ${y2} ${x2} ${y2}`);
        p.setAttribute('fill', 'none'); p.setAttribute('stroke', c); p.setAttribute('stroke-width', 3); const k = document.createElementNS(NS, 'circle'); k.setAttribute('cx', x2); k.setAttribute('cy', y2); k.setAttribute('r', 6); k.setAttribute('fill', c); svg.append(p, k);
      }
    };
    setas();
    for (const t of m.telas) {
      const mini = h('canvas', { width: 160, height: 58 }), el = h('div', { class: 'mj-no tipo-' + t.tipo + (mapa.sel === t.id ? ' on' : ''), tabindex: 0, style: { left: t.x + 'px', top: t.y + 'px' } }, mini, h('b', {}, t.titulo || PlayerFluxo.TIPOS[t.tipo]));
      const f = App.p.fases[t.fase || 0] || App.p.fases[0], cx = mini.getContext('2d');
      if (t.tipo === 'fase' && f) miniFase(cx, f, 160, 58); else { cx.scale(1 / 6, 1 / 6); PlayerFluxo.pintarTela(cx, 960, 348, { ...t, texto: '' }, f, 0); }
      let ini = null;
      el.addEventListener('pointerdown', e => { ini = [e.clientX - t.x, e.clientY - t.y, false]; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', e => { if (!ini) return; const x = e.clientX - ini[0], y = e.clientY - ini[1]; if (Math.abs(x - t.x) + Math.abs(y - t.y) < 3 && !ini[2]) return; ini[2] = true; t.x = Math.max(0, x); t.y = Math.max(0, y); el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; setas(); });
      el.addEventListener('pointerup', () => { const moveu = ini && ini[2]; ini = null; mapa.sel = t.id; if (moveu) App.mudou(); desenharMapa(); });
      el.addEventListener('keydown', e => { if (e.key === 'Enter') { mapa.sel = t.id; desenharMapa(); } });
      q.append(el);
    }
    const t = m.telas.find(x => x.id === mapa.sel);
    if (!t) pn.append(h('h4', {}, 'Cores das setas'), ...Object.values(SETAS).map(([n, c]) => h('p', { class: 'mj-leg' }, h('i', { style: { background: c } }), n)), h('p', { class: 'fraco' }, 'Clique em um quadro para mudar o texto e as ligações.'));
    else {
      pn.append(h('h4', {}, PlayerFluxo.TIPOS[t.tipo]), campo('Título', h('input', { value: t.titulo, onchange: e => { t.titulo = e.target.value.slice(0, 80); App.mudou(); desenharMapa(); } })));
      if (t.tipo === 'fase') pn.append(campo('Fase', lista(App.p.fases.map((f, i) => [String(i), f.nome]), String(t.fase), v => { t.fase = +v; t.titulo = App.p.fases[+v].nome; desenharMapa(); })), h('button', { class: 'bt', onclick: () => { App.p.faseAtual = t.fase; App.ir('m2d'); } }, 'Editar esta fase'));
      else pn.append(campo('Texto', h('textarea', { rows: 5, onchange: e => { t.texto = e.target.value.slice(0, 600); App.mudou(); } }, t.texto || '')));
      for (const s of t.tipo === 'fase' ? ['vencer', 'perder'] : t.tipo === 'fim' ? [] : ['seguir']) {
        const l = m.ligacoes.find(x => x.de === t.id && x.quando === s);
        pn.append(campo(SETAS[s][0][0].toUpperCase() + SETAS[s][0].slice(1) + ', vai para', lista([['', 'lugar nenhum'], ...m.telas.filter(x => x !== t).map(x => [x.id, x.titulo])], l ? l.para : '', v => { m.ligacoes = m.ligacoes.filter(x => x !== l); if (v) m.ligacoes.push({ de: t.id, quando: s, para: v }); desenharMapa(); })));
      }
      if (t.tipo !== 'inicio') pn.append(h('button', { class: 'bt', onclick: () => { m.telas = m.telas.filter(x => x !== t); m.ligacoes = m.ligacoes.filter(x => x.de !== t.id && x.para !== t.id); mapa.sel = null; App.mudou(); desenharMapa(); } }, 'Tirar do mapa'));
    }
    const er = PlayerFluxo.conferir(App.p); av.textContent = er.length ? '⚠ ' + er.join(' ') : '✓ O mapa está completo: dá para sair do começo e chegar ao fim.'; av.className = er.length ? 'aviso' : 'bom';
  }
  function miniFase(cx, f, W, H, coresDoJogo) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, f.fundo || '#26283b'); g.addColorStop(1, f.fundo2 || '#3b3550'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    const e = Math.max(W / f.mapa[0].length, H / f.mapa.length), cores = Object.assign({}, Motor.CORES_PADRAO, coresDoJogo || App.p && App.p.cores);
    f.mapa.forEach((l, y) => { for (let x = 0; x * e < W && x < l.length; x++) if (l[x] !== '.') { cx.fillStyle = cores[l[x]] || '#fff'; cx.fillRect(x * e, H - (f.mapa.length - y) * e, e + 0.3, e + 0.3); } });
  }
  App.miniFase = miniFase;

  // ================================================================== ANIMAÇÃO DO HERÓI (linha do tempo com quadros-chave)
  const POSES = [['parado', 'Parado'], ['andar', 'Andando'], ['pulo', 'Pulando'], ['agachar', 'Agachado'], ['dano', 'Levando dano']];
  const TRILHAS = [['larg', 'Largura', 0.3, 2, 0.05], ['altura', 'Altura', 0.3, 2, 0.05], ['giro', 'Giro', -180, 180, 1], ['alt', 'Subir', -1, 2, 0.05]];
  const PRONTAS = { respirar: ['Respirar', 1.6, [[0, 1, 1, 0, 0], [0.8, 1.05, 0.94, 0, 0]]], quicar: ['Quicar', 0.6, [[0, 1.1, 0.88, 0, 0], [0.3, 0.94, 1.1, 0, 0.25]]], balancar: ['Balançar', 0.8, [[0, 1, 1, -8, 0], [0.4, 1, 1, 8, 0]]], cambalhota: ['Cambalhota', 0.6, [[0, 1, 1, 0, 0.2], [0.59, 1, 1, 360, 0.2]]] };
  let an = { pose: 'andar', t: 0, sel: 0, toca: true, ult: 0 };
  const animacao = () => App.p.animacoes && App.p.animacoes[an.pose];
  function garantirAn() { const p = App.p; p.animacoes = p.animacoes || {}; return p.animacoes[an.pose] || (p.animacoes[an.pose] = { dur: 0.8, chaves: [{ t: 0, larg: 1, altura: 1, giro: 0, alt: 0 }] }); }
  App.mesa('animacao', {
    nome: 'Animação', icone: '🎞️', precisaProjeto: true, dica: 'Anime o herói com quadros-chave numa linha do tempo.',
    montar(box) {
      box.append(cab('Animação do herói', 'Marque pontos na linha do tempo e diga como o herói fica em cada um. O PLAYER completa o caminho entre eles.'),
        h('div', { class: 'linha' }, h('div', { id: 'an-poses', class: 'opcoes' }), h('span', { class: 'fraco' }, 'Prontas:'), ...Object.entries(PRONTAS).map(([k, [n, dur, ch]]) => h('button', { class: 'bt', 'data-pronta': k, onclick: () => { App.p.animacoes = App.p.animacoes || {}; App.p.animacoes[an.pose] = { dur, chaves: ch.map(([t, larg, altura, giro, alt]) => ({ t, larg, altura, giro, alt })) }; an.sel = 0; App.mudou(); desenharAn(); } }, n))),
        h('div', { class: 'duas larga' }, h('canvas', { id: 'an-previa', width: 760, height: 260, class: 'quadro' }), h('div', { class: 'cartao', id: 'an-painel' })),
        h('div', { class: 'linha', id: 'an-barra' }), h('div', { class: 'an-linha', id: 'an-linha' }));
      const laco = agora => { requestAnimationFrame(laco); if (box.hidden || !App.p) return; const d = Math.min(0.1, (agora - an.ult) / 1000); an.ult = agora; if (an.toca) an.t += d; previaAn(); }; requestAnimationFrame(laco);
    },
    abrir() { an.sel = 0; desenharAn(); },
  });
  function desenharAn() {
    const a = animacao(); $('#an-poses').replaceChildren(...POSES.map(([k, n]) => h('button', { class: 'bt' + (k === an.pose ? ' on' : ''), onclick: () => { an.pose = k; an.sel = 0; an.t = 0; desenharAn(); } }, n + (App.p.animacoes && App.p.animacoes[k] ? ' •' : ''))));
    const lin = $('#an-linha'), pn = $('#an-painel'), dur = a ? a.dur : 0.8; lin.replaceChildren(); pn.replaceChildren();
    $('#an-barra').replaceChildren(h('button', { class: 'bt', id: 'an-toca', onclick: () => { an.toca = !an.toca; desenharAn(); } }, an.toca ? '⏸ Parar' : '▶ Tocar'), h('button', { class: 'bt forte', id: 'an-chave', onclick: () => { const x = garantirAn(), t = +(an.t % x.dur).toFixed(2), v = PlayerAnimacao.valor(x, t); x.chaves = x.chaves.filter(c => Math.abs(c.t - t) > 0.02); x.chaves.push({ t, ...v }); x.chaves.sort((p, q) => p.t - q.t); an.sel = x.chaves.findIndex(c => c.t === t); an.toca = false; App.mudou(); desenharAn(); } }, '◆ Marcar ponto aqui'),
      campo('Duração (s)', num(dur, 0.2, 6, 0.1, v => { const x = garantirAn(); x.dur = v; x.chaves.forEach(c => c.t = Math.min(c.t, v - 0.01)); desenharAn(); })), ...(a ? [h('button', { class: 'bt', onclick: () => { delete App.p.animacoes[an.pose]; App.mudou(); desenharAn(); } }, 'Tirar animação')] : []));
    const ir = e => { const r = e.currentTarget.getBoundingClientRect(); an.t = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width)) * dur; an.toca = false; $('#an-toca').textContent = '▶ Tocar'; };
    lin.append(h('span'), h('div', { class: 'an-regua', onpointerdown: ir }, ...Array.from({ length: 9 }, (_, i) => h('small', { style: { left: i / 8 * 100 + '%' } }, (dur * i / 8).toFixed(2))), h('i', { id: 'an-agulha' })));
    for (const [k, n] of TRILHAS) lin.append(h('span', {}, n), h('div', { class: 'an-trilha', onpointerdown: ir }, ...(a ? a.chaves : []).map((c, i) => h('button', { class: 'an-ponto' + (i === an.sel ? ' on' : ''), 'aria-label': n + ' em ' + c.t + ' s', style: { left: c.t / dur * 100 + '%' }, onpointerdown: e => { e.stopPropagation(); an.sel = i; an.t = c.t; an.toca = false; desenharAn(); } }))));
    const c = a && a.chaves[an.sel]; if (!c) { pn.append(h('p', { class: 'fraco' }, 'Esta pose ainda não tem animação. Escolha uma pronta ou marque um ponto.')); return; }
    pn.append(h('h4', {}, 'Ponto em ' + c.t.toFixed(2) + ' s'), ...TRILHAS.map(([k, n, mi, ma, st]) => campo(n, regua(c[k], mi, ma, st, v => { c[k] = v; an.t = c.t; an.toca = false; }))), a.chaves.length > 1 ? h('button', { class: 'bt', onclick: () => { a.chaves.splice(an.sel, 1); an.sel = 0; App.mudou(); desenharAn(); } }, 'Apagar ponto') : '');
  }
  function previaAn() {
    const cv = $('#an-previa'), cx = cv.getContext('2d'), a = animacao(), v = PlayerAnimacao.valor(a, an.t), f = App.p.fases[App.p.faseAtual || 0] || {}, S = 120, x = cv.width / 2, y = 215;
    const g = cx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, f.fundo || '#26283b'); g.addColorStop(1, f.fundo2 || '#3b3550'); cx.fillStyle = g; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(0, y, cv.width, 50);
    cx.save(); cx.translate(x, y - v.alt * S); cx.rotate(v.giro * Math.PI / 180); cx.scale(v.larg, v.altura); Motor.desenharHeroi(cx, App.p, -S * 0.4, -S, S * 0.8, S, 1, an.pose, an.t); cx.restore();
    const ag = $('#an-agulha'); if (ag) ag.style.left = (an.t % (a ? a.dur : 0.8)) / (a ? a.dur : 0.8) * 100 + '%';
  }

  // ================================================================== PARTÍCULAS
  const MOMENTOS = [['moeda', 'Ao pegar moeda'], ['inimigo', 'Ao acertar inimigo'], ['dano', 'Ao levar dano'], ['pulo', 'Ao pular']];
  const RECEITAS = { Faíscas: { cor: '#ffe27a', cor2: '#ff9d4d', n: 20, forca: 260, abre: 360, grav: 500, tam: 3, vida: 0.6, forma: 'estrela' }, Poeira: { cor: '#cdbfae', cor2: '#9c8f80', n: 10, forca: 70, abre: 160, grav: -40, tam: 7, vida: 0.6, forma: 'circulo' }, Fogo: { cor: '#ff6a3d', cor2: '#ffd257', n: 26, forca: 130, abre: 60, grav: -260, tam: 8, vida: 0.8, forma: 'circulo' },
    Bolhas: { cor: '#9fdcff', cor2: '#e2f6ff', n: 14, forca: 60, abre: 120, grav: -160, tam: 6, vida: 1.3, forma: 'circulo' }, Confete: { cor: '#ff7ab8', cor2: '#68d5c0', n: 34, forca: 330, abre: 110, grav: 700, tam: 4, vida: 1.2, forma: 'quadrado' } };
  let pa = { ev: 'moeda', vivas: [], prox: 0, ult: 0 };
  App.mesa('particulas', {
    nome: 'Partículas', icone: '✨', precisaProjeto: true, dica: 'Faíscas, fogo, poeira e confete ligados ao que acontece no jogo.',
    montar(box) {
      box.append(cab('Partículas', 'Escolha o momento, depois uma receita pronta, e ajuste. O efeito toca sozinho ao lado.'), h('div', { class: 'linha' }, h('div', { id: 'pa-mom', class: 'opcoes' })), h('div', { class: 'linha', id: 'pa-rec' }, h('span', { class: 'fraco' }, 'Receitas:'), ...Object.entries(RECEITAS).map(([n, r]) => h('button', { class: 'bt', 'data-rec': n, onclick: () => { efeito(App.clonar(r)); } }, n))),
        h('div', { class: 'duas' }, h('canvas', { id: 'pa-previa', width: 620, height: 400, class: 'quadro' }), h('div', { class: 'cartao', id: 'pa-painel' })));
      const laco = agora => { requestAnimationFrame(laco); if (box.hidden || !App.p) return; const d = Math.min(0.05, (agora - pa.ult) / 1000); pa.ult = agora; previaPa(d, agora); }; requestAnimationFrame(laco);
    },
    abrir() { desenharPa(); },
  });
  function efeito(v) { App.p.particulas = App.p.particulas || {}; if (v) App.p.particulas[pa.ev] = v; else delete App.p.particulas[pa.ev]; pa.vivas = []; pa.prox = 0; App.mudou(); desenharPa(); }
  function desenharPa() {
    const c = App.p.particulas && App.p.particulas[pa.ev], pn = $('#pa-painel'); $('#pa-mom').replaceChildren(...MOMENTOS.map(([k, n]) => h('button', { class: 'bt' + (k === pa.ev ? ' on' : ''), onclick: () => { pa.ev = k; pa.vivas = []; pa.prox = 0; desenharPa(); } }, n + (App.p.particulas && App.p.particulas[k] ? ' •' : '')))); pn.replaceChildren();
    if (!c) { pn.append(h('p', {}, 'Este momento usa o efeito simples do PLAYER.'), h('p', { class: 'fraco' }, 'Clique em uma receita para trocar.')); return; }
    if (c.forma === 'filme') { pn.append(h('p', {}, 'Usando ', h('b', {}, c.nome || 'um efeito da mesa Elementos'), '.'), campo('Tamanho', regua(c.tam, 5, 40, 1, v => { c.tam = v; })), h('button', { class: 'bt', onclick: () => App.ir('efeitos_elementos') }, 'Abrir a mesa Elementos'), h('button', { class: 'bt', onclick: () => efeito(null) }, 'Voltar ao simples')); return; }
    const r = (k, n, a, b, s) => campo(n, regua(c[k], a, b, s, v => { c[k] = v; }));
    pn.append(campo('Cores', h('span', {}, cor(c.cor, v => { c.cor = v; }), ' ', cor(c.cor2, v => { c.cor2 = v; }))), campo('Forma', lista([['circulo', 'Bolinha'], ['quadrado', 'Quadrado'], ['estrela', 'Estrela']], c.forma, v => { c.forma = v; })),
      r('n', 'Quantidade', 1, 80, 1), r('forca', 'Força', 0, 900, 10), r('abre', 'Abertura', 0, 360, 5), r('grav', 'Peso', -1000, 2000, 20), r('tam', 'Tamanho', 1, 30, 1), r('vida', 'Duração', 0.1, 3, 0.1), h('button', { class: 'bt', onclick: () => efeito(null) }, 'Voltar ao simples'));
  }
  function previaPa(d, agora) {
    const cv = $('#pa-previa'), cx = cv.getContext('2d'), c = App.p.particulas && App.p.particulas[pa.ev]; cx.globalAlpha = 1; cx.fillStyle = '#1a2036'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#39415f'; cx.fillRect(0, 330, cv.width, 70);
    Motor.desenharHeroi(cx, App.p, 270, 250, 70, 80, 1, pa.ev === 'pulo' ? 'pulo' : pa.ev === 'dano' ? 'dano' : 'parado', agora / 1000);
    if (agora > pa.prox) { pa.vivas.push(...PlayerParticulas.soltar(c || { cor: '#efcb68', cor2: '#efcb68', n: 6, tam: 2, vida: 0.6, forma: 'quadrado', forca: 200, grav: 600 }, 305, pa.ev === 'pulo' ? 330 : pa.ev === 'moeda' ? 225 : 280)); pa.prox = agora + 1100; }
    pa.vivas = pa.vivas.filter(p => { p.x += p.vx * d; p.y += p.vy * d; p.vy += p.grav * d; p.v -= d; if (p.v > 0) PlayerParticulas.pintar(cx, p); return p.v > 0; }); cx.globalAlpha = 1;
  }

  // ================================================================== SONS (mesa de som)
  const NOMES_SOM = [['pulo', 'Pulo'], ['moeda', 'Moeda'], ['dano', 'Dano'], ['pisao', 'Pisão'], ['tiro', 'Tiro'], ['chave', 'Chave'], ['vida', 'Vida extra'], ['vitoria', 'Vitória'], ['derrota', 'Derrota']];
  App.mesa('sons', {
    nome: 'Sons', icone: '🔊', precisaProjeto: true, dica: 'Volume de cada som, arquivos seus e música.',
    montar(box) { box.append(cab('Sons do jogo', 'Cada coluna é um som do jogo. Ouça, mude o volume ou troque por um arquivo seu (até 2 MB).'), h('div', { class: 'so-mesa', id: 'so-mesa' }), h('div', { class: 'cartao', id: 'so-geral' })); },
    abrir() { desenharSons(); }, fechar() { Motor.Sons.pararMusica(); },
  });
  function desenharSons() {
    const s = App.p.sons = App.p.sons || {}; s.volumes = s.volumes || {}; s.arquivos = s.arquivos || {};
    $('#so-mesa').replaceChildren(...NOMES_SOM.map(([k, n]) => h('div', { class: 'so-canal' }, h('b', {}, n), h('input', { type: 'range', class: 'so-fader', min: 0, max: 1.5, step: 0.05, value: s.volumes[k] == null ? 1 : s.volumes[k], 'aria-label': 'Volume de ' + n, oninput: e => { s.volumes[k] = +e.target.value; App.mudou(); } }),
      h('button', { class: 'bt', 'data-ouvir': k, onclick: () => Motor.Sons.tocar(k, s.estilo, s) }, '▶'), h('small', { class: 'fraco' }, s.arquivos[k] ? 'arquivo seu' : 'do PLAYER'),
      s.arquivos[k] ? h('button', { class: 'bt', onclick: () => { delete s.arquivos[k]; App.mudou(); desenharSons(); } }, 'Tirar') : h('label', { class: 'bt' }, 'Trocar', h('input', { type: 'file', accept: 'audio/*', hidden: true, 'data-som': k, onchange: e => { const f = e.target.files[0]; if (!f) return; if (f.size > 2e6 || !f.type.startsWith('audio/')) { toast('Use um arquivo de áudio de até 2 MB.', 'aviso'); return; } const l = new FileReader(); l.onload = () => { s.arquivos[k] = l.result; App.mudou(); desenharSons(); }; l.readAsDataURL(f); } })))));
    $('#so-geral').replaceChildren(h('h4', {}, 'Música e estilo'), h('div', { class: 'linha' }, campo('Estilo', lista([['suave', 'Suave'], ['macio', 'Macio'], ['retro', 'Videogame antigo']], s.estilo || 'suave', v => { s.estilo = v; })),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: s.musica ? true : null, onchange: e => { s.musica = e.target.checked; App.mudou(); } }), 'Música durante o jogo'),
      h('button', { class: 'bt', onclick: () => { s.semente = Math.floor(Math.random() * 1000); App.mudou(); Motor.Sons.tocarMusica(s.semente, s.estilo); } }, 'Inventar outra melodia'), h('button', { class: 'bt', onclick: () => Motor.Sons.tocarMusica(s.semente, s.estilo) }, '▶ Ouvir'), h('button', { class: 'bt', onclick: () => Motor.Sons.pararMusica() }, 'Parar')));
  }

  // ================================================================== CONTROLES (teclado e controle de videogame)
  const ACOES = [['esq', 'Esquerda', ['ArrowLeft', 'KeyA']], ['dir', 'Direita', ['ArrowRight', 'KeyD']], ['cima', 'Cima', ['ArrowUp', 'KeyW']], ['baixo', 'Baixo', ['ArrowDown', 'KeyS']], ['pulo', 'Pular', ['Space', 'KeyZ', 'KeyK']], ['acao', 'Ação e tiro', ['KeyX', 'KeyJ']]];
  const NOMES_TECLA = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espaço' };
  const nomeTecla = c => NOMES_TECLA[c] || c.replace(/^Key|^Digit/, '');
  const BOTOES = ['A / ✕', 'B / ○', 'X / □', 'Y / △', 'L1', 'R1', 'L2', 'R2'];
  let esperando = null;
  App.mesa('controles', {
    nome: 'Controles', icone: '🎮', precisaProjeto: true, dica: 'Escolha as teclas e ligue um controle de videogame.',
    montar(box) {
      box.append(cab('Controles', 'Diga qual tecla faz o quê. Um controle de videogame ligado no computador também funciona no teste e no jogo exportado.'), h('div', { class: 'duas' }, h('div', { class: 'cartao', id: 'co-teclas' }), h('div', { class: 'cartao', id: 'co-pad' })));
      addEventListener('keydown', e => { if (!esperando || box.hidden) return; e.preventDefault(); e.stopPropagation(); const a = esperando; esperando = null; if (e.code !== 'Escape') { if (/^(F\d+|Enter|KeyP|Tab)$/.test(e.code)) toast('Essa tecla já é usada pelo PLAYER.', 'aviso'); else { const c = App.p.controles = App.p.controles || {}; c.teclas = c.teclas || {}; c.teclas[e.code] = a; App.mudou(); } } desenharCo(); }, true);
      setInterval(() => { if (!box.hidden) estadoPad(); }, 120);
    },
    abrir() { esperando = null; desenharCo(); }, fechar() { esperando = null; },
  });
  function desenharCo() {
    const c = App.p.controles || {}, t = c.teclas || {};
    $('#co-teclas').replaceChildren(h('h4', {}, 'Teclado'), ...ACOES.map(([k, n, padrao]) => h('div', { class: 'co-linha' }, h('b', {}, n), h('span', {}, ...padrao.filter(x => !t[x] || t[x] === k).map(x => h('kbd', {}, nomeTecla(x))), ...Object.keys(t).filter(x => t[x] === k && !padrao.includes(x)).map(x => h('button', { class: 'tecla', 'aria-label': 'Tirar ' + nomeTecla(x), onclick: () => { delete t[x]; App.mudou(); desenharCo(); } }, nomeTecla(x) + ' ×'))), h('button', { class: 'bt', 'data-acao': k, onclick: () => { esperando = k; desenharCo(); } }, esperando === k ? 'Aperte a tecla…' : '＋ tecla'))));
    const b = Object.assign({ pulo: 0, acao: 2 }, c.botoes), escolher = k => lista(BOTOES.map((n, i) => [String(i), n]), String(b[k]), v => { const q = App.p.controles = App.p.controles || {}; q.botoes = Object.assign({}, b, { [k]: +v }); });
    $('#co-pad').replaceChildren(h('h4', {}, 'Controle de videogame'), h('p', { id: 'co-estado', role: 'status' }), h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: c.gamepad === false ? null : true, onchange: e => { (App.p.controles = App.p.controles || {}).gamepad = e.target.checked; App.mudou(); } }), 'Usar controle neste jogo'), h('p', { class: 'fraco' }, 'Andar: direcional ou alavanca esquerda.'), campo('Pular', escolher('pulo')), campo('Ação e tiro', escolher('acao'))); estadoPad();
  }
  function estadoPad() { const e = $('#co-estado'), c = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (e) e.textContent = c ? '✓ Ligado. Botões apertados: ' + (c.buttons.map((b, i) => b.pressed ? BOTOES[i] || i : null).filter(x => x !== null).join(', ') || 'nenhum') : 'Nenhum controle encontrado. Ligue o seu e aperte um botão.'; }
})();

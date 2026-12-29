// PLAYER · painéis dos lados da Mesa 2D: árvore de objetos à esquerda, ajustes do que está selecionado à direita, e o Raio-X da fase.
'use strict';
(function () {
  const { h, $, toast } = App;
  const NOMES = { P: 'Herói', F: 'Chegada', E: 'Inimigo', V: 'Voador', H: 'Coração', C: 'Chave', D: 'Porta', o: 'Moeda' };
  const COMPS = [['andar', 'Anda e vira na borda'], ['perseguir', 'Persegue o herói'], ['saltar', 'Pula de tempo em tempo'], ['parado', 'Fica parado']];
  const FISICA = [['vel', 'Velocidade', 40, 600, 10, 210], ['pulo', 'Força do pulo', 100, 1200, 10, 600], ['gravidade', 'Gravidade', 0, 4000, 50, 1700], ['pulosExtras', 'Pulos no ar', 0, 3, 1, 0]];
  let sel = null, aba = 'obj', raio = null, pend = 0, ultFase = null, abertos = {};
  const fase = () => App.cena.fase();
  const campo = (r, el) => h('label', { class: 'campo' }, h('span', {}, r), el);
  const regua = (v, a, b, s, muda) => { const o = h('output', {}, v); return h('span', { class: 'regua' }, h('input', { type: 'range', min: a, max: b, step: s, value: v, oninput: e => { o.textContent = e.target.value; muda(+e.target.value); App.mudou(); } }), o); };
  const redesenhar = () => { App.cena.desenhar(); painel(); };

  function objetos() { const r = {}; fase().mapa.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (NOMES[l[x]]) (r[l[x]] = r[l[x]] || []).push([x, y]); }); return r; }
  function arvore() {
    const a = $('#cena-arvore'); if (!a) return; const o = objetos(), f = fase(); a.replaceChildren(h('h4', {}, 'Objetos da fase'));
    const item = (ch, [x, y], n) => h('button', { class: 'arv-item' + (sel && sel[0] === x && sel[1] === y ? ' on' : ''), onclick: () => escolher([x, y], true) }, (NOMES[ch] + (n ? ' ' + n : '')), h('small', {}, x + ', ' + y));
    const grupo = (nome, chs) => { const tot = chs.reduce((s, c) => s + (o[c] || []).length, 0); if (!tot) return; const d = h('details', { class: 'arv', open: abertos[nome] === undefined ? nome === 'Personagens' : abertos[nome] ? true : null, ontoggle: e => { abertos[nome] = e.target.open; } }, h('summary', {}, nome, h('small', {}, tot))); for (const c of chs) (o[c] || []).slice(0, 60).forEach((p, i, l) => d.append(item(c, p, l.length > 1 ? i + 1 : ''))); a.append(d); };
    grupo('Personagens', ['P', 'E', 'V']); grupo('Itens', ['o', 'H', 'C']); grupo('Lugares', ['D', 'F']);
    a.append(h('details', { class: 'arv', open: true }, h('summary', {}, 'Fundo', h('small', {}, (f.camadas || []).length)), ...(f.camadas || []).map(c => h('button', { class: 'arv-item', onclick: () => { aba = 'camadas'; painel(); } }, PlayerCamadas.DESENHOS[c.tipo].nome, h('small', {}, c.visivel === false ? 'escondida' : ''))), h('button', { class: 'arv-item', onclick: () => { aba = 'camadas'; painel(); } }, '＋ camada')));
  }
  function escolher(p, rolar) {
    sel = p; aba = 'obj'; redesenhar();
    if (rolar) { const r = $('#m2d-rolagem'), T = App.cena.T; r.scrollTo({ left: p[0] * T - r.clientWidth / 2, top: p[1] * T - r.clientHeight / 2 }); }
  }
  function clicar([x, y]) { const l = fase().mapa[y]; if (l && NOMES[l[x]]) escolher([x, y]); else { sel = null; redesenhar(); } }

  function painel() {
    const c = $('#cena-inspetor'); if (!c) return; c.replaceChildren(h('div', { class: 'abas' }, ...[['obj', 'Objeto'], ['camadas', 'Camadas'], ['camera', 'Câmera']].map(([k, n]) => h('button', { class: aba === k ? 'on' : '', 'data-aba': k, onclick: () => { aba = k; painel(); } }, n))));
    if (aba === 'camadas') return painelCamadas(c); if (aba === 'camera') return painelCamera(c);
    const ch = sel && (fase().mapa[sel[1]] || '')[sel[0]];
    if (!ch || !NOMES[ch]) { c.append(h('p', { class: 'fraco' }, 'Escolha um objeto na lista ou use “Selecionar” e clique na fase.')); return; }
    c.append(h('h4', {}, NOMES[ch]), h('p', { class: 'fraco' }, 'Coluna ' + sel[0] + ', linha ' + sel[1]));
    if (ch === 'E' || ch === 'V') {
      const k = sel.join(','), aj = (fase().objetos || {})[k] || {}, por = (n, v) => { const f = fase(); f.objetos = f.objetos || {}; f.objetos[k] = Object.assign({}, f.objetos[k], { [n]: v }); };
      c.append(campo('Quem é', quemE('inimigoTipo', 'Bolinha')), h('h5', {}, 'Comportamento'), h('select', { id: 'insp-comp', onchange: e => { por('comp', e.target.value); App.mudou(); App.cena.desenhar(); } }, ...COMPS.filter(([v]) => ch === 'E' || v !== 'saltar').map(([v, n]) => h('option', { value: v, selected: v === (aj.comp || 'andar') ? true : null }, n))),
        h('h5', {}, 'Ajustes'), campo('Velocidade', regua(aj.vel || (ch === 'V' ? 60 : 50), 20, 300, 5, v => por('vel', v))), campo('Golpes que aguenta', regua(aj.vida || 1, 1, 10, 1, v => por('vida', v))),
        h('button', { class: 'bt', id: 'insp-todos', onclick: () => { const f = fase(), v = (f.objetos || {})[k] || {}; f.objetos = f.objetos || {}; for (const [x, y] of objetos()[ch]) f.objetos[x + ',' + y] = App.clonar(v); App.mudou(); App.cena.desenhar(); toast('Todos os “' + NOMES[ch] + '” desta fase ficaram iguais.'); } }, 'Usar em todos'));
    } else if (ch === 'P') { const F = App.p.fisica = App.p.fisica || {}; c.append(campo('Quem é', quemE('heroi', null)), h('h5', {}, 'Movimento'), ...FISICA.map(([n, r, a, b, s, pad]) => campo(r, regua(F[n] == null ? pad : F[n], a, b, s, v => { F[n] = v; })))); if (!App.p.corJogador) App.p.corJogador = ''; c.append(campo('Cor', h('input', { type: 'color', value: App.p.corJogador || '#e8b07a', oninput: e => { App.p.corJogador = e.target.value; App.mudou(); App.cena.desenhar(); } })), h('button', { class: 'bt', onclick: () => App.ir('animacao') }, 'Animar o herói')); }
    else if (ch === 'o') c.append(h('p', {}, 'Vale 10 pontos. Em sequência rende mais.'), h('button', { class: 'bt', onclick: () => App.ir('particulas') }, 'Mudar o brilho')); else if (ch === 'F') c.append(h('p', {}, 'Quem encosta aqui vence a fase.'), h('button', { class: 'bt', onclick: () => App.ir('mapa_jogo') }, 'Escolher o que vem depois'));
    else c.append(h('p', {}, { H: 'Dá uma vida.', C: 'Abre uma porta.', D: 'Só abre com chave.' }[ch]));
    c.append(h('button', { class: 'bt', onclick: () => { App.cena.guardar(); const m = fase().mapa, [x, y] = sel; m[y] = m[y].slice(0, x) + '.' + m[y].slice(x + 1); if (fase().objetos) delete fase().objetos[x + ',' + y]; sel = null; App.mudou(); redesenhar(); } }, 'Apagar da fase'));
  }
  // escolhe um desenho pronto; vale para todos os inimigos do jogo ou para o herói
  function quemE(prop, vazio) {
    const atual = PlayerBichos.tipoDe(App.p[prop]) || (vazio ? '' : 'gato');
    return h('select', { id: 'insp-quem', onchange: e => { App.p[prop] = e.target.value; App.mudou(); App.cena.desenhar(); } }, ...(vazio ? [h('option', { value: '', selected: atual ? null : true }, vazio)] : []), ...Object.entries(PlayerBichos.TIPOS).map(([v, d]) => h('option', { value: v, selected: v === atual ? true : null }, d.nome)));
  }
  function painelCamadas(c) {
    const f = fase(), cs = f.camadas || []; c.append(h('p', { class: 'fraco' }, 'Do fundo para a frente. Quanto mais lenta, mais longe parece.'));
    cs.forEach((l, i) => c.append(h('div', { class: 'camada' }, h('div', { class: 'linha' }, h('b', {}, PlayerCamadas.DESENHOS[l.tipo].nome), h('button', { 'aria-label': 'Mostrar ou esconder', onclick: () => { l.visivel = l.visivel === false; App.mudou(); redesenhar(); } }, l.visivel === false ? '◌' : '👁'), h('button', { 'aria-label': 'Mais ao fundo', disabled: i === 0 ? true : null, onclick: () => { cs.splice(i - 1, 0, cs.splice(i, 1)[0]); App.mudou(); redesenhar(); } }, '↑'), h('button', { 'aria-label': 'Tirar', onclick: () => { cs.splice(i, 1); App.mudou(); redesenhar(); } }, '×')),
      campo('Cor', h('input', { type: 'color', value: l.cor, oninput: e => { l.cor = e.target.value; App.mudou(); App.cena.desenhar(); } })), campo('Velocidade', regua(l.vel, 0, 1, 0.05, v => { l.vel = v; })), campo('Altura', regua(l.alt, 0.1, 1, 0.05, v => { l.alt = v; App.cena.desenhar(); })))));
    c.append(h('h5', {}, 'Colocar'), h('div', { class: 'linha' }, ...Object.entries(PlayerCamadas.DESENHOS).filter(([, d]) => !d.doEstudio).map(([k, d]) => h('button', { class: 'bt', 'data-camada': k, onclick: () => { f.camadas = cs.concat(PlayerCamadas.camada(k)); App.mudou(); redesenhar(); } }, d.nome))));
  }
  function painelCamera(c) {
    const k = App.p.camera = App.p.camera || { zoom: 1, suavidade: 8 };
    c.append(campo('Aproximar', regua(k.zoom, 0.5, 3, 0.1, v => { k.zoom = v; App.cena.desenhar(); })), campo('Rapidez', regua(k.suavidade, 1, 20, 1, v => { k.suavidade = v; })), h('p', { class: 'fraco' }, 'O quadro claro na fase mostra o que o jogador vê no começo. Rapidez baixa deixa a câmera mais mansa.'));
  }

  // Raio-X: o robô joga a fase e deixa à vista o caminho, os lugares onde ele errou e os trechos vazios.
  function raioX() {
    const t = [], r = App.provarFase(App.p, 90, t), T = App.p.tile || 24, marcos = []; let vida = t.length ? t[0][2] : 0, moeda = 0, ultimo = 0, vazio = [0, 0];
    for (const p of t) { if (p[2] < vida) marcos.push([p[0], p[1]]); if (p[2] !== vida || p[3] !== moeda) { if (p[4] - ultimo > vazio[0]) vazio = [p[4] - ultimo, ultimo]; ultimo = p[4]; } vida = p[2]; moeda = p[3]; }
    if (r.t - ultimo > vazio[0]) vazio = [r.t - ultimo, ultimo];
    // junta os tombos próximos: um círculo por lugar, maior onde o robô errou mais vezes
    const lugares = []; for (const [x, y] of [...marcos, ...(r.quedas || [])]) { const l = lugares.find(l => Math.hypot(l[0] - x / T, l[1] - y / T) < 3); if (l) l[2]++; else lugares.push([x / T, y / T, 1]); }
    raio = { pts: t.map(p => [p[0] / T, p[1] / T]), marcos: lugares, fase: fase() }; App.cena.desenhar();
    $('#m2d-info').textContent = (r.ok ? '✓ Dá para terminar em ' + r.t.toFixed(0) + ' s.' : '⚠ O robô não terminou: ' + r.motivo + '.') + (lugares.length ? ' Lugares em que ele errou antes de acertar: ' + lugares.length + '.' : ' Não errou nenhuma vez.') + ' Maior trecho sem nada acontecer: ' + vazio[0].toFixed(0) + ' s, aos ' + vazio[1].toFixed(0) + ' s.';
  }
  function porCima(cx, T) {
    const f = fase(); if (f !== ultFase) { ultFase = f; sel = null; }
    if (raio && raio.fase === f) { cx.strokeStyle = '#5ee7ff'; cx.lineWidth = 3; cx.beginPath(); raio.pts.forEach(([x, y], i) => { const q = raio.pts[i - 1]; if (!i || Math.hypot(x - q[0], y - q[1]) > 4) cx.moveTo(x * T, y * T); else cx.lineTo(x * T, y * T); }); cx.stroke(); cx.fillStyle = 'rgba(255,80,90,.65)'; for (const [x, y, n] of raio.marcos) { cx.beginPath(); cx.arc(x * T, y * T, T * Math.min(1.3, 0.45 + n * 0.08), 0, 7); cx.fill(); } }
    for (const k in f.objetos || {}) { const [x, y] = k.split(',').map(Number), comp = f.objetos[k].comp; if (!'EV'.includes((f.mapa[y] || '')[x] || '-') || !comp || comp === 'andar') continue; cx.fillStyle = '#fff'; cx.font = 'bold ' + T * 0.6 + 'px sans-serif'; cx.fillText({ perseguir: '➤', saltar: '↥', parado: '■' }[comp], x * T + T * 0.2, y * T - 2); }
    if (aba === 'camera' && App.p.camera) { const e = T / (App.p.tile || 24), z = App.p.camera.zoom, w = 960 / z * e, a = 540 / z * e; let P = [0, 0]; f.mapa.forEach((l, y) => { const x = l.indexOf('P'); if (x >= 0) P = [x, y]; }); cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 2; cx.setLineDash([8, 6]); cx.strokeRect(Math.max(1, P[0] * T - w / 2), Math.min(f.mapa.length * T - a, Math.max(0, P[1] * T - a / 2)), w, a); cx.setLineDash([]); }
    if (sel) { cx.strokeStyle = '#4cc3ff'; cx.lineWidth = 2; cx.strokeRect(sel[0] * T - 2, sel[1] * T - 2, T + 4, T + 4); }
  }
  function atualizar() { if (pend) return; pend = setTimeout(() => { pend = 0; if (!App.p || !$('#cena-arvore')) return; arvore(); if (!$('#cena-inspetor').childElementCount) painel(); }, 60); }
  App.cenaLados = { clicar, porCima, atualizar, raioX, painel };
})();

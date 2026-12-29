// PLAYER · mesa Chão e paredes: escolhe o lugar e o material detalhado de cada parte da fase, em 2D e em 3D, com a fase de verdade na tela.
'use strict';
(function (G) {
  const { h, $, $$, toast } = App, D = G.PlayerDetalhe, clone = v => JSON.parse(JSON.stringify(v));
  const LUGARES = { floresta: '🌳 Floresta', neve: '❄️ Neve', deserto: '🏜️ Deserto', praia: '🏖️ Praia', caverna: '🕯️ Caverna', noite: '🌙 Noite', cidade: '🏙️ Cidade', espaco: '🪐 Espaço' };
  const MAT = { terra: 'Terra', rocha: 'Rocha', areia: 'Areia', neve: 'Neve', gelo: 'Gelo', tijolo: 'Tijolo', pedraria: 'Pedra talhada', madeira: 'Madeira', metal: 'Metal', lava: 'Lava', cristal: 'Cristal', casca: 'Casca de árvore' };
  const TOPO = { grama: 'Grama', musgo: 'Musgo', neve: 'Neve', areia: 'Areia', praia: 'Areia com capim', laje: 'Laje', '': 'Nada em cima' };
  let parte = 'chao', dono = null, rolo = 0, lisos = null, vez = 0;
  const e3 = p => p && (p.genero === '3d' || p.dimensao === '3d') && p.mundo3d;
  const alvos = todas => { const p = App.p; if (!p || p.mechanics) return []; if (e3(p)) return todas ? [p.mundo3d, ...(p.mundo3d.proximos || [])] : [p.mundo3d]; const f = p.fases || []; return todas ? f : [f[p.faseAtual || 0]].filter(Boolean); };
  const atual = () => { const a = alvos(false)[0]; return a && a.detalhe ? D.completa(a.detalhe) : null; };
  const todas = () => $('#cp-todas').checked;
  function lugarDe() { const p = App.p, c = p.cain && p.cain.cenario; return D.TEMAS[c] ? c : 'floresta'; }
  function muda(m) { const l = alvos(todas()); if (!l.length) return toast('Este tipo de jogo não tem chão de casas. Abra um jogo de fases em 2D ou em 3D.', 'aviso'); l.forEach((a, i) => { a.detalhe = D.completa(m.tema ? D.receita(m.tema, (a.detalhe ? a.detalhe.semente : 7 + i * 37)) : { ...(a.detalhe || D.receita(lugarDe(), 7 + i * 37)), ...m }); }); App.mudou(); pintar(); }
  function tirar() { for (const a of alvos(todas())) delete a.detalhe; App.mudou(); pintar(); }
  // miniatura do material, a mesma textura que vai para o jogo
  function mini(m, tema, face) { const c = h('canvas', { width: 88, height: 64 }), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(D.ladrilho(m, D.receita(tema, 7), face), 0, 0, 150, 109, 0, 0, 88, 64); return c; }
  function paleta(d) { const v = ++vez, box = $('#cp-mat'), tema = d ? d.tema : lugarDe(), l = Object.entries(MAT).concat(parte === 'piso' ? [['grama', 'Grama']] : []), bs = l.map(([k, n]) => h('button', { class: 'bt cp-mini' + (d && d[parte] === k ? ' on' : ''), 'data-k': k, onclick: () => muda({ [parte]: k }) }, h('span', { class: 'cp-foto' }), n)); box.replaceChildren(...bs); let i = 0; const passo = () => { if (v !== vez || i >= l.length) return; bs[i].firstChild.append(mini(l[i][0], tema, parte === 'piso' ? 'cima' : 'lado')); i++; setTimeout(passo, 0); }; passo(); }
  function pintar() { const d = atual(), tem = alvos(false).length > 0, tres = e3(App.p);
    $$('#cp-lugar .bt').forEach(b => b.classList.toggle('on', !!d && b.dataset.k === d.tema)); $$('#cp-parte .bt').forEach(b => { b.classList.toggle('on', b.dataset.k === parte); b.hidden = b.dataset.k === 'piso' && !tres && !(tem && Array.isArray(alvos(false)[0].chao)); });
    $$('#cp-topo .bt').forEach(b => b.classList.toggle('on', !!d && b.dataset.k === d.topo)); $$('#cp-plat .bt').forEach(b => b.classList.toggle('on', !!d && b.dataset.k === d.plat)); $('#cp-tirar').disabled = !d;
    $('#cp-rolo').closest('.linha').hidden = !tem || !!tres; $('#cp-aviso').textContent = !tem ? 'Este tipo de jogo não tem chão de casas. Abra ou crie um jogo de fases em 2D ou em 3D.' : d ? '' : 'Esta fase ainda usa o desenho liso. Escolha um lugar para ligar a textura detalhada.';
    paleta(d); tela(); }
  function tela() { const cv = $('#cp-tela'), cx = cv.getContext('2d'), W = cv.width, H = cv.height, a = alvos(false)[0]; cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#10182c'; cx.fillRect(0, 0, W, H); if (!a) return;
    if (e3(App.p)) { if (G.Mundo3D) G.Mundo3D.draw(cv, a, {}); return; }
    const m = a.mapa || [], w = (m[0] || []).length, al = m.length; if (!w) return; const cel = (x, y) => (m[y] || [])[x] || '.', T = Math.max(H / al, 44), max = Math.max(0, w * T - W), X = max * rolo, Y = Math.max(0, al * T - H);
    if (!a.detalhe) { for (let y = 0; y < al; y++) for (let x = 0; x < w; x++) { const ch = cel(x, y); if (ch !== '.' && ch !== ' ') { cx.fillStyle = ch === '#' ? '#5a7a52' : ch === 'B' ? '#a5744c' : '#6b7696'; cx.fillRect(x * T - X, y * T - Y, T + .5, T + .5); } } return; }
    const P = D.pintor(a), x0 = Math.floor(X / T), y0 = Math.floor(Y / T), x1 = Math.min(w, Math.ceil((X + W) / T)), y1 = Math.min(al, Math.ceil((Y + H) / T)); P.fundo(cx, W, H, X); cx.save(); cx.translate(-X, -Y); P.chao(cx, cel, w, al, T, x0, y0, x1, y1); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const ch = cel(x, y); if (ch !== '.' && ch !== ' ' && ch !== '#' && ch !== 'B') P.peca(cx, ch, x * T, y * T, T, 0, cel, x, y); } cx.restore(); }
  const imagem = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('Não consegui abrir um dos quadros do personagem.')); i.src = u; });
  // pelo, volume e brilho em cima do desenho que já existe
  async function volume(b) { const p = App.p, s = p && p.sprites; if (!s || !Object.values(s).some(q => q && q.quadros)) return toast('Este jogo ainda não tem personagem desenhado. Crie um na área Desenho.', 'aviso'); b.disabled = true;
    try { const antes = clone(s), novo = clone(s); for (const q of Object.values(novo)) if (q && q.quadros) for (const [k, l] of Object.entries(q.quadros)) if (Array.isArray(l)) q.quadros[k] = await Promise.all(l.map(async u => { if (typeof u !== 'string' || !u.startsWith('data:image')) return u; const im = await imagem(u), n = Math.max(im.width, im.height), z = n < 160 ? 192 / n : 1, c = h('canvas', { width: Math.round(im.width * z), height: Math.round(im.height * z) }), x = c.getContext('2d'); x.imageSmoothingEnabled = n > 48; x.drawImage(im, 0, 0, c.width, c.height); const r = D.detalhar(c, { semente: 5 }); x.clearRect(0, 0, c.width, c.height); x.drawImage(r, 0, 0); return c.toDataURL('image/png'); })); if (App.p !== p) return; lisos = { p, antes }; p.sprites = novo; App.mudou(); $('#cp-liso').hidden = false; toast('Personagens com volume. Teste o jogo para ver.'); } catch (e) { toast(e.message, 'erro'); } finally { b.disabled = false; } }
  const g = (n, it) => h('details', { class: 'bc-grupo', open: true }, h('summary', {}, n), h('div', { class: 'bc-itens' }, ...it)), ops = (id, o, f) => h('div', { class: 'opcoes', id }, ...Object.entries(o).map(([k, n]) => h('button', { class: 'bt', 'data-k': k, onclick: () => f(k) }, n)));
  App.mesa('chao_paredes', {
    nome: 'Chão e paredes', icone: '🧱', grupo: 'Construir', precisaProjeto: true, dica: 'Escolha o lugar e o material detalhado do chão, das paredes e do que cresce em cima.',
    montar(box) { box.classList.add('com-bancada');
      box.append(h('div', { class: 'cab bc-cab' }, h('h2', {}, 'Chão e paredes')), h('div', { class: 'bc' },
        h('div', { class: 'bc-lado bc-esq' }, g('Lugar', [ops('cp-lugar', LUGARES, k => muda({ tema: k }))]), g('Onde vale', [h('label', {}, h('input', { type: 'checkbox', id: 'cp-todas', checked: true }), ' Em todas as fases')]),
          g('Personagens', [h('button', { class: 'bt', id: 'cp-volume', onclick: e => volume(e.currentTarget) }, 'Dar volume e pelo'), h('button', { class: 'bt', id: 'cp-liso', hidden: true, onclick: e => { if (lisos && lisos.p === App.p) { App.p.sprites = lisos.antes; App.mudou(); } lisos = null; e.currentTarget.hidden = true; } }, 'Voltar ao desenho liso')]),
          g('Fase', [h('button', { class: 'bt', id: 'cp-sorte', onclick: () => muda({ semente: 1 + Math.floor(Math.random() * 1e5) }) }, '🎲 Outro sorteio'), h('button', { class: 'bt', id: 'cp-tirar', onclick: tirar }, 'Tirar a textura')])),
        h('div', { class: 'bc-meio' }, h('div', { class: 'bc-centro' }, h('canvas', { id: 'cp-tela', width: 1120, height: 640 })), h('div', { class: 'bc-baixo' }, h('div', { class: 'linha' }, h('span', { class: 'fraco' }, 'Andar pela fase'), h('input', { type: 'range', id: 'cp-rolo', min: 0, max: 100, value: 0, 'aria-label': 'Andar pela fase', oninput: e => { rolo = e.target.value / 100; tela(); }, style: { flex: 1 } })), h('div', { id: 'cp-aviso', class: 'fraco', role: 'status' }))),
        h('div', { class: 'bc-lado bc-dir' }, g('Parte da fase', [ops('cp-parte', { chao: 'Chão', bloco: 'Blocos e paredes', piso: 'Piso visto de cima' }, k => { parte = k; pintar(); })]), g('Material', [h('div', { id: 'cp-mat', class: 'cp-mat' })]), g('Em cima do chão', [ops('cp-topo', TOPO, k => muda({ topo: k }))]), g('Plataformas', [ops('cp-plat', { madeira: 'Madeira', metal: 'Metal' }, k => muda({ plat: k }))]))));
      G.PlayerBancada.caber($('#cp-tela')); },
    abrir(p) { if (dono !== p) { dono = p; rolo = 0; $('#cp-rolo').value = 0; parte = 'chao'; } $('#cp-liso').hidden = !(lisos && lisos.p === p); pintar(); }, fechar() { vez++; },
  });
})(window);

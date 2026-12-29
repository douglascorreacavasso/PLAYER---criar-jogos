// PLAYER · base dos jogos de regra própria: cada tipo traz as regras, o desenho, a dificuldade, o gerador e o robô que prova que dá para vencer.
// Tudo escrito para o PLAYER. O estado é só número e texto, e a mesma partida repete igual com as mesmas teclas.
'use strict';
(function (G) {
  const TIPOS = {}, ORDEM = [], teclas = ['esq', 'dir', 'cima', 'baixo', 'pulo', 'acao'], difs = ['facil', 'normal', 'dificil'];
  const copia = x => JSON.parse(JSON.stringify(x)), entre = (x, a, b) => Math.max(a, Math.min(b, x)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // sorte guardada dentro do estado, para a partida ser repetível
  function sorte(s) { let t = s.rng = (s.rng + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const inteiro = (s, a, b) => a + Math.floor(sorte(s) * (b - a + 1)), escolhe = (s, l) => l[Math.floor(sorte(s) * l.length)];
  function mistura(s, l) { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(sorte(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function registrar(id, d) { TIPOS[id] = d; ORDEM.push(id); d.defs = { dim: d.dim, name: d.nome, help: d.ajuda, grupo: d.grupo, defaults: { semente: 1, ...d.padrao } }; }
  const tem = id => Object.prototype.hasOwnProperty.call(TIPOS, id);
  // limites: {campo:[mínimo, máximo, 'num'?]}
  function validar(id, c) {
    const d = TIPOS[id], erro = k => { throw Error('Parâmetros inválidos para ' + d.nome + ': ' + k); }; if (!c || typeof c !== 'object' || Array.isArray(c)) erro('configuração');
    for (const [k, [a, b, q]] of Object.entries({ semente: [0, 4294967295], ...d.limites })) if (!Number.isFinite(c[k]) || c[k] < a || c[k] > b || (q !== 'num' && !Number.isInteger(c[k]))) erro(k + ' deve ficar entre ' + a + ' e ' + b);
    for (const k of Object.keys(c)) if (k !== 'semente' && !(k in d.limites) && !(k in d.padrao)) erro(k + ' não existe neste jogo'); if (d.confere) { const e = d.confere(c); if (e) erro(e); } return c;
  }
  function variar(id, dif) { if (!difs.includes(dif)) throw Error('Variação inválida'); const d = TIPOS[id]; return validar(id, copia({ ...d.defs.defaults, ...((d.dif || {})[dif] || {}) })); }
  function criar(id, config) {
    const d = TIPOS[id], c = validar(id, copia(config)), s = { t: 0, pausa: false, fim: null, pontos: 0, vidas: 1, moedas: 0, rng: c.semente >>> 0, aviso: '' }, ant = {}; Object.assign(s, d.novo(c, s));
    const acaba = (venceu, motivo) => { if (!s.fim) s.fim = { venceu, motivo, t: s.t, pontos: Math.round(s.pontos), vidas: s.vidas, moedas: s.moedas }; };
    function step(e = {}) { if (s.pausa || s.fim) return s; const p = {}; for (const k of teclas) { p[k] = !!e[k] && !ant[k]; ant[k] = !!e[k]; } s.t += 1 / 60; if (s.avisoAte && s.t > s.avisoAte) s.aviso = ''; d.passo(s, c, { e, p, dx: (e.dir ? 1 : 0) - (e.esq ? 1 : 0), dy: (e.baixo ? 1 : 0) - (e.cima ? 1 : 0), px: (p.dir ? 1 : 0) - (p.esq ? 1 : 0), py: (p.baixo ? 1 : 0) - (p.cima ? 1 : 0), acaba, avisa: (x, q = 2.5) => { s.aviso = x; s.avisoAte = s.t + q; } }, 1 / 60); return s; }
    return { type: id, config: c, state: s, step };
  }
  // o robô joga de verdade, com as mesmas teclas de uma pessoa
  function provar(id, config, limite = TIPOS[id].limite || 420) { const g = criar(id, config), m = {}, d = TIPOS[id]; let n = 0; while (!g.state.fim && n++ < limite * 60) g.step(d.robo(g.state, g.config, m, n)); const f = g.state.fim; return { ok: !!(f && f.venceu), t: g.state.t, pontos: Math.round(g.state.pontos), motivo: f ? f.motivo : 'o robô não terminou a tempo' }; }
  // cria fases até o robô vencer; cada uma sai diferente da outra
  function gerar(id, R, dif, tentativas = 14) { const d = TIPOS[id]; for (let k = 0; k < tentativas; k++) { const c = { ...copia(d.defs.defaults), ...d.gera(R, Math.max(0, dif - k * .03)), semente: 1 + Math.floor(R() * 4e9) }; try { validar(id, c); } catch (e) { continue; } const t = provar(id, c); if (t.ok) return { config: c, prova: t, descartadas: k }; } return null; }
  // toque alternado: aperta por um quadro e solta no outro (para o robô)
  const toque = (n, k, cada = 6) => n % cada ? {} : { [k]: true };

  // ------------------------------------------------------------------ desenho
  const TEMA = { fundo: '#16233f', fundo2: '#2d4a78', chao: '#3d5f8a', bloco: '#5c7fae', heroi: '#6fe3d6', inimigo: '#ff7a90', item: '#ffd36b', extra: '#a98bff', texto: '#f2f6ff' };
  // cores de fábrica de cada jogo; as do projeto valem mais
  const CORES = { torres: { chao: '#6d9c58', bloco: '#8d9483', fundo2: '#40684a' }, cobra: { chao: '#7fb765', bloco: '#8d8f86', fundo: '#1c3527', fundo2: '#355c3e', heroi: '#ffcf5a' }, horda: { fundo: '#2c2a3f', bloco: '#6b6880' }, luta: { fundo: '#3a1f3f', fundo2: '#8a4a63', chao: '#a5653f' }, visao: { bloco: '#8d7a68', chao: '#5a4a3c', fundo: '#241d24' }, masmorra: { bloco: '#6f6a86', chao: '#8a7a66' }, rolar: { fundo: '#5a78b8', fundo2: '#8fb8e6', bloco: '#e2b46a', heroi: '#ff6b7d' }, tijolos: { fundo: '#221a45', fundo2: '#4a2f78' }, trincas: { fundo: '#2a1f55', fundo2: '#7a4a8f' }, memoria: { fundo: '#143a3f', fundo2: '#2f7a72', bloco: '#d9774f' }, cartas: { fundo: '#1d1838', fundo2: '#5a3a6f', chao: '#6b5a86' }, pecas: { fundo: '#1a2a55', fundo2: '#d98b6a' }, cores: { fundo: '#1a1030', fundo2: '#3f1f5a' }, ritmo: { fundo: '#0f2a2f', fundo2: '#1f6b6a' } };
  const tom = (c, k) => { const n = parseInt(c.slice(1, 7), 16), a = k < 0 ? 0 : 255, q = Math.abs(k), f = v => Math.round(v + (a - v) * q); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
  function lapis(cx, tema, arte, t, padrao) {
    const T = { ...TEMA, ...(padrao || {}), ...(tema || {}) }, D = { cx, T, t, tom };
    D.ret = (x, y, w, h, cor, r = 0) => { if (w <= 0 || h <= 0) return; cx.fillStyle = cor; cx.beginPath(); if (r && cx.roundRect) cx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else cx.rect(x, y, w, h); cx.fill(); };
    D.borda = (x, y, w, h, cor, r = 0, esp = 2) => { cx.strokeStyle = cor; cx.lineWidth = esp; cx.beginPath(); if (r && cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); cx.stroke(); };
    D.circ = (x, y, r, cor) => { cx.fillStyle = cor; cx.beginPath(); cx.arc(x, y, Math.max(0, r), 0, 7); cx.fill(); }; D.elip = (x, y, a, b, cor) => { cx.fillStyle = cor; cx.beginPath(); cx.ellipse(x, y, a, b, 0, 0, 7); cx.fill(); }; D.anel = (x, y, r, cor, esp = 2) => { cx.strokeStyle = cor; cx.lineWidth = esp; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); };
    D.poli = (l, cor) => { cx.fillStyle = cor; cx.beginPath(); l.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill(); }; D.lin = (l, cor, esp = 2) => { cx.strokeStyle = cor; cx.lineWidth = esp; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); l.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); };
    D.txt = (v, x, y, tam = 16, cor = T.texto, al = 'left', peso = 600) => { cx.fillStyle = cor; cx.font = peso + ' ' + tam + 'px Segoe UI, system-ui, sans-serif'; cx.textAlign = al; cx.textBaseline = 'middle'; cx.fillText(String(v), x, y); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; };
    D.quebra = (v, x, y, larg, tam = 16, cor = T.texto, al = 'left') => { cx.font = '600 ' + tam + 'px Segoe UI, system-ui, sans-serif'; let l = '', n = 0; for (const w of String(v).split(' ')) { const q = l ? l + ' ' + w : w; if (cx.measureText(q).width > larg && l) { D.txt(l, x, y + n++ * tam * 1.3, tam, cor, al); l = w; } else l = q; } D.txt(l, x, y + n * tam * 1.3, tam, cor, al); return n + 1; };
    D.barra = (x, y, w, v, max, cor, nome) => { D.ret(x, y, w, 14, 'rgba(0,0,0,.45)', 7); D.ret(x + 2, y + 2, (w - 4) * entre(v / max, 0, 1), 10, cor, 5); if (nome) D.txt(nome, x, y - 9, 13); };
    D.painel = (x, y, w, h) => { D.ret(x, y, w, h, 'rgba(8,12,28,.62)', 12); }; D.ceu = (a = T.fundo, b = T.fundo2) => { const g = cx.createLinearGradient(0, 0, 0, 450); g.addColorStop(0, a); g.addColorStop(1, b); cx.fillStyle = g; cx.fillRect(0, 0, 800, 450); };
    D.sombra = (x, y, r) => D.elip(x, y, r, r * .3, 'rgba(0,0,0,.28)'); D.brilho = (x, y, r, cor) => { cx.save(); cx.shadowColor = cor; cx.shadowBlur = r * 1.6; D.circ(x, y, r, cor); cx.restore(); };
    D.moeda = (x, y, r = 8) => { const k = Math.abs(Math.cos(t * 3 + x)); D.elip(x, y, r * (.35 + k * .65), r, tom(T.item, -.25)); D.elip(x, y, r * (.35 + k * .65) * .75, r * .75, T.item); }; D.gema = (x, y, r = 9, cor = T.extra) => { D.poli([[x, y - r], [x + r * .8, y - r * .2], [x, y + r], [x - r * .8, y - r * .2]], cor); D.poli([[x, y - r], [x + r * .25, y - r * .2], [x, y + r], [x - r * .8, y - r * .2]], tom(cor, .35)); }; D.coracao = (x, y, r = 9, cor = '#ff5e7d') => { cx.fillStyle = cor; cx.beginPath(); cx.moveTo(x, y + r); cx.bezierCurveTo(x - r * 1.7, y - r * .2, x - r * .8, y - r * 1.4, x, y - r * .45); cx.bezierCurveTo(x + r * .8, y - r * 1.4, x + r * 1.7, y - r * .2, x, y + r); cx.fill(); };
    D.chave = (x, y, k = 1) => { D.anel(x - 6 * k, y, 5 * k, T.item, 3 * k); D.lin([[x - 1 * k, y], [x + 11 * k, y], [x + 11 * k, y + 5 * k]], T.item, 3 * k); D.lin([[x + 6 * k, y], [x + 6 * k, y + 4 * k]], T.item, 3 * k); };
    D.vidas = (n, x, y) => { for (let i = 0; i < Math.min(12, n); i++) D.coracao(x + i * 21, y, 7); };
    // personagem: usa o desenho feito para este jogo; sem desenho, um boneco simples de blocos. (x,y) = meio dos pés
    D.boneco = (quem, x, y, alt, o = {}) => { const a = arte && arte[quem], pose = o.pose || (o.anda ? 'andar' : 'parado'), l = a && (a[pose] || a.parado); D.sombra(x, y, alt * .3); cx.save(); cx.translate(x, y); if (o.vira) cx.scale(-1, 1); if (o.gira) cx.rotate(o.gira); if (o.alfa !== undefined) cx.globalAlpha = o.alfa;
      if (l && l.length) { const i = l[Math.floor(t * (pose === 'andar' ? 8 : 3)) % l.length]; if (i && i.width) { cx.drawImage(i, -alt / 2, -alt, alt, alt); cx.restore(); return; } }
      const c = o.cor || (quem === 'heroi' ? T.heroi : T.inimigo), u = alt / 16, p = o.anda ? Math.sin(t * 11) * 1.6 : 0, e = tom(c, -.35); D.ret(-3.6 * u + p * u * .5, -3 * u, 2.8 * u, 3 * u, e); D.ret(.8 * u - p * u * .5, -3 * u, 2.8 * u, 3 * u, e); D.ret(-4 * u, -9 * u, 8 * u, 6.4 * u, c, u); D.ret(-5.6 * u, -8.4 * u + p * u * .5, 1.9 * u, 4.4 * u, e, u * .6); D.ret(3.7 * u, -8.4 * u - p * u * .5, 1.9 * u, 4.4 * u, e, u * .6); D.ret(-4.6 * u, -16 * u, 9.2 * u, 7.4 * u, tom(c, .25), u * 1.4); D.ret(-.8 * u, -13.6 * u, 1.7 * u, 2.4 * u, '#14182c'); D.ret(2.4 * u, -13.6 * u, 1.7 * u, 2.4 * u, '#14182c'); if (quem === 'vilao') { D.poli([[-4 * u, -15.5 * u], [-3 * u, -18.5 * u], [-1.5 * u, -15.8 * u]], e); D.poli([[4 * u, -15.5 * u], [3 * u, -18.5 * u], [1.5 * u, -15.8 * u]], e); } cx.restore(); };
    D.arvore = (x, y, a, cor = '#4f9a5f') => { D.sombra(x, y, a * .4); D.ret(x - a * .07, y - a * .4, a * .14, a * .4, '#7a5236'); D.circ(x, y - a * .62, a * .32, tom(cor, -.15)); D.circ(x - a * .06, y - a * .7, a * .26, cor); D.circ(x - a * .12, y - a * .78, a * .12, tom(cor, .25)); };
    return D;
  }
  function pintar(cv, game, t) {
    const cx = cv.getContext('2d'), s = game.state, D = lapis(cx, game.tema, game.arte, t || 0, CORES[game.type]); cx.save(); cx.setTransform(cv.width / 800, 0, 0, cv.height / 450, 0, 0); D.ceu(); TIPOS[game.type].pinta(D, s, game.config, game);
    if (s.aviso && !s.fim) { cx.font = '600 16px Segoe UI, system-ui, sans-serif'; const w = Math.min(760, cx.measureText(s.aviso).width + 36); D.ret(400 - w / 2, 404, w, 32, 'rgba(8,12,28,.82)', 16); D.txt(s.aviso, 400, 421, 16, D.T.texto, 'center'); }
    if (s.fim) { D.ret(0, 180, 800, 90, 'rgba(8,12,28,.86)'); D.txt(s.fim.venceu ? 'Você venceu!' : 'Fim de jogo', 400, 212, 30, s.fim.venceu ? D.T.item : D.T.inimigo, 'center', 800); D.txt(s.fim.motivo, 400, 246, 17, D.T.texto, 'center'); } cx.restore();
  }
  const api = { TIPOS, ORDEM, difs, registrar, tem, validar, variar, criar, provar, gerar, pintar, lapis, TEMA, util: { copia, entre, dist, sorte, inteiro, escolhe, mistura, toque, tom } }; if (typeof module === 'object' && module.exports) module.exports = api; G.PlayerArcade = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

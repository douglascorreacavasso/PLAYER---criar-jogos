// PLAYER · líquidos que escorrem pelo relevo: dois campos (A e B), altura em degraus, vazio impermeável e livro-caixa do volume.
// Escrito para o PLAYER. Nenhum mapa, desenho ou número foi copiado de outro jogo: os 11 cenários nascem de fórmulas próprias.
'use strict';
(function (G) {
  const PEDACO = 8, FILME = .045;
  function mundo(W, H) { const n = W * H, cw = Math.ceil(W / PEDACO), ch = Math.ceil(H / PEDACO), campo = () => ({ v: new Float64Array(n), d: new Float64Array(n), vivo: new Uint8Array(cw * ch), entrou: 0, saiu: 0 }); return { W, H, n, cw, ch, h: new Int8Array(n), A: campo(), B: campo(), anulado: 0 }; }
  const pedaco = (m, i) => Math.floor(i % m.W / PEDACO) + m.cw * Math.floor(Math.floor(i / m.W) / PEDACO);
  function por(m, F, i, q) { if (m.h[i] < 0 || !(q > 0)) return 0; F.v[i] += q; F.entrou += q; F.vivo[pedaco(m, i)] = 1; return q; }
  function tirar(m, F, i, q) { const r = Math.min(F.v[i], q); if (r > 0) { F.v[i] -= r; F.saiu += r; if (F.v[i] < 1e-9) { F.saiu += F.v[i]; F.v[i] = 0; } } return r; }
  const total = F => { let s = 0; for (let i = 0; i < F.v.length; i++) s += F.v[i]; return s; };
  // um passo: cada fronteira entre duas casas troca volume pela diferença de superfície. Tudo é somado à parte e aplicado no fim,
  // então a ordem de leitura não muda o resultado e nada se cria nem se perde. `ocupa`: o outro líquido também faz volume.
  function correr(m, F, O, k = .2) {
    const { W, H, h, cw, ch } = m, v = F.v, d = F.d, o = O ? O.v : null, viz = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (F.vivo[x + cw * y]) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (x + a >= 0 && y + b >= 0 && x + a < cw && y + b < ch) viz[x + a + cw * (y + b)] = 1;
    const troca = (i, j) => { const a = v[i], b = v[j]; if (a < FILME && b < FILME) return; let s = h[i] + a - h[j] - b; if (o) s += o[i] - o[j]; if (s > 0) { if (a < FILME) return; const q = Math.min(a, s) * k; d[i] -= q; d[j] += q; } else if (s < 0) { if (b < FILME) return; const q = Math.min(b, -s) * k; d[j] -= q; d[i] += q; } };
    for (let c = 0; c < viz.length; c++) if (viz[c]) { const x0 = c % cw * PEDACO, y0 = Math.floor(c / cw) * PEDACO, x1 = Math.min(W, x0 + PEDACO), y1 = Math.min(H, y0 + PEDACO); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = x + W * y; if (h[i] < 0) continue; if (x + 1 < W && h[i + 1] >= 0) troca(i, i + 1); if (y + 1 < H && h[i + W] >= 0) troca(i, i + W); } }
    for (let c = 0; c < viz.length; c++) if (viz[c]) { const x0 = c % cw * PEDACO, y0 = Math.floor(c / cw) * PEDACO, x1 = Math.min(W, x0 + PEDACO), y1 = Math.min(H, y0 + PEDACO); let tem = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = x + W * y; if (d[i]) { v[i] += d[i]; d[i] = 0; } if (v[i] > 0) tem = 1; } F.vivo[c] = tem; }
  }
  // contato: 'anulam' gasta a mesma quantidade dos dois; 'convivem' não gasta nada
  function contato(m, taxa = .5) { let s = 0; for (let c = 0; c < m.A.vivo.length; c++) if (m.A.vivo[c] && m.B.vivo[c]) { const x0 = c % m.cw * PEDACO, y0 = Math.floor(c / m.cw) * PEDACO; for (let y = y0; y < Math.min(m.H, y0 + PEDACO); y++) for (let x = x0; x < Math.min(m.W, x0 + PEDACO); x++) { const i = x + m.W * y, q = Math.min(m.A.v[i], m.B.v[i], taxa); if (q > 0) { m.A.v[i] -= q; m.B.v[i] -= q; s += q; } } } m.anulado += s; return s; }
  const conta = m => ({ A: m.A.entrou - m.A.saiu - m.anulado - total(m.A), B: m.B.entrou - m.B.saiu - m.anulado - total(m.B) });

  // ------------------------------------------------------------------ relevo: ruído próprio e os 11 cenários do dossiê, na metade da grade (2,5 m por casa)
  const acaso = (x, y, s) => { let t = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; t = Math.imul(t ^ t >>> 13, 1274126177); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  function ruido(x, y, s) { const a = Math.floor(x), b = Math.floor(y), u = x - a, w = y - b, f = u * u * (3 - 2 * u), g = w * w * (3 - 2 * w), l = (p, q, k) => p + (q - p) * k; return l(l(acaso(a, b, s), acaso(a + 1, b, s), f), l(acaso(a, b + 1, s), acaso(a + 1, b + 1, s), f), g); }
  const nuvem = (x, y, s) => ruido(x, y, s) * .6 + ruido(x * 2.1, y * 2.1, s + 7) * .28 + ruido(x * 4.3, y * 4.3, s + 13) * .12;
  const raio = Math.hypot, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const caixa = (x, y, a, b, c, d) => Math.max(a - x, x - c, b - y, y - d);
  // cada cenário: [nome, largura, altura, bioma, altura da casa, base, fontes, postos]
  const CENARIOS = [
    ['Bacias entre platôs', 64, 48, 'rocha', (x, y, s) => { const n = nuvem(x / 9, y / 9, s), f1 = 15 + 3 * Math.sin(x / 7 + s), f2 = 33 + 4 * Math.sin(x / 9 + 2), v1 = Math.abs(y - f1) < 1.7 && !(Math.abs(x - 41) < 3), v2 = raio((x - 34) / 1.25, y - 39); if (v1 || v2 > 11 && v2 < 13 && !(Math.abs(x - 34) < 3 && y < 39) || Math.abs(y - f2) < 0) return -1; if (x < 14 && y > 18 && y < 34) return 5; return y < f1 ? 1 + n * 3 : v2 <= 11 ? n * 2 : 1 + n * 4.5; }, [8, 26], [[34, 41, .65], [50, 8, .6], [24, 7, .5]], []],
    ['Fortaleza de muralhas', 48, 40, 'grama', (x, y, s) => { const c = caixa(x, y, 17, 12, 42, 31); if (c < 0 && c > -2.2 && !(Math.abs(x - 29) < 2.2) && !(Math.abs(y - 21) < 1.8)) return 6; if (c <= -2.2) return 4; return y < 6 ? nuvem(x / 6, y / 6, s) * 1.5 : 2 + nuvem(x / 7, y / 7, s) * 2.4; }, [24, 22], [[10, 3, 1], [40, 3, .8]], [[37, 24]]],
    ['Ilhas em degraus', 72, 52, 'ilhas', (x, y, s) => { let r = -9; for (const [a, b, c] of [[11, 40, 9], [15, 14, 9], [34, 15, 8], [54, 11, 9], [38, 34, 10], [60, 38, 10]]) r = Math.max(r, 1.35 - raio(x - a, y - b) / c + (nuvem(x / 5, y / 5, s) - .5) * .5); return r > .85 ? 5 : r > .62 ? 4 : r > .38 ? 3 : r > .16 ? 2 : r > .02 ? 1 : 0; }, [11, 40], [[25, 25, .5], [46, 24, .5], [68, 24, .5], [30, 47, .4]], [[15, 14], [34, 15], [38, 34], [60, 38]]],
    ['Planície inundada', 56, 48, 'areia', (x, y, s) => { const g = (a, b) => Math.abs(caixa(x, y, a - 5, b - 5, a + 5, b + 5)) < .8 && !(Math.abs(y - b) < 1.5 || Math.abs(x - a) < 1.5); if (g(30, 38) || g(48, 21) || Math.abs(y - 9) < .8 && x > 14 && !(Math.abs(x - 34) < 3)) return -1; return x < 13 ? 4 + nuvem(x / 5, y / 5, s) * 1.5 : 1 + nuvem(x / 10, y / 10, s) * 2.2; }, [6, 28], [[40, 29, 1], [42, 4, .8]], []],
    ['Pontes sobre o abismo', 64, 48, 'rocha', (x, y, s) => { const n = nuvem(x / 5, y / 5, s) * 2.4, b = 21 + 3 * Math.cos((x - 30) / 13); if (Math.abs(y - b) < 3 + n * .3 && x > 3) return 1; if (Math.abs(x - 31 + (y - 21) * .1) < 3.3 - Math.max(0, 14 - y) * .3 && y < 24 && y > 6) return 1; if (y > b && Math.abs(x - 22 - (40 - y) * .35) < 8 + n) return 3 + n * .8; if (x > 40 && y > 30 && x + y > 79 + n) return 2; if (x < 9 && y > 30 + n) return 4; return -1; }, [21, 40], [[31, 9, .7], [60, 21, .65], [6, 19, .5]], [[55, 42]]],
    ['Deserto com forte quadrado', 48, 48, 'areia', (x, y, s) => { const c = caixa(x, y, 14, 16, 35, 39); if (c < 0 && c > -1.8 && !(Math.abs(x - 24.5) < 2.4 && y < 20)) return 6; for (const [a, b] of [[11, 7], [36, 7], [5, 29], [43, 29]]) if (raio(x - a, y - b) < 5) return raio(x - a, y - b) < 3 ? 1 : 2; return c < 0 ? 4 : 3 + nuvem(x / 8, y / 8, s) * 1.2; }, [24, 28], [[11, 7, .6], [36, 7, .6], [5, 29, .5], [43, 29, .5]], []],
    ['Labirinto da fonte central', 60, 60, 'lilas', (x, y, s) => { const a = Math.atan2(y - 30, x - 34), r = raio(x - 34, y - 30), c = caixa(x, y, 28, 25, 40, 35); if (c < 0) return 0; if (c < 1.6) return Math.abs(y - 30) < 2 || Math.abs(x - 34) < 2 ? 0 : -1; const q = ((a + Math.PI) / (Math.PI * 2) * 6 + r * .02 + (nuvem(x / 8, y / 8, s) - .5) * .5) % 1; if (Math.min(q, 1 - q) * r < 1.1 && r > 9 && r < 26) return -1; return x < 12 ? 5 : lim(1 + Math.min(q, 1 - q) * 4 + (r > 18 ? 1 : 0), 1, 4); }, [6, 30], [[34, 30, 1.1], [44, 12, .5], [44, 48, .5]], []],
    ['Rede cruzada no abismo', 72, 56, 'rocha', (x, y, s) => { const n = nuvem(x / 7, y / 7, s) * 5; if (raio(x - 6, y - 6) < 27 + n - 3) return 3 + n * .3; if (raio(x - 66, y - 52) < 29 + n - 3) return 2 + n * .3; if (Math.abs(x - 35) < 2.6 && y < 52 && y > 4 || Math.abs(y - 28) < 2.6 && x > 8) return 1; return -1; }, [11, 9], [[35, 48, .6], [66, 28, .7], [58, 48, .6]], [[60, 38], [35, 28]]],
    ['Bacia redonda', 64, 64, 'grama', (x, y, s) => { const r = raio(x - 32, y - 32), n = (nuvem(x / 6, y / 6, s) - .5) * 2; return r < 6 ? 5 : r < 22 ? lim((r - 6) / 7, 0, 2) : r < 23.5 ? 3 : r < 30 + n * 2 ? 5 + (n > .3 ? 1 : 0) : 4; }, [32, 58], [[32, 15, .6], [18, 32, .5], [46, 32, .5]], [[32, 32]]],
    ['Primeiras lições', 40, 32, 'grama', (x, y, s) => { const n = nuvem(x / 5, y / 5, s) * 3, d = x + y * 1.35 + n; return d < 24 ? 5 : d < 32 ? 4 : d < 38 ? 3 : 2 - (nuvem(x / 4, y / 7, s + 3) > .62 ? 1 : 0); }, [8, 8], [[33, 25, .55]], []],
    ['Campo aberto', 96, 72, 'grama', (x, y, s) => { if (raio(x - 25, y - 30) < 8) return -1; const r = raio(x - 70, y - 58); if (r < 13) return 5; return lim(1 + nuvem(x / 14, y / 14, s) * 6.5 - (r < 17 ? 0 : .6), 0, 6); }, [70, 58], [[8, 8, .6], [48, 8, .55], [86, 14, .55], [34, 62, .5]], [[52, 36]]],
  ];
  function cenario(id, semente = 1) {
    const [nome, W, H, bioma, f, base, fontes, postos] = CENARIOS[lim(id, 1, CENARIOS.length) - 1], m = mundo(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = f(x + .5, y + .5, semente % 9973); m.h[x + W * y] = v < 0 ? -1 : lim(Math.floor(v), 0, 7); }
    const chapa = (x, y, r) => { const a = Math.max(0, m.h[x + W * y]); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (raio(i, j) <= r + .3 && x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) m.h[x + i + W * (y + j)] = a; }; chapa(base[0], base[1], 3); for (const p of postos) chapa(p[0], p[1], 2); for (const p of fontes) chapa(p[0], p[1], 1);
    return { nome, bioma, m, base: base.slice(), fontes: fontes.map(p => ({ x: p[0], y: p[1], taxa: p[2] })), postos: postos.map(p => ({ x: p[0], y: p[1] })) };
  }

  // ------------------------------------------------------------------ desenho do relevo: degraus orgânicos com luz, pedra nas bordas, textura fina e espaço nos vazios
  const BIOMAS = {
    grama: ['#5c4a2a', '#7a6334', '#8a7440', '#4c7a34', '#417a35', '#3a8a44', '#5f6d5c', '#7c8579'], areia: ['#8a6a3c', '#a07c46', '#b08a4e', '#bf985a', '#c9a567', '#b3925c', '#8c8376', '#a19a8d'], rocha: ['#3f3a4a', '#4d485a', '#5a5667', '#646b5c', '#4f7a45', '#77767a', '#8e8d91', '#a5a4a8'],
    ilhas: ['#3f86a8', '#bfa268', '#6f8a3e', '#557a38', '#476b33', '#566457', '#6f776f', '#8a918a'], lilas: ['#2e2540', '#54487a', '#6a5b92', '#7f6fa6', '#9284b4', '#6d6f72', '#85878a', '#9d9fa2'],
  };
  const cor3 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), cache = new Map();
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function bilinear(m, V, x, y) { const a = lim(Math.floor(x), 0, m.W - 1), b = lim(Math.floor(y), 0, m.H - 1), c = Math.min(m.W - 1, a + 1), d = Math.min(m.H - 1, b + 1), u = lim(x - a, 0, 1), w = lim(y - b, 0, 1); return (V[a + m.W * b] * (1 - u) + V[c + m.W * b] * u) * (1 - w) + (V[a + m.W * d] * (1 - u) + V[c + m.W * d] * u) * w; }
  function relevo(m, bioma, semente, versao = 0, K = 12) {
    const chave = [bioma, semente, m.W, m.H, versao, K, m.h[m.n >> 1], m.h[m.n >> 2], m.h[m.n - 5]].join(), ja = cache.get(chave); if (ja) return ja;
    const w = m.W * K, h = m.H * K, c = tela(w, h), cx = c.getContext('2d'), im = cx.createImageData(w, h), D = im.data, P = BIOMAS[bioma].map(cor3), N = new Float32Array(w * h), Q = new Int8Array(w * h), H2 = Float64Array.from(m.h, v => v < 0 ? -3 : v);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / K - .5, Y = y / K - .5, jx = (ruido(x / 9, y / 9, 5) - .5) * .5, jy = (ruido(x / 9, y / 9, 9) - .5) * .5, v = bilinear(m, H2, X + jx, Y + jy); N[y * w + x] = v; Q[y * w + x] = v < -.8 ? -1 : Math.max(0, Math.round(v)); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = Q[i], o = i * 4; if (q < 0) { const up = y > 5 ? Q[i - 5 * w] : -1, up2 = y > 11 ? Q[i - 11 * w] : -1; if (up >= 0 || up2 >= 0) { const s = up >= 0 ? 1 : .55, g = 38 + acaso(x >> 1, y >> 1, 3) * 26; D[o] = g * s; D[o + 1] = g * .85 * s; D[o + 2] = g * 1.05 * s; D[o + 3] = 255; } continue; }
      const p = P[q], n1 = ruido(x / 2.3, y / 2.3, 21), n2 = ruido(x / 17, y / 17, 31), n3 = acaso(x, y, 4); let l = .82 + n1 * .16 + n2 * .22 + n3 * .07; if (bioma === 'areia') l += Math.sin((y + ruido(x / 30, y / 30, 6) * 40) * .55) * .035;
      const a = x > 1 && y > 1 ? Q[i - 2 * w - 2] : q, b = x < w - 2 && y < h - 2 ? Q[i + 2 * w + 2] : q, e = x > 4 && y > 4 ? Q[i - 5 * w - 5] : q; if (b < q) l *= .5; else if (a < q) l *= 1.3; else if (a > q) l *= .58; else if (e > q) l *= .74;
      // pedrinhas e tufos soltos
      const t = acaso(x >> 2, y >> 2, 77); if (t > .994) l *= 1.16; else if (t < .005) l *= .78; D[o] = lim(p[0] * l, 0, 255); D[o + 1] = lim(p[1] * l, 0, 255); D[o + 2] = lim(p[2] * l, 0, 255); D[o + 3] = 255;
    }
    cx.putImageData(im, 0, 0); const r = { tela: c, K }; if (cache.size > 11) cache.delete(cache.keys().next().value); cache.set(chave, r); return r;
  }
  // o líquido: transparente no raso, denso no fundo, com linhas de profundidade e brilho na crista
  function pintarFluido(m, F, cor, guarda, R = 4) {
    const w = m.W * R, h = m.H * R; if (!guarda.tela || guarda.tela.width !== w) { guarda.tela = tela(w, h); guarda.im = guarda.tela.getContext('2d').createImageData(w, h); guarda.S = new Float32Array(w * h); } const D = guarda.im.data, S = guarda.S, c = cor3(cor), V = F.v; D.fill(0); S.fill(0);
    for (let q = 0; q < F.vivo.length; q++) { const X0 = q % m.cw * PEDACO, Y0 = Math.floor(q / m.cw) * PEDACO; let perto = F.vivo[q]; for (const d of [-1, 1, -m.cw, m.cw]) perto = perto || F.vivo[q + d]; if (!perto) continue; for (let y = Y0 * R; y < Math.min(h, (Y0 + PEDACO) * R); y++) for (let x = X0 * R; x < Math.min(w, (X0 + PEDACO) * R); x++) { const cel = Math.floor(x / R) + m.W * Math.floor(y / R); if (m.h[cel] >= 0) S[y * w + x] = bilinear(m, V, (x + .5) / R - .5, (y + .5) / R - .5); } }
    for (let i = w + 1; i < S.length - w - 1; i++) { const v = S[i]; if (v < .03) continue; const o = i * 4, g = S[i - 1] - S[i + 1] + S[i - w] - S[i + w], n = Math.floor(v * 2.4), linha = n !== Math.floor(S[i - 1] * 2.4) || n !== Math.floor(S[i - w] * 2.4), l = lim(1 - g * .5, .6, 1.5) * (linha ? .74 : 1) * (1 - Math.min(.3, v * .035)), a = lim(.34 + v * .3, 0, .9); D[o] = lim(c[0] * l, 0, 255); D[o + 1] = lim(c[1] * l, 0, 255); D[o + 2] = lim(c[2] * l + (linha ? 0 : 12), 0, 255); D[o + 3] = (v < .1 ? v / .1 : 1) * a * 255; }
    guarda.tela.getContext('2d').putImageData(guarda.im, 0, 0); return guarda.tela;
  }
  let ceu = null;
  function espaco() { if (ceu) return ceu; const c = tela(800, 450), x = c.getContext('2d'); x.fillStyle = '#07060f'; x.fillRect(0, 0, 800, 450); for (let i = 0; i < 26; i++) { const a = acaso(i, 1, 8) * 800, b = acaso(i, 2, 8) * 450, r = 70 + acaso(i, 3, 8) * 150, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, ['rgba(52,58,120,.26)', 'rgba(92,40,110,.22)', 'rgba(28,80,120,.2)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 800, 450); } for (let i = 0; i < 260; i++) { const r = acaso(i, 5, 9); x.fillStyle = 'rgba(' + (200 + r * 55 | 0) + ',215,255,' + (.2 + r * .7) + ')'; x.fillRect(acaso(i, 6, 9) * 800, acaso(i, 7, 9) * 450, r > .93 ? 2 : 1, r > .93 ? 2 : 1); } return ceu = c; }
  const api = { mundo, por, tirar, total, correr, contato, conta, cenario, CENARIOS, relevo, pintarFluido, espaco, bilinear, acaso, ruido, nuvem, FILME }; if (typeof module === 'object' && module.exports) module.exports = api; G.PlayerFluido = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

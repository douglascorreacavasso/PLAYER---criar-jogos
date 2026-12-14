// PLAYER · ferramentas de imagem (Claude, 02/12/2026): tirar o fundo do papel, recortar, pixelizar, deformar em poses,
// quadros intermediários e alinhar várias imagens. Tudo em canvas, sem biblioteca.
'use strict';
(function (G) {
  const novo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const ctx = c => c.getContext('2d', { willReadFrequently: true });

  function carregar(fonte) {
    return new Promise((ok, erro) => {
      const fim = url => { const im = new Image(); im.onload = () => { const c = novo(im.naturalWidth, im.naturalHeight); ctx(c).drawImage(im, 0, 0); ok(c); }; im.onerror = () => erro(new Error('não consegui abrir essa imagem')); im.src = url; };
      if (typeof fonte === 'string') fim(fonte);
      else if (fonte instanceof Blob) { const r = new FileReader(); r.onload = () => fim(r.result); r.onerror = () => erro(new Error('não consegui ler o arquivo')); r.readAsDataURL(fonte); }
      else if (fonte && fonte.getContext) ok(fonte);
      else erro(new Error('fonte de imagem inválida'));
    });
  }
  function reduzir(c, max) { const e = Math.min(1, max / Math.max(c.width, c.height)); if (e >= 1) return c; const n = novo(c.width * e, c.height * e); const x = ctx(n); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n.width, n.height); return n; }

  // cor do papel = mediana da borda; tira tudo que é parecido e está ligado à borda (o branco DENTRO do desenho fica)
  function tirarFundo(c, tol, opcoes) {
    tol = tol == null ? 48 : tol; opcoes = opcoes || {};
    const W = c.width, H = c.height, x = ctx(c), im = x.getImageData(0, 0, W, H), d = im.data;
    const borda = [];
    for (let i = 0; i < W; i += 2) { borda.push(i, 0, i, H - 1); }
    for (let j = 0; j < H; j += 2) { borda.push(0, j, W - 1, j); }
    const rs = [], gs = [], bs = [];
    for (let k = 0; k < borda.length; k += 2) { const p = (borda[k + 1] * W + borda[k]) * 4; if (d[p + 3] < 20) continue; rs.push(d[p]); gs.push(d[p + 1]); bs.push(d[p + 2]); }
    const med = a => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 255; };
    const fundo = [med(rs), med(gs), med(bs)];
    // compensa sombra da foto: o papel pode ser mais escuro num canto — usa luminância relativa
    const lumF = 0.299 * fundo[0] + 0.587 * fundo[1] + 0.114 * fundo[2];
    const parecido = p => {
      if (d[p + 3] < 20) return true;
      const dr = d[p] - fundo[0], dg = d[p + 1] - fundo[1], db = d[p + 2] - fundo[2];
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
      const sat = Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]);
      return dist < tol || (opcoes.sombra !== false && sat < 28 && lum > lumF * 0.72 && Math.abs(lum - lumF) < tol * 1.6);
    };
    const fora = new Uint8Array(W * H), fila = new Int32Array(W * H); let ini = 0, fim = 0;
    const por = (i, j) => { const q = j * W + i; if (fora[q]) return; if (!parecido(q * 4)) return; fora[q] = 1; fila[fim++] = q; };
    for (let i = 0; i < W; i++) { por(i, 0); por(i, H - 1); } for (let j = 0; j < H; j++) { por(0, j); por(W - 1, j); }
    while (ini < fim) { const q = fila[ini++], i = q % W, j = (q / W) | 0; if (i > 0) por(i - 1, j); if (i < W - 1) por(i + 1, j); if (j > 0) por(i, j - 1); if (j < H - 1) por(i, j + 1); }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let q = 0; q < W * H; q++) { if (fora[q]) { d[q * 4 + 3] = 0; continue; } const i = q % W, j = (q / W) | 0; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    // borda macia: pixel do desenho vizinho do fundo fica meio transparente
    for (let q = 0; q < W * H; q++) { if (fora[q]) continue; const i = q % W, j = (q / W) | 0; let v = 0; if (i > 0 && fora[q - 1]) v++; if (i < W - 1 && fora[q + 1]) v++; if (j > 0 && fora[q - W]) v++; if (j < H - 1 && fora[q + W]) v++; if (v >= 2) d[q * 4 + 3] = 170; }
    x.putImageData(im, 0, 0);
    if (x1 < 0) return { canvas: c, fundo, vazio: true };
    const m = 2, r = novo(x1 - x0 + 1 + 2 * m, y1 - y0 + 1 + 2 * m);
    ctx(r).drawImage(c, x0 - m, y0 - m, r.width, r.height, 0, 0, r.width, r.height);
    return { canvas: r, fundo, vazio: false, caixa: { x0, y0, x1, y1 } };
  }

  // k-médias pequeno para a paleta
  function paleta(c, k) {
    const d = ctx(c).getImageData(0, 0, c.width, c.height).data, px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [[0, 0, 0]];
    k = Math.min(k, px.length);
    let cen = Array.from({ length: k }, (_, i) => px[Math.floor((i + 0.5) * px.length / k)].slice());
    for (let it = 0; it < 8; it++) {
      const soma = cen.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < px.length; i += Math.max(1, Math.floor(px.length / 4000))) { const p = px[i]; let b = 0, bd = 1e9; cen.forEach((c2, j) => { const dd = (c2[0] - p[0]) ** 2 + (c2[1] - p[1]) ** 2 + (c2[2] - p[2]) ** 2; if (dd < bd) { bd = dd; b = j; } }); const s = soma[b]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
      cen = cen.map((c2, j) => soma[j][3] ? [soma[j][0] / soma[j][3], soma[j][1] / soma[j][3], soma[j][2] / soma[j][3]] : c2);
    }
    return cen.map(c2 => c2.map(Math.round));
  }
  function pixelizar(c, altura, nCores, contorno) {
    const h = Math.max(4, Math.min(256, altura | 0)), w = Math.max(1, Math.round(c.width * h / c.height));
    const p = novo(w, h), x = ctx(p); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data;
    const pal = nCores ? paleta(p, nCores) : null;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) { d[i + 3] = 0; continue; } d[i + 3] = 255;
      if (pal) { let b = pal[0], bd = 1e9; for (const q of pal) { const dd = (q[0] - d[i]) ** 2 + (q[1] - d[i + 1]) ** 2 + (q[2] - d[i + 2]) ** 2; if (dd < bd) { bd = dd; b = q; } } d[i] = b[0]; d[i + 1] = b[1]; d[i + 2] = b[2]; }
    }
    if (contorno) {
      const a = new Uint8Array(w * h); for (let q = 0; q < w * h; q++) a[q] = d[q * 4 + 3] ? 1 : 0;
      const cor = contorno === true ? [43, 33, 53] : contorno;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * w + i; if (a[q]) continue; if ((i > 0 && a[q - 1]) || (i < w - 1 && a[q + 1]) || (j > 0 && a[q - w]) || (j < h - 1 && a[q + w])) { d[q * 4] = cor[0]; d[q * 4 + 1] = cor[1]; d[q * 4 + 2] = cor[2]; d[q * 4 + 3] = 255; } }
    }
    x.putImageData(im, 0, 0);
    return p;
  }
  function ampliar(c, escala) { const n = novo(c.width * escala, c.height * escala), x = ctx(n); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, n.width, n.height); return n; }

  // ------------------------------------------------------------------ poses por deformação (o corpo dobra a partir dos pés)
  // pose = { agachar 0..0.6, inclinar -0.6..0.6, esticar -0.3..0.3, subir 0..0.4, balanco -1..1, largura -0.3..0.3 }
  const POSES = {
    parado: { nome: 'Parado' }, agachar: { nome: 'Agachar', agachar: 0.38, largura: 0.1 }, inclinar: { nome: 'Inclinar para frente', inclinar: 0.4 },
    tras: { nome: 'Inclinar para trás', inclinar: -0.3 }, pulo: { nome: 'Pular', esticar: 0.14, subir: 0.25, largura: -0.06 }, queda: { nome: 'Cair', esticar: -0.06, subir: 0.12, largura: 0.06 },
    andarA: { nome: 'Andar (passo A)', balanco: 0.6, inclinar: 0.08 }, andarB: { nome: 'Andar (passo B)', balanco: -0.6, inclinar: 0.08 },
  };
  const SEQUENCIAS = {
    agachar: ['parado', 'agachar', 'parado'], inclinar: ['parado', 'inclinar', 'parado'], pular: ['parado', 'agachar', 'pulo', 'queda', 'parado'],
    andar: ['andarA', 'parado', 'andarB', 'parado'], respirar: ['parado', { esticar: 0.04 }, 'parado'], acenar: ['parado', { inclinar: -0.12 }, { inclinar: 0.12 }, 'parado'],
  };
  function deformar(c, pose, margem) {
    pose = typeof pose === 'string' ? POSES[pose] || {} : (pose || {});
    const W = c.width, H = c.height, m = margem == null ? Math.ceil(H * 0.35) : margem;
    const out = novo(W + 2 * m, H + m), x = ctx(out); x.imageSmoothingEnabled = false;
    const ag = pose.agachar || 0, inc = pose.inclinar || 0, est = pose.esticar || 0, sub = pose.subir || 0, bal = pose.balanco || 0, larg = pose.largura || 0;
    const alturaNova = H * (1 - ag * 0.75) * (1 + est);
    const chao = out.height - Math.round(sub * H * 0.5);
    for (let yd = 0; yd < Math.ceil(alturaNova); yd++) {
      const u = yd / alturaNova;                     // 0 = cabeça, 1 = pés
      // agachar: as pernas (parte de baixo) encolhem mais que o tronco
      let us = u;
      if (ag > 0) { const k = 1 + ag * 1.6, a = 0.55 / (0.55 + 0.45 / k); us = u < a ? u / a * 0.55 : 0.55 + (u - a) / (1 - a) * 0.45; }
      const ys = Math.min(H - 1, Math.max(0, Math.floor(us * H)));
      const alt = 1 - u;                              // 1 = cabeça
      let dx = inc * W * 0.9 * Math.pow(alt, 1.6);     // dobra a partir dos pés
      if (bal) dx += (u > 0.6 ? bal * W * 0.08 * Math.sin((u - 0.6) / 0.4 * Math.PI) : 0);
      const escX = 1 + larg * (ag > 0 ? 1 : 1);
      const wd = W * escX, xd = m + (W - wd) / 2 + dx;
      const yDest = chao - alturaNova + yd;
      x.drawImage(c, 0, ys, W, 1, xd, yDest, wd, 1.6);
    }
    return out;
  }
  function interpolar(a, b, t) {
    a = typeof a === 'string' ? POSES[a] || {} : a; b = typeof b === 'string' ? POSES[b] || {} : b;
    const r = {}; for (const k of ['agachar', 'inclinar', 'esticar', 'subir', 'balanco', 'largura']) r[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t; return r;
  }
  const suave = t => t * t * (3 - 2 * t);
  function quadrosDaSequencia(c, seq, entre) {
    const lista = (typeof seq === 'string' ? SEQUENCIAS[seq] : seq) || ['parado'];
    const quadros = []; const m = Math.ceil(c.height * 0.35);
    for (let i = 0; i < lista.length - 1; i++) for (let k = 0; k <= entre; k++) { if (i > 0 && k === 0) continue; quadros.push(deformar(c, interpolar(lista[i], lista[i + 1], suave(k / (entre + 1))), m)); }
    if (lista.length === 1) quadros.push(deformar(c, lista[0], m));
    return quadros;
  }

  // ------------------------------------------------------------------ várias imagens: alinhar e preencher o meio
  function alinhar(canvases) {
    const H = Math.max(...canvases.map(c => c.height)), sizes = canvases.map(c => ({ w: c.width * H / c.height, h: H }));
    const W = Math.ceil(Math.max(...sizes.map(s => s.w)));
    return canvases.map((c, i) => { const n = novo(W, H); ctx(n).drawImage(c, (W - sizes[i].w) / 2, 0, sizes[i].w, H); return n; });
  }
  // quadro intermediário: mistura com deslocamento pelo centro de massa (o boneco "anda" de uma posição para a outra)
  function centro(c) { const d = ctx(c).getImageData(0, 0, c.width, c.height).data; let sx = 0, sy = 0, n = 0; for (let i = 0, p = 0; i < d.length; i += 4, p++) if (d[i + 3] > 100) { sx += p % c.width; sy += (p / c.width) | 0; n++; } return n ? { x: sx / n, y: sy / n } : { x: c.width / 2, y: c.height / 2 }; }
  function intermediarios(a, b, n) {
    const ca = centro(a), cb = centro(b), out = [];
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1), r = novo(a.width, a.height), x = ctx(r);
      const dx = (cb.x - ca.x) * t, dy = (cb.y - ca.y) * t;
      x.globalAlpha = 1 - t; x.drawImage(a, dx, dy);
      x.globalAlpha = t; x.drawImage(b, dx - (cb.x - ca.x), dy - (cb.y - ca.y));
      x.globalAlpha = 1;
      // alfa: garante que o boneco não fique "fantasma" — sobe a opacidade do miolo
      const im = x.getImageData(0, 0, r.width, r.height), d = im.data; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) d[i] = Math.min(255, d[i] * 1.6); x.putImageData(im, 0, 0);
      out.push(r);
    }
    return out;
  }
  function animacaoDeImagens(canvases, entre) {
    const al = alinhar(canvases), q = [];
    for (let i = 0; i < al.length; i++) { q.push(al[i]); if (i < al.length - 1 && entre > 0) q.push(...intermediarios(al[i], al[i + 1], entre)); }
    return q;
  }
  function mesmoTamanho(quadros) { const W = Math.max(...quadros.map(c => c.width)), H = Math.max(...quadros.map(c => c.height)); return quadros.map(c => { if (c.width === W && c.height === H) return c; const n = novo(W, H); ctx(n).drawImage(c, (W - c.width) / 2, H - c.height); return n; }); }
  function paraGif(quadros, atrasoMs, escala) {
    const qs = mesmoTamanho(quadros).map(c => escala && escala !== 1 ? ampliar(c, escala) : c);
    return G.Gif.criar(qs.map(c => ctx(c).getImageData(0, 0, c.width, c.height)), { atrasoMs });
  }
  // máscara binária (para o 3D)
  function mascara(c) { const d = ctx(c).getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0; return m; }

  G.Img = { novo, ctx, carregar, reduzir, tirarFundo, paleta, pixelizar, ampliar, deformar, interpolar, POSES, SEQUENCIAS, quadrosDaSequencia, alinhar, intermediarios, animacaoDeImagens, mesmoTamanho, paraGif, mascara, centro };
})(typeof window !== 'undefined' ? window : globalThis);

// PLAYER · gravador de GIF animado sem biblioteca (Claude, 02/12/2026). GIF89a com LZW, paleta de até 255 cores + transparente.
// Gif.criar(quadros: ImageData[], { atrasoMs, repetir }) -> Uint8Array
'use strict';
(function (G) {
  function paleta(quadros) {
    // quantização simples: 5 bits por canal, depois as 255 cores mais usadas; transparente = índice 0
    const cont = new Map();
    for (const q of quadros) { const d = q.data; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3); cont.set(k, (cont.get(k) || 0) + 1); } }
    const cores = [...cont.entries()].sort((a, b) => b[1] - a[1]).slice(0, 255).map(e => e[0]);
    const rgb = cores.map(k => [((k >> 10) & 31) << 3 | 4, ((k >> 5) & 31) << 3 | 4, (k & 31) << 3 | 4]);
    return { cores, rgb };
  }
  function indice(pal) {
    const mapa = new Map(pal.cores.map((k, i) => [k, i + 1]));
    const cache = new Map();
    return (r, g, b, a) => {
      if (a < 128) return 0;
      const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let i = mapa.get(k); if (i) return i;
      i = cache.get(k); if (i) return i;
      let melhor = 1, md = 1e9;
      pal.rgb.forEach((c, j) => { const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < md) { md = d; melhor = j + 1; } });
      cache.set(k, melhor); return melhor;
    };
  }
  function exact(quadros){
    if(!Array.isArray(quadros)||!quadros.length||quadros.length>16)throw Error('GIF: quadros inválidos');
    const W=quadros[0].width,H=quadros[0].height,cores=new Map(),rgb=[];
    if(!Number.isInteger(W)||!Number.isInteger(H)||W<1||H<1||W>512||H>512)throw Error('GIF: dimensão fora do limite');
    for(const q of quadros){
      if(q.width!==W||q.height!==H||q.data.length!==W*H*4)throw Error('GIF: quadros incompatíveis');
      for(let i=0;i<q.data.length;i+=4){const [r,g,b,a]=q.data.subarray(i,i+4);if(a!==0&&a!==255)throw Error('GIF: alpha fracionário');
        if(a===0)continue;const k=(r<<16)|(g<<8)|b;
        if(!cores.has(k)){if(rgb.length===255)throw Error('GIF exato: acima de 255 cores; exporte PNG');rgb.push([r,g,b]);cores.set(k,rgb.length);}
      }
    }
    return {rgb,idx:(r,g,b,a)=>a===0?0:cores.get((r<<16)|(g<<8)|b)};
  }
  function lzw(indices, minBits) {
    const saida = []; let cur = 0, nb = 0;
    const emitir = (code, tam) => { cur |= code << nb; nb += tam; while (nb >= 8) { saida.push(cur & 255); cur >>>= 8; nb -= 8; } };
    const CLEAR = 1 << minBits, EOI = CLEAR + 1;
    let tam = minBits + 1, prox = EOI + 1, dic = new Map();
    emitir(CLEAR, tam);
    let w = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i], chave = w * 4096 + k;
      if (dic.has(chave)) { w = dic.get(chave); continue; }
      emitir(w, tam);
      if (prox < 4096) { dic.set(chave, prox++); if (prox > (1 << tam) && tam < 12) tam++; }
      else { emitir(CLEAR, tam); dic = new Map(); tam = minBits + 1; prox = EOI + 1; }
      w = k;
    }
    emitir(w, tam); emitir(EOI, tam);
    if (nb > 0) saida.push(cur & 255);
    return saida;
  }
  function criar(quadros, op) {
    op = op || {}; const W = quadros[0].width, H = quadros[0].height;
    const pal = op.exactPalette===true?exact(quadros):paleta(quadros), idx = op.exactPalette===true?pal.idx:indice(pal);
    const b = [];
    const s = t => { for (const c of t) b.push(c.charCodeAt(0)); };
    const u16 = v => b.push(v & 255, (v >> 8) & 255);
    s('GIF89a'); u16(W); u16(H); b.push(0xF7, 0, 0); // tabela global de 256 cores
    for (let i = 0; i < 256; i++) { const c = i === 0 ? [0, 0, 0] : (pal.rgb[i - 1] || [0, 0, 0]); b.push(c[0], c[1], c[2]); }
    b.push(0x21, 0xFF, 11); s('NETSCAPE2.0'); b.push(3, 1); u16(op.repetir == null ? 0 : op.repetir); b.push(0);
    const atraso = Math.max(2, Math.round((op.atrasoMs || 100) / 10));
    for (const q of quadros) {
      b.push(0x21, 0xF9, 4, 0x09, atraso & 255, atraso >> 8, 0, 0); // descarte 2 (limpa), transparente = 0
      b.push(0x2C); u16(0); u16(0); u16(W); u16(H); b.push(0);
      const d = q.data, ind = new Array(W * H);
      for (let i = 0, p = 0; i < d.length; i += 4, p++) ind[p] = idx(d[i], d[i + 1], d[i + 2], d[i + 3]);
      b.push(8); const dados = lzw(ind, 8);
      for (let i = 0; i < dados.length; i += 255) { const pedaco = dados.slice(i, i + 255); b.push(pedaco.length, ...pedaco); }
      b.push(0);
    }
    b.push(0x3B);
    return new Uint8Array(b);
  }
  function paraDataUrl(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return 'data:image/gif;base64,' + btoa(s); }
  G.Gif = { criar, paraDataUrl };
})(typeof window !== 'undefined' ? window : globalThis);

// PLAYER · estilos de pontuação e barras (Claude, 02/12/2026). Usado pelo motor e pela vitrine de estilos.
// projeto.hud = { pontos, vida, tempo, tema, posicao }
'use strict';
(function (G) {
  const ESTILOS = {
    pontos: [
      { id: 'numero', nome: 'Número simples', dica: 'Só o total de pontos, limpo.' },
      { id: 'moedas', nome: 'Moedas com ícone', dica: 'Ícone de moeda e quantas você pegou de quantas existem.' },
      { id: 'estrelas', nome: 'Três estrelas', dica: 'Cada terço das moedas acende uma estrela.' },
      { id: 'combo', nome: 'Pontos com combo', dica: 'Mostra o multiplicador quando você pega moedas seguidas.' },
      { id: 'nenhum', nome: 'Sem pontos', dica: 'Para jogos de explorar.' },
    ],
    vida: [
      { id: 'coracoes', nome: 'Corações', dica: 'Um coração por vida.' },
      { id: 'barra', nome: 'Barra contínua', dica: 'Barra arredondada que desce devagar.' },
      { id: 'segmentos', nome: 'Barra em gomos', dica: 'Um gomo por vida, como pilha.' },
      { id: 'anel', nome: 'Anel', dica: 'Círculo que vai se fechando.' },
      { id: 'numero', nome: 'Número', dica: '“Vidas: 3”.' },
      { id: 'nenhum', nome: 'Sem vida', dica: 'Para jogos sem dano.' },
    ],
    tempo: [
      { id: 'nenhum', nome: 'Sem tempo', dica: '' },
      { id: 'relogio', nome: 'Relógio', dica: 'Segundos que passaram (ou que faltam, se houver limite).' },
      { id: 'barra', nome: 'Barra de tempo', dica: 'Barra que esvazia até o limite.' },
    ],
    tema: [
      { id: 'suave', nome: 'Suave', dica: 'Fundo escuro translúcido, letras claras.' },
      { id: 'papel', nome: 'Papel', dica: 'Cartões cor de papel.' },
      { id: 'pixel', nome: 'Pixel', dica: 'Letra quadrada, cantos retos.' },
    ],
  };
  const TEMAS = {
    suave: { fundo: 'rgba(20,18,32,.55)', texto: '#f4ead2', fonte: '600 15px Segoe UI, sans-serif', raio: 10 },
    papel: { fundo: 'rgba(244,234,210,.92)', texto: '#3a2e28', fonte: '600 15px Georgia, serif', raio: 6 },
    pixel: { fundo: 'rgba(16,16,24,.8)', texto: '#e9f0d0', fonte: 'bold 15px Consolas, monospace', raio: 0 },
  };
  const vidaSuave = new WeakMap();

  function caixa(cx, x, y, w, h, tema) {
    cx.fillStyle = tema.fundo; cx.beginPath();
    if (cx.roundRect && tema.raio) cx.roundRect(x, y, w, h, tema.raio); else cx.rect(x, y, w, h); cx.fill();
  }
  function estrela(cx, x, y, r, cheia) {
    cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    cx.closePath(); cx.fillStyle = cheia ? '#efcb68' : 'rgba(255,255,255,.18)'; cx.fill();
  }

  function desenhar(cx, W, H, st, hud, regras) {
    const tema = TEMAS[hud.tema] || TEMAS.suave;
    cx.save(); cx.font = tema.fonte; cx.textBaseline = 'middle';
    const topo = hud.posicao !== 'baixo'; const y = topo ? 10 : H - 44; let x = 10;
    const vmax = Math.max(1, (regras && regras.vidas) || 3);
    // vida
    const ev = hud.vida || 'coracoes';
    if (ev !== 'nenhum') {
      if (ev === 'coracoes') { const n = Math.max(0, st.vidas); const w = 14 + Math.max(n, 1) * 24; caixa(cx, x, y, w, 34, tema); for (let i = 0; i < n; i++) G.Motor.coracao(cx, x + 19 + i * 24, y + 17, 8, '#ef8fa6'); x += w + 8; }
      else if (ev === 'barra' || ev === 'segmentos') {
        const w = 160; caixa(cx, x, y, w, 34, tema);
        const alvo = Math.max(0, st.vidas) / vmax; let s = vidaSuave.get(st); if (s == null) s = alvo; s += (alvo - s) * 0.08; vidaSuave.set(st, s);
        cx.fillStyle = 'rgba(255,255,255,.12)'; cx.fillRect(x + 10, y + 11, w - 20, 12);
        if (ev === 'barra') { const gr = cx.createLinearGradient(x + 10, 0, x + w - 10, 0); gr.addColorStop(0, '#e79a9a'); gr.addColorStop(1, '#9fd3b4'); cx.fillStyle = gr; cx.fillRect(x + 10, y + 11, (w - 20) * Math.min(1, s), 12); }
        else { const gw = (w - 20) / vmax; for (let i = 0; i < Math.min(st.vidas, vmax + 2); i++) { cx.fillStyle = '#9fd3b4'; cx.fillRect(x + 10 + i * gw + 1, y + 11, gw - 2, 12); } }
        x += w + 8;
      } else if (ev === 'anel') {
        caixa(cx, x, y, 44, 34, tema); const f = Math.max(0, st.vidas) / vmax;
        cx.lineWidth = 5; cx.strokeStyle = 'rgba(255,255,255,.15)'; cx.beginPath(); cx.arc(x + 22, y + 17, 11, 0, 7); cx.stroke();
        cx.strokeStyle = '#9fd3b4'; cx.beginPath(); cx.arc(x + 22, y + 17, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, f)); cx.stroke(); x += 52;
      } else { const t = 'Vidas: ' + st.vidas; const w = cx.measureText(t).width + 20; caixa(cx, x, y, w, 34, tema); cx.fillStyle = tema.texto; cx.fillText(t, x + 10, y + 17); x += w + 8; }
    }
    // pontos
    const ep = hud.pontos || 'moedas';
    if (ep !== 'nenhum') {
      let t = '';
      if (ep === 'numero') t = String(st.pontos).padStart(5, '0');
      if (ep === 'combo') t = st.pontos + (st.combo > 1 ? '  ×' + st.combo : '');
      if (ep === 'moedas') t = st.moedas + ' / ' + st.totalMoedas;
      if (ep === 'estrelas') { const w = 92; caixa(cx, x, y, w, 34, tema); const f = st.totalMoedas ? st.moedas / st.totalMoedas : 0; for (let i = 0; i < 3; i++) estrela(cx, x + 18 + i * 28, y + 17, 10, f >= (i + 1) / 3 - 1e-9); x += w + 8; }
      else {
        const icone = ep === 'moedas' ? 22 : 0; const w = cx.measureText(t).width + 20 + icone; caixa(cx, x, y, w, 34, tema);
        if (icone) { cx.fillStyle = '#efcb68'; cx.beginPath(); cx.arc(x + 18, y + 17, 8, 0, 7); cx.fill(); }
        cx.fillStyle = tema.texto; cx.fillText(t, x + 10 + icone, y + 17); x += w + 8;
      }
    }
    // tempo
    const et = hud.tempo || 'nenhum';
    if (et !== 'nenhum') {
      const lim = regras && regras.tempo;
      if (et === 'relogio' || !lim) { const s = lim ? Math.max(0, lim - st.t) : st.t; const t = '⏱ ' + s.toFixed(0) + ' s'; const w = cx.measureText(t).width + 20; caixa(cx, W - w - 10, y, w, 34, tema); cx.fillStyle = tema.texto; cx.fillText(t, W - w, y + 17); }
      else { const w = 160; caixa(cx, W - w - 10, y, w, 34, tema); cx.fillStyle = 'rgba(255,255,255,.12)'; cx.fillRect(W - w, y + 11, w - 20, 12); cx.fillStyle = '#a9c4e8'; cx.fillRect(W - w, y + 11, (w - 20) * Math.max(0, 1 - st.t / lim), 12); }
    }
    if (st.chaves > 0) { const t = 'chaves ' + st.chaves; const w = cx.measureText(t).width + 20; caixa(cx, x, y, w, 34, tema); cx.fillStyle = tema.texto; cx.fillText(t, x + 10, y + 17); }
    cx.restore();
  }

  G.Hud = { ESTILOS, TEMAS, desenhar };
})(typeof window !== 'undefined' ? window : globalThis);

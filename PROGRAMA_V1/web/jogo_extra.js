// PLAYER · peças de jogo usadas pelo motor 2D e pelo jogo exportado: camadas de fundo, partículas, animação do herói e mapa do jogo.
'use strict';
(function (G) {
  // ------------------------------------------------------------------ camadas de fundo (cada uma anda numa velocidade)
  const DESENHOS = {
    estrelas: { nome: 'Estrelas', cor: '#ffffff', vel: 0.05 }, nuvens: { nome: 'Nuvens', cor: '#dfe8f5', vel: 0.15 }, montanhas: { nome: 'Montanhas', cor: '#3d4a70', vel: 0.25 },
    predios: { nome: 'Prédios', cor: '#1d2138', vel: 0.35 }, arvores: { nome: 'Árvores', cor: '#24513f', vel: 0.5 }, ondas: { nome: 'Ondas', cor: '#2f6f94', vel: 0.4 },
  };
  const acaso = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function camada(tipo) { const d = DESENHOS[tipo] || DESENHOS.montanhas; return { tipo: DESENHOS[tipo] ? tipo : 'montanhas', cor: d.cor, vel: d.vel, alt: 0.4, visivel: true }; }
  function desenharCamadas(cx, camadas, W, H, camX, t) {
    for (const c of camadas) {
      if (c.visivel === false || !DESENHOS[c.tipo]) continue;
      const passo = { estrelas: 47, nuvens: 260, montanhas: 210, predios: 74, arvores: 88, ondas: 90 }[c.tipo], des = camX * (+c.vel || 0) + (c.tipo === 'nuvens' ? t * 6 : 0);
      const base = H, alto = H * Math.max(0.05, Math.min(1, +c.alt || 0.4)), i0 = Math.floor(des / passo) - 1, i1 = Math.ceil((des + W) / passo) + 1;
      cx.save(); cx.fillStyle = c.cor; cx.globalAlpha = c.tipo === 'nuvens' ? 0.35 : c.tipo === 'estrelas' ? 0.8 : 1;
      for (let i = i0; i <= i1; i++) {
        const x = i * passo - des, r = acaso(i), r2 = acaso(i + 500);
        cx.beginPath();
        if (c.tipo === 'estrelas') { cx.arc(x + r * 40, r2 * H * 0.8, 0.8 + r * 1.4, 0, 7); }
        else if (c.tipo === 'nuvens') { const y = 20 + r * alto * 0.7; for (const [dx, dy, q] of [[0, 0, 22], [24, -8, 28], [54, 0, 20]]) { cx.moveTo(x + dx + q, y + dy + 20); cx.arc(x + dx, y + dy + 20, q, 0, 7); } }
        else if (c.tipo === 'montanhas') { cx.moveTo(x - 150, base); cx.lineTo(x + 20, base - alto * (0.6 + r * 0.4)); cx.lineTo(x + 190, base); }
        else if (c.tipo === 'predios') { cx.rect(x, base - alto * (0.4 + r * 0.6), 62 + r2 * 10, alto); }
        else if (c.tipo === 'arvores') { const a = alto * (0.5 + r * 0.5); cx.rect(x + 34, base - a * 0.4, 8, a * 0.4); cx.moveTo(x, base - a * 0.3); cx.lineTo(x + 38, base - a); cx.lineTo(x + 76, base - a * 0.3); }
        else { cx.ellipse(x, base - alto * 0.35 + Math.sin(t * 1.5 + i) * 4, 62, 26, 0, 0, 7); cx.rect(x - 50, base - alto * 0.35, 110, alto); }
        cx.fill();
        if (c.tipo === 'predios') { cx.fillStyle = 'rgba(255,226,140,.5)'; for (let k = 0; k < 6; k++) if (acaso(i * 9 + k) > 0.45) cx.fillRect(x + 10 + (k % 2) * 26, base - alto * (0.34 + r * 0.6) + Math.floor(k / 2) * 24, 9, 11); cx.fillStyle = c.cor; }
      }
      cx.restore();
    }
  }

  // ------------------------------------------------------------------ partículas
  const EFEITO_PADRAO = { cor: '#ffd76b', cor2: '#ff8a5c', n: 14, forca: 200, abre: 360, grav: 500, tam: 5, vida: 0.7, forma: 'circulo' };
  const lim = (v, a, b, p) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : p; };
  function soltar(c, x, y) {
    c = Object.assign({}, EFEITO_PADRAO, c); const l = [], n = Math.round(lim(c.n, 0, 80, 14)), vida = lim(c.vida, 0.1, 4, 0.7);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * lim(c.abre, 0, 360, 360) * Math.PI / 180, f = lim(c.forca, 0, 900, 200) * (0.4 + Math.random() * 0.6);
      l.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, v: vida, total: vida, cor: Math.random() < 0.5 ? c.cor : c.cor2, tam: lim(c.tam, 1, 40, 5), forma: c.forma, grav: lim(c.grav, -1500, 2500, 500) });
    }
    return l;
  }
  function pintar(cx, p) {
    const f = Math.max(0, p.v / p.total), r = p.tam * (0.3 + 0.7 * f); cx.globalAlpha = f; cx.fillStyle = p.cor; cx.beginPath();
    if (p.forma === 'quadrado') cx.rect(p.x - r, p.y - r, r * 2, r * 2);
    else if (p.forma === 'estrela') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r * 1.3; cx.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); }
    else cx.arc(p.x, p.y, r, 0, 7);
    cx.fill();
  }

  // ------------------------------------------------------------------ animação por quadros-chave: { dur, chaves: [{ t, larg, altura, giro, alt }] }
  const REPOUSO = { larg: 1, altura: 1, giro: 0, alt: 0 };
  function valor(an, t) {
    const ch = (an && an.chaves || []).slice().sort((a, b) => a.t - b.t); if (!ch.length) return Object.assign({}, REPOUSO);
    const dur = Math.max(0.1, +an.dur || 1), q = t % dur; let a = ch[ch.length - 1], b = ch[0], ta = a.t - dur, tb = b.t;
    for (let i = 0; i < ch.length; i++) if (ch[i].t <= q) { a = ch[i]; ta = a.t; b = ch[i + 1] || ch[0]; tb = ch[i + 1] ? b.t : b.t + dur; }
    let k = tb > ta ? (q - ta) / (tb - ta) : 0; k = k * k * (3 - 2 * k);
    const r = {}; for (const n in REPOUSO) { const va = a[n] === undefined ? REPOUSO[n] : +a[n], vb = b[n] === undefined ? REPOUSO[n] : +b[n]; r[n] = va + (vb - va) * k; }
    return r;
  }

  // ------------------------------------------------------------------ mapa do jogo: telas ligadas por setas
  const TIPOS = { inicio: 'Tela inicial', historia: 'Tela de história', fase: 'Fase', fim: 'Tela final', derrota: 'Tela de derrota' };
  function mapaPadrao(p) {
    const telas = [{ id: 'inicio', tipo: 'inicio', titulo: p.nome || 'Meu jogo', texto: 'Aperte Enter para começar', x: 40, y: 150 }], ligacoes = []; let antes = 'inicio', quando = 'seguir';
    (p.fases || []).forEach((f, i) => { const id = 'fase' + (i + 1); telas.push({ id, tipo: 'fase', fase: i, titulo: f.nome || 'Fase ' + (i + 1), texto: '', x: 250 + i * 210, y: 150 }); ligacoes.push({ de: antes, quando, para: id }, { de: id, quando: 'perder', para: 'derrota' }); antes = id; quando = 'vencer'; });
    const n = (p.fases || []).length;
    telas.push({ id: 'fim', tipo: 'fim', titulo: 'Fim', texto: 'Você terminou o jogo!', x: 250 + n * 210, y: 150 }, { id: 'derrota', tipo: 'derrota', titulo: 'Tente de novo', texto: 'Aperte Enter para voltar', x: 250 + Math.max(0, n - 1) * 105, y: 330 });
    ligacoes.push({ de: antes, quando, para: 'fim' }, { de: 'derrota', quando: 'seguir', para: 'inicio' });
    return { telas, ligacoes };
  }
  function conferirMapa(p, m) {
    m = m || p.mapaJogo; const erros = [], ids = new Set((m && m.telas || []).map(t => t.id)); if (!ids.size) return ['O mapa não tem nenhuma tela.'];
    const ini = m.telas.filter(t => t.tipo === 'inicio'); if (ini.length !== 1) erros.push('O mapa precisa de uma tela inicial, e só uma.');
    for (const t of m.telas) if (t.tipo === 'fase' && !(p.fases && p.fases[t.fase])) erros.push('A tela “' + t.titulo + '” aponta para uma fase que não existe.');
    for (const l of m.ligacoes) if (!ids.has(l.de) || !ids.has(l.para)) erros.push('Há uma seta solta.');
    if (ini.length === 1) {
      const vistos = new Set([ini[0].id]), fila = [ini[0].id]; while (fila.length) { const a = fila.shift(); for (const l of m.ligacoes) if (l.de === a && !vistos.has(l.para)) { vistos.add(l.para); fila.push(l.para); } }
      for (const t of m.telas) if (!vistos.has(t.id)) erros.push('Ninguém chega na tela “' + t.titulo + '”.');
      if (!m.telas.some(t => t.tipo === 'fim' && vistos.has(t.id))) erros.push('Não há caminho até uma tela final.');
    }
    return erros;
  }
  function quebrar(cx, texto, larg) { const ls = []; for (const par of String(texto || '').split('\n')) { let l = ''; for (const w of par.split(' ')) { const q = l ? l + ' ' + w : w; if (cx.measureText(q).width > larg && l) { ls.push(l); l = w; } else l = q; } ls.push(l); } return ls; }
  function pintarTela(cx, W, H, tela, fase, t, dica) {
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, tela.cor || fase && fase.fundo || '#1c2238'); g.addColorStop(1, fase && fase.fundo2 || '#3b3550'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    if (fase && fase.camadas) desenharCamadas(cx, fase.camadas, W, H, t * 40, t);
    cx.fillStyle = 'rgba(10,12,24,.5)'; cx.fillRect(0, 0, W, H); cx.textAlign = 'center'; cx.fillStyle = '#fff';
    const tam = tela.tipo === 'historia' ? 30 : 52; cx.font = '700 ' + tam + 'px Segoe UI, sans-serif'; const tl = quebrar(cx, tela.titulo, W - 140);
    cx.font = '22px Segoe UI, sans-serif'; const ls = quebrar(cx, tela.texto, W - 240); let y = H / 2 - (tl.length * tam * 1.15 + ls.length * 32) / 2 + tam * 0.6;
    cx.font = '700 ' + tam + 'px Segoe UI, sans-serif'; for (const l of tl) { cx.fillText(l, W / 2, y); y += tam * 1.15; }
    cx.fillStyle = '#e4e9f7'; cx.font = '22px Segoe UI, sans-serif'; for (const l of ls) { cx.fillText(l, W / 2, y); y += 32; }
    if (dica) { cx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3; cx.font = '16px Segoe UI, sans-serif'; cx.fillText('Enter ou clique para continuar', W / 2, H - 36); }
    cx.globalAlpha = 1; cx.textAlign = 'left';
  }
  // Joga o mapa inteiro. Devolve um objeto com a mesma cara do motor (iniciar, parar, estado, pressionar, projeto).
  function jogar(canvas, p, op) {
    const m = p.mapaJogo || mapaPadrao(p), erros = conferirMapa(p, m); if (erros.length) throw Error(erros[0]);
    let tela = m.telas.find(t => t.tipo === 'inicio'), jogo = null, raf = 0, vivo = false, t0 = 0, visitas = [], pontos = 0;
    const pausa = { pausa: false }, cx = op.headless ? null : canvas.getContext('2d');
    const sair = quando => { const l = m.ligacoes.find(x => x.de === tela.id && x.quando === quando); if (l) entrar(m.telas.find(t => t.id === l.para)); else if (jogo || tela.tipo === 'fim') { /* fica na tela */ } };
    function parado() { if (jogo) { jogo.parar(); jogo = null; } cancelAnimationFrame(raf); }
    function entrar(t) {
      if (!op.headless) parado(); jogo = null; tela = t; visitas.push(t.id); if (op.aoTrocar) op.aoTrocar(t);
      if (t.tipo === 'fase') {
        const q = JSON.parse(JSON.stringify(p)); q.faseAtual = t.fase;
        jogo = G.Motor.criar(canvas, q, { roteiro: G.BlocosRun ? G.BlocosRun.compilar(q.blocos || []) : null, headless: op.headless, semCartaz: true, aoFim: r => { if (!vivo) return; pontos += r.pontos; if (op.aoFase) op.aoFase(r, t); sair(r.venceu ? 'vencer' : 'perder'); } });
        jogo.iniciar(); if (canvas && canvas.focus) canvas.focus(); return;
      }
      if (t.tipo === 'fim' && op.aoFim) op.aoFim({ venceu: true, motivo: 'terminou o jogo', t: 0, pontos, moedas: 0 });
      if (!cx) return; t0 = performance.now(); const l = m.ligacoes.find(x => x.de === t.id && x.quando === 'seguir'), fase = p.fases[t.fase || 0] || p.fases[0];
      const laco = agora => { if (!vivo) return; pintarTela(cx, canvas.width, canvas.height, t, fase, (agora - t0) / 1000, !!l); raf = requestAnimationFrame(laco); }; raf = requestAnimationFrame(laco);
    }
    const seguir = () => { if (vivo && !jogo) sair('seguir'); };
    const kd = e => { if ((e.code === 'Enter' || e.code === 'Space') && !jogo) { e.preventDefault(); seguir(); } };
    return {
      get estado() { return jogo ? jogo.estado : pausa; }, get tela() { return tela; }, get jogo() { return jogo; }, visitas, projeto: p, seguir,
      iniciar() { if (vivo) return; vivo = true; if (!op.headless) { addEventListener('keydown', kd); canvas.addEventListener('click', seguir); } entrar(tela); },
      parar() { vivo = false; if (!op.headless) { parado(); removeEventListener('keydown', kd); canvas.removeEventListener('click', seguir); } },
      pressionar(k, on) { if (jogo) jogo.pressionar(k, on); else if (on && k === 'pulo') seguir(); },
    };
  }

  G.PlayerCamadas = { DESENHOS, camada, desenhar: desenharCamadas };
  G.PlayerParticulas = { EFEITO_PADRAO, soltar, pintar };
  G.PlayerAnimacao = { REPOUSO, valor };
  G.PlayerFluxo = { TIPOS, mapaPadrao, conferir: conferirMapa, pintarTela, jogar };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = { Camadas: globalThis.PlayerCamadas, Particulas: globalThis.PlayerParticulas, Animacao: globalThis.PlayerAnimacao, Fluxo: globalThis.PlayerFluxo };

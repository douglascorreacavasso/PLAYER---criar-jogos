// PLAYER · peças de jogo usadas pelo motor 2D e pelo jogo exportado: camadas de fundo, partículas, animação do herói e mapa do jogo.
'use strict';
(function (G) {
  // ------------------------------------------------------------------ camadas de fundo (cada uma anda numa velocidade)
  const DESENHOS = {
    estrelas: { nome: 'Estrelas', cor: '#ffffff', vel: 0.05 }, nuvens: { nome: 'Nuvens', cor: '#dfe8f5', vel: 0.15 }, montanhas: { nome: 'Montanhas', cor: '#3d4a70', vel: 0.25 },
    predios: { nome: 'Prédios', cor: '#1d2138', vel: 0.35 }, arvores: { nome: 'Árvores', cor: '#24513f', vel: 0.5 }, ondas: { nome: 'Ondas', cor: '#2f6f94', vel: 0.4 },
    imagem: { nome: 'Desenho seu', cor: '#ffffff', vel: 0.2, doEstudio: true },
  };
  const acaso = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function camada(tipo) { const d = DESENHOS[tipo] || DESENHOS.montanhas; return { tipo: DESENHOS[tipo] ? tipo : 'montanhas', cor: d.cor, vel: d.vel, alt: 0.4, visivel: true }; }
  // cenário desenhado no estúdio: a imagem ocupa a altura da tela e se repete para os lados, espelhada, para não aparecer emenda
  const fundos = new Map();
  function pintarFundo(cx, c, W, H, camX) {
    if (typeof c.img !== 'string' || !c.img.startsWith('data:image/') || typeof Image === 'undefined') return;
    let im = fundos.get(c.img); if (!im) { if (fundos.size > 24) fundos.clear(); im = new Image(); im.src = c.img; fundos.set(c.img, im); } if (!im.complete || !im.naturalWidth) return;
    const w = im.naturalWidth * H / im.naturalHeight, des = camX * (+c.vel || 0); for (let i = Math.floor(des / w); i * w - des < W; i++) { const x = i * w - des; cx.save(); if (i % 2) { cx.translate(x + w, 0); cx.scale(-1, 1); cx.drawImage(im, 0, 0, w + 1, H); } else cx.drawImage(im, x, 0, w + 1, H); cx.restore(); }
  }
  function desenharCamadas(cx, camadas, W, H, camX, t) {
    for (const c of camadas) {
      if (c.visivel === false || !DESENHOS[c.tipo]) continue;
      if (c.tipo === 'imagem') { pintarFundo(cx, c, W, H, camX); continue; }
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
      l.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, v: vida, total: vida, cor: Math.random() < 0.5 ? c.cor : c.cor2, tam: lim(c.tam, 1, 40, 5), forma: c.forma, grav: lim(c.grav, -1500, 2500, 500), ...(c.forma === 'filme' ? { filme: c.filme, quadros: c.quadros } : {}) });
    }
    return l;
  }
  // efeito em quadros (mesa Elementos): a imagem é uma tira, e a vida da partícula escolhe o quadro
  const TIRAS = new Map();
  function tiraDe(u) { if (typeof Image === 'undefined' || !/^data:image\/png;base64,/.test(u || '')) return null; let i = TIRAS.get(u); if (!i) { if (TIRAS.size > 60) TIRAS.clear(); i = new Image(); i.src = u; TIRAS.set(u, i); } return i.complete && i.naturalWidth ? i : null; }
  function filme(cx, o, x, y, lado, f) { const i = tiraDe(o.filme); if (!i) return; const n = Math.round(lim(o.quadros, 1, 32, 8)), k = Math.min(n - 1, Math.floor(lim(f, 0, 1, 0) * n)), L = i.naturalWidth / n, s = cx.imageSmoothingEnabled; cx.imageSmoothingEnabled = !o.nitido; cx.drawImage(i, k * L, 0, L, i.naturalHeight, x, y, lado, lado); cx.imageSmoothingEnabled = s; }
  function filmes(cx, lista, T, t) { for (const o of lista || []) { const c = lim(o.c, 1, 20, 3) * T; filme(cx, o, o.x * T + T / 2 - c / 2, (o.y + 1) * T - c, c, (t / lim(o.dur, .2, 10, 1.2)) % 1); } }
  function pintar(cx, p) {
    if (p.forma === 'filme') { const l = p.tam * 3.2; cx.globalAlpha = 1; filme(cx, p, p.x - l / 2, p.y - l * .6, l, 1 - p.v / p.total); return; }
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
  G.PlayerParticulas = { EFEITO_PADRAO, soltar, pintar, filmes };
  G.PlayerAnimacao = { REPOUSO, valor };
  G.PlayerFluxo = { TIPOS, mapaPadrao, conferir: conferirMapa, pintarTela, jogar };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = { Camadas: globalThis.PlayerCamadas, Particulas: globalThis.PlayerParticulas, Animacao: globalThis.PlayerAnimacao, Fluxo: globalThis.PlayerFluxo };

// Desenhos prontos de personagens: o que a história chama de "cachorros" ou "pinguim" aparece assim no jogo, sem precisar desenhar.
(function (G) {
  // corpo: 'quatro' anda em quatro patas, 'pe' é bicho em pé, 'gente' é pessoa ou robô, os outros têm desenho próprio
  const TIPOS = {
    gato: { nome: 'Gato', corpo: 'gato', cor: '#e8b07a' }, cachorro: { nome: 'Cachorro', corpo: 'quatro', cor: '#b98a5e', orelha: 'caida', rabo: 'alto', palavras: ['cao', 'cães', 'caes', 'cadela'] },
    lobo: { nome: 'Lobo', corpo: 'quatro', cor: '#8b93a3', orelha: 'ponta', rabo: 'cheio' }, raposa: { nome: 'Raposa', corpo: 'quatro', cor: '#e0813f', orelha: 'ponta', rabo: 'cheio' },
    rato: { nome: 'Rato', corpo: 'quatro', cor: '#a9a3ad', orelha: 'redonda', rabo: 'fino', palavras: ['ratazana'] }, urso: { nome: 'Urso', corpo: 'quatro', cor: '#8a6248', orelha: 'redonda', rabo: '', palavras: ['ursa'] },
    leao: { nome: 'Leão', corpo: 'quatro', cor: '#e3b35c', orelha: 'redonda', rabo: 'fino', juba: 1, palavras: ['leão', 'leões', 'leoes', 'leoa', 'tigre'] },
    coelho: { nome: 'Coelho', corpo: 'pe', cor: '#efe9e4', orelha: 'longa', palavras: ['coelha', 'lebre'] }, pinguim: { nome: 'Pinguim', corpo: 'pe', cor: '#3b4358', barriga: '#f4f1ea', bico: 1, palavras: ['pinguins'] },
    sapo: { nome: 'Sapo', corpo: 'pe', cor: '#77b85f', olhoAlto: 1, palavras: ['sapa', 'ra', 'rã'] }, passaro: { nome: 'Pássaro', corpo: 'voa', cor: '#6fa8dc', bico: 1, palavras: ['pássaro', 'coruja', 'corvo', 'gaviao', 'gavião', 'aguia', 'águia'] },
    morcego: { nome: 'Morcego', corpo: 'voa', cor: '#6d5a8c' }, abelha: { nome: 'Abelha', corpo: 'voa', cor: '#f0c23c', listras: 1, palavras: ['vespa'] },
    aranha: { nome: 'Aranha', corpo: 'aranha', cor: '#5a4a5e' }, cobra: { nome: 'Cobra', corpo: 'cobra', cor: '#6aa84f', palavras: ['serpente'] },
    dragao: { nome: 'Dragão', corpo: 'quatro', cor: '#5fa36a', orelha: 'chifre', rabo: 'cheio', asa: 1, palavras: ['dragão', 'dragões', 'dragoes', 'dinossauro'] },
    fantasma: { nome: 'Fantasma', corpo: 'fantasma', cor: '#e8ecff', palavras: ['espirito', 'espírito', 'sombra', 'assombracao', 'assombração'] },
    robo: { nome: 'Robô', corpo: 'gente', cor: '#9db4c8', chapeu: 'antena', lata: 1, palavras: ['robô', 'androide', 'maquina', 'máquina'] }, alien: { nome: 'Alienígena', corpo: 'gente', cor: '#7bc67b', chapeu: 'antenas', pele: '#8fd98f', palavras: ['alienigena', 'alienígena', 'et', 'marciano', 'invasor', 'invasores'] },
    zumbi: { nome: 'Zumbi', corpo: 'gente', cor: '#6b7d5a', pele: '#a5bd8e', palavras: ['morto-vivo', 'monstro'] }, menino: { nome: 'Menino', corpo: 'gente', cor: '#4f8fd0', palavras: ['garoto', 'rapaz', 'homem', 'heroi', 'herói'] },
    menina: { nome: 'Menina', corpo: 'gente', cor: '#e07a9a', cabelo: 'longo', palavras: ['garota', 'moca', 'moça', 'mulher', 'heroina', 'heroína'] }, princesa: { nome: 'Princesa', corpo: 'gente', cor: '#e59ac8', cabelo: 'longo', saia: 1, chapeu: 'coroa', palavras: ['rainha'] },
    cavaleiro: { nome: 'Cavaleiro', corpo: 'gente', cor: '#9aa3b5', chapeu: 'elmo', palavras: ['guerreiro', 'soldado', 'guarda', 'guardiao', 'guardião', 'guardiões', 'guardioes'] }, ninja: { nome: 'Ninja', corpo: 'gente', cor: '#34343f', chapeu: 'mascara', palavras: ['ladrao', 'ladrão', 'ladrões', 'ladroes', 'bandido'] },
    bruxa: { nome: 'Bruxa', corpo: 'gente', cor: '#5e4a80', cabelo: 'longo', saia: 1, chapeu: 'cone', palavras: ['bruxo', 'mago', 'feiticeiro', 'feiticeira'] }, pirata: { nome: 'Pirata', corpo: 'gente', cor: '#a5453f', chapeu: 'pirata' },
    astronauta: { nome: 'Astronauta', corpo: 'gente', cor: '#e8ecf2', chapeu: 'capacete' },
  };
  // singular, plural e feminino simples; devolve '' quando não há desenho para a palavra
  function tipoDe(palavra) {
    const ps = String(palavra || '').toLowerCase().split(/[^a-zà-ú-]+/).filter(Boolean), nomes = Object.keys(TIPOS).flatMap(id => [id, ...(TIPOS[id].palavras || [])].map(b => [id, b]));
    for (const p of ps) {
      const certo = nomes.find(([, b]) => p === b || p === b + 's' || p === b + 'es'); if (certo) return certo[0];
      const genero = nomes.find(([, b]) => b.length > 3 && /[oa]$/.test(b) && /[oa]s?$/.test(p) && p.replace(/[oa]s?$/, '') === b.slice(0, -1)); if (genero) return genero[0];
    }
    return '';
  }
  const escura = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function desenhar(cx, palavra, x, y, w, h, dir, pose, t, corPedida) {
    const id = tipoDe(palavra), d = TIPOS[id]; if (!d || d.corpo === 'gato' && !G.Motor) return false;
    if (d.corpo === 'gato') { G.Motor.desenharGato(cx, x, y, w, h, dir, pose, t, corPedida || d.cor); return true; }
    const cor = /^#[0-9a-f]{6}$/i.test(corPedida || '') ? corPedida : d.cor, esc = escura(cor, 0.68), traco = '#2b2135', passo = pose === 'andar' ? Math.sin(t * 13) : 0, dor = pose === 'dano';
    cx.save(); cx.translate(x + w / 2, y + h); cx.scale(dir < 0 ? -1 : 1, 1);
    if (pose === 'agachar') cx.scale(1.12, 0.7); else if (pose === 'pulo') cx.scale(0.93, 1.07);
    cx.lineWidth = Math.max(1, w * 0.045); cx.lineJoin = cx.lineCap = 'round';
    const el = (ex, ey, rx, ry, c, semTraco) => { cx.beginPath(); cx.ellipse(ex * w, -ey * h, rx * w, ry * h, 0, 0, 7); cx.fillStyle = c; cx.fill(); if (!semTraco) { cx.strokeStyle = traco; cx.stroke(); } };
    const poli = (pts, c, semTraco) => { cx.beginPath(); pts.forEach(([a, b], i) => cx[i ? 'lineTo' : 'moveTo'](a * w, -b * h)); cx.closePath(); cx.fillStyle = c; cx.fill(); if (!semTraco) { cx.strokeStyle = traco; cx.stroke(); } };
    const risco = (pts, c, l) => { cx.save(); cx.beginPath(); cx.moveTo(pts[0][0] * w, -pts[0][1] * h); cx.quadraticCurveTo(pts[1][0] * w, -pts[1][1] * h, pts[2][0] * w, -pts[2][1] * h); cx.lineWidth = l * w; cx.strokeStyle = c; cx.stroke(); cx.restore(); };
    const olho = (ex, ey, r) => { if (dor) risco([[ex - r, ey], [ex, ey], [ex + r, ey]], traco, 0.05); else { el(ex, ey, r, r, '#fff', 1); el(ex + r * 0.3, ey, r * 0.55, r * 0.6, traco, 1); } };
    if (d.corpo === 'quatro') {
      const bal = Math.sin(t * 9) * 0.04;
      if (d.rabo) risco([[-0.36, 0.42], [-0.55, 0.5], [-0.52, 0.78 + bal]], esc, d.rabo === 'fino' ? 0.05 : d.rabo === 'cheio' ? 0.17 : 0.1);
      for (const [px, s, c] of [[-0.28, 1, esc], [0.2, -1, esc], [-0.16, -1, cor], [0.3, 1, cor]]) risco([[px, 0.28], [px + passo * s * 0.04, 0.15], [px + passo * s * 0.1, 0.05]], c, 0.12);
      if (d.asa) poli([[-0.05, 0.55], [-0.35, 0.98 + bal * 2], [-0.3, 0.72], [-0.12, 0.86 + bal], [0.08, 0.58]], esc);
      el(-0.04, 0.38, 0.38, 0.2, cor); if (d.juba) el(0.26, 0.64, 0.29, 0.31, '#a5642f');
      if (d.orelha === 'ponta' || d.orelha === 'chifre') { const c = d.orelha === 'chifre' ? '#f3e6c4' : cor; poli([[0.1, 0.78], [0.12, 1], [0.24, 0.84]], c); poli([[0.28, 0.84], [0.36, 1], [0.42, 0.78]], c); }
      if (d.orelha === 'redonda') { el(0.12, 0.86, 0.09, 0.09, esc); el(0.38, 0.86, 0.09, 0.09, esc); }
      el(0.26, 0.64, 0.23, 0.22, cor); el(0.44, 0.57, 0.12, 0.1, escura(cor, 0.88)); el(0.53, 0.6, 0.045, 0.04, traco, 1);
      if (d.orelha === 'caida') el(0.1, 0.62, 0.08, 0.17, esc);
      olho(0.31, 0.69, 0.055);
    } else if (d.corpo === 'pe') {
      if (d.orelha === 'longa') for (const ox of [-0.06, 0.16]) { el(ox, 0.88, 0.075, 0.13, cor); }
      if (d.olhoAlto) { el(-0.12, 0.84, 0.13, 0.1, cor); el(0.22, 0.84, 0.13, 0.1, cor); }
      el(-0.16 + passo * 0.05, 0.05, 0.15, 0.05, d.bico ? '#f0a040' : esc); el(0.18 - passo * 0.05, 0.05, 0.15, 0.05, d.bico ? '#f0a040' : esc);
      el(0, 0.32, 0.33, 0.29, cor); el(0.06, 0.29, 0.23, 0.22, d.barriga || (id === 'sapo' ? '#cfe6a8' : '#fff'), 1);
      el(0.04, 0.66, 0.31, 0.2, cor); if (d.barriga) el(0.13, 0.63, 0.2, 0.13, d.barriga, 1);
      if (d.bico) poli([[0.27, 0.68], [0.5, 0.62], [0.27, 0.57]], '#f0a040');
      if (d.olhoAlto) { olho(-0.09, 0.85, 0.06); olho(0.25, 0.85, 0.06); risco([[-0.1, 0.62], [0.1, 0.55], [0.3, 0.62]], traco, 0.04); } else { olho(0.02, 0.7, 0.05); olho(0.22, 0.7, 0.05); }
    } else if (d.corpo === 'voa') {
      const bate = Math.sin(t * 18) * 0.22; poli([[-0.05, 0.55], [-0.5, 0.75 + bate], [-0.42, 0.45 + bate * 0.4], [-0.1, 0.4]], d.listras ? '#dff0fa' : esc);
      el(0, 0.45, 0.33, 0.27, cor); if (d.listras) for (const lx of [-0.12, 0.06]) risco([[lx, 0.67], [lx + 0.05, 0.45], [lx, 0.23]], traco, 0.08);
      if (id === 'morcego') { poli([[0.02, 0.66], [0.06, 0.92], [0.17, 0.7]], cor); poli([[0.18, 0.7], [0.3, 0.92], [0.31, 0.62]], cor); }
      if (d.bico) poli([[0.3, 0.52], [0.52, 0.44], [0.3, 0.37]], '#f0a040');
      poli([[0.08, 0.5], [-0.2, 0.86 + bate], [0.02, 0.86 + bate], [0.2, 0.5]], d.listras ? '#eef8ff' : escura(cor, 0.82)); olho(0.22, 0.52, 0.06);
    } else if (d.corpo === 'aranha') {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) risco([[s * 0.1, 0.38], [s * (0.32 + i * 0.05), 0.78 - i * 0.12], [s * (0.22 + i * 0.1), 0.03 + Math.abs(Math.sin(t * 12 + i * 1.6)) * (pose === 'andar' ? 0.06 : 0)]], traco, 0.05);
      el(-0.08, 0.42, 0.28, 0.25, cor); el(0.22, 0.34, 0.17, 0.16, esc); olho(0.2, 0.39, 0.045); olho(0.31, 0.37, 0.04);
    } else if (d.corpo === 'cobra') {
      cx.save(); cx.beginPath(); for (let i = 0; i <= 16; i++) cx[i ? 'lineTo' : 'moveTo']((-0.5 + i * 0.045) * w, -(0.12 + Math.sin(i * 0.8 - t * 8) * 0.06) * h); cx.lineTo(0.3 * w, -0.5 * h); cx.lineWidth = w * 0.17; cx.strokeStyle = traco; cx.stroke(); cx.lineWidth = w * 0.12; cx.strokeStyle = cor; cx.stroke(); cx.restore();
      el(0.33, 0.6, 0.2, 0.15, cor); risco([[0.5, 0.56], [0.58, 0.58], [0.64, 0.52]], '#e05a5a', 0.035); olho(0.36, 0.64, 0.05);
    } else if (d.corpo === 'fantasma') {
      const o = Math.sin(t * 4) * 0.03; cx.globalAlpha *= 0.9; cx.beginPath(); cx.moveTo(-0.36 * w, -0.08 * h); cx.lineTo(-0.36 * w, -0.6 * h); cx.bezierCurveTo(-0.36 * w, -1.05 * h, 0.36 * w, -1.05 * h, 0.36 * w, -0.6 * h); cx.lineTo(0.36 * w, -0.08 * h);
      for (let i = 0; i < 6; i++) cx.lineTo((0.36 - (i + 1) * 0.12) * w, -(i % 2 ? 0.08 : 0.2 + o) * h); cx.closePath(); cx.fillStyle = cor; cx.fill(); cx.strokeStyle = traco; cx.stroke(); el(0, 0.62, 0.06, 0.09, traco, 1); el(0.2, 0.62, 0.06, 0.09, traco, 1); el(0.1, 0.44, 0.05, 0.05, traco, 1);
    } else {
      const pele = d.lata ? cor : d.pele || '#f0c8a0', mao = d.lata ? esc : pele;
      if (d.cabelo) { el(-0.06, 0.66, 0.27, 0.27, '#6b4630'); }
      risco([[-0.1, 0.25], [-0.1 + passo * 0.05, 0.13], [-0.1 + passo * 0.14, 0.04]], esc, 0.14); risco([[0.12, 0.25], [0.12 - passo * 0.05, 0.13], [0.12 - passo * 0.14, 0.04]], esc, 0.14);
      risco([[-0.2, 0.46], [-0.32, 0.36], [-0.3 - passo * 0.08, 0.26]], mao, 0.1);
      if (d.saia) poli([[-0.16, 0.52], [-0.32, 0.12], [0.34, 0.12], [0.2, 0.52]], cor); else if (d.lata) poli([[-0.24, 0.5], [-0.24, 0.2], [0.26, 0.2], [0.26, 0.5]], cor); else el(0.01, 0.35, 0.24, 0.19, cor);
      risco([[0.2, 0.46], [0.32, 0.36], [0.32 + passo * 0.08, 0.26]], mao, 0.1);
      if (d.chapeu === 'capacete') el(0.04, 0.7, 0.33, 0.27, '#cfe6f5');
      if (d.lata) poli([[-0.2, 0.54], [-0.2, 0.86], [0.3, 0.86], [0.3, 0.54]], cor); else el(0.05, 0.69, 0.25, 0.21, pele);
      if (!d.lata && !d.chapeu && !d.pele) { cx.beginPath(); cx.ellipse(0.03 * w, -0.76 * h, 0.26 * w, 0.16 * h, 0, Math.PI, 0); cx.fillStyle = '#6b4630'; cx.fill(); }
      if (d.chapeu === 'elmo') { poli([[-0.23, 0.6], [-0.2, 0.9], [0.05, 0.99], [0.3, 0.9], [0.32, 0.6], [0.32, 0.74], [-0.02, 0.76]], cor); } if (d.chapeu === 'mascara') { el(0.05, 0.69, 0.26, 0.22, cor); el(0.12, 0.71, 0.17, 0.07, '#f0c8a0', 1); }
      if (d.chapeu === 'coroa') poli([[-0.12, 0.86], [-0.15, 1], [-0.02, 0.92], [0.05, 1.03], [0.13, 0.92], [0.25, 1], [0.22, 0.86]], '#f2cc50'); if (d.chapeu === 'cone') { poli([[-0.14, 0.84], [0, 1.12], [0.24, 0.84]], cor); el(0.05, 0.84, 0.36, 0.045, cor); }
      if (d.chapeu === 'pirata') { poli([[-0.3, 0.82], [-0.12, 1], [0.05, 0.94], [0.22, 1], [0.38, 0.82]], '#2b2a38'); el(0.05, 0.89, 0.04, 0.035, '#fff', 1); }
      if (d.chapeu === 'antena' || d.chapeu === 'antenas') for (const ax of d.chapeu === 'antena' ? [0.05] : [-0.08, 0.2]) { risco([[ax, 0.86], [ax, 0.93], [ax * 1.3, 0.98]], traco, 0.04); el(ax * 1.3, 1, 0.05, 0.04, '#f2cc50', 1); }
      if (d.pele || d.lata) { olho(0.02, 0.72, 0.065); olho(0.2, 0.72, 0.065); } else if (dor) { olho(0.05, 0.71, 0.05); olho(0.2, 0.71, 0.05); } else { el(0.05, 0.7, 0.03, 0.04, traco, 1); el(0.2, 0.7, 0.03, 0.04, traco, 1); if (d.chapeu === 'pirata') el(0.2, 0.7, 0.075, 0.06, traco, 1); }
    }
    cx.restore(); return true;
  }
  G.PlayerBichos = { TIPOS, tipoDe, desenhar };
})(typeof window !== 'undefined' ? window : globalThis);

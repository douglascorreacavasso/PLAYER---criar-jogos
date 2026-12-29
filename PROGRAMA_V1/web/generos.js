// PLAYER · tipos de jogo: identificar pela história/regras, sugerir e gerar fases (Claude, 02/12/2026).
// Regras escritas por mim (infraestrutura). O que o doug confirma ou corrige vai para o grafo GEP do Player.
'use strict';
(function (G) {
  const GENEROS = {
    plataforma: { nome: 'Plataforma', dim: '2d', icone: '🏃', desc: 'Visto de lado, com gravidade: correr, pular buracos, pisar nos inimigos e chegar à bandeira.',
      palavras: ['pular', 'pulo', 'plataforma', 'plataformas', 'buraco', 'buracos', 'fase', 'fases', 'bandeira', 'pisar', 'cair', 'escalar', 'saltar', 'chão', 'lado', 'cogumelo', 'castelo', 'pula', 'pulando', 'pulam', 'salta', 'saltando', 'escala', 'escalando', 'telhado', 'telhados', 'montanha', 'precipício'],
      mecanicas: ['pulo com tempo de coiote', 'pisar no inimigo', 'moedas', 'espinhos', 'plataformas que atravessa por baixo'], hud: { pontos: 'moedas', vida: 'coracoes', tempo: 'nenhum' } },
    corredor: { nome: 'Corredor sem fim', dim: '2d', icone: '💨', desc: 'O personagem corre sozinho; você só pula na hora certa.',
      palavras: ['correr', 'corre', 'corrida', 'sem parar', 'infinito', 'automático', 'automaticamente', 'desviar', 'obstáculos', 'obstáculo', 'fugir', 'perseguição', 'runner', 'correndo', 'foge', 'fugindo', 'desvia', 'desviando', 'persegue', 'perseguido', 'perseguida'],
      mecanicas: ['corrida automática', 'pulo', 'espinhos', 'moedas no caminho'], hud: { pontos: 'combo', vida: 'segmentos', tempo: 'relogio' } },
    aventura: { nome: 'Aventura vista de cima', dim: '2d', icone: '🗝', desc: 'Andar nas 4 direções, achar chaves, abrir portas e explorar salas.',
      palavras: ['explorar', 'mapa', 'cima', 'masmorra', 'chave', 'chaves', 'porta', 'portas', 'missão', 'tesouro', 'aldeia', 'cidade', 'rpg', 'herói', 'heroína', 'salas', 'sala', 'reino', 'espada', 'baú', 'explora', 'explorando', 'procura', 'procurar', 'procurando', 'resgatar', 'resgata', 'salvar', 'vila', 'templo'],
      mecanicas: ['andar em 4 direções', 'chave abre porta', 'água deixa lento', 'tesouros'], hud: { pontos: 'moedas', vida: 'coracoes', tempo: 'nenhum' } },
    labirinto: { nome: 'Labirinto', dim: '2d', icone: '🌀', desc: 'Achar a saída e as estrelas dentro de um labirinto.',
      palavras: ['labirinto', 'saída', 'caminho', 'perdido', 'corredores', 'achar a saída', 'beco', 'maze', 'labirintos', 'perdida', 'perdeu'],
      mecanicas: ['caminhos sem saída', 'coletar tudo', 'tempo limite'], hud: { pontos: 'estrelas', vida: 'nenhum', tempo: 'barra' } },
    nave: { nome: 'Nave (tiro)', dim: '2d', icone: '🚀', desc: 'A tela anda sozinha; você pilota e atira nos inimigos.',
      palavras: ['nave', 'naves', 'tiro', 'tiros', 'atirar', 'atira', 'espaço', 'asteroide', 'asteroides', 'avião', 'aviões', 'alienígena', 'alienígenas', 'laser', 'galáxia', 'planeta', 'atirando', 'foguete', 'pilota', 'pilotar', 'pilotando', 'invasores'],
      mecanicas: ['rolagem automática', 'tiro', 'inimigos voadores', 'chefe no fim'], hud: { pontos: 'numero', vida: 'barra', tempo: 'nenhum' } },
    '3d': { nome: 'Aventura 3D', dim: '3d', icone: '🧊', desc: 'Mundo em três dimensões, câmera atrás do personagem, pular entre blocos.',
      palavras: ['3d', 'tridimensional', 'terceira pessoa', 'primeira pessoa', 'mundo aberto', 'câmera', 'kart', 'carro', 'carros', 'pista', 'cubos', 'blocos'],
      mecanicas: ['câmera que segue', 'pular entre blocos', 'moedas no ar'], hud: { pontos: 'moedas', vida: 'coracoes', tempo: 'relogio' } },
  };
  const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, 'três': 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, vinte: 20, trinta: 30, cem: 100 };
  const CENARIOS = {
    neve: { palavras: ['neve', 'gelo', 'inverno', 'frio', 'polo'], fundo: '#3b4a63', fundo2: '#8aa3c2', cores: { '#': '#d9e4ef', B: '#a9c1d9', '=': '#c7d8e8' } },
    floresta: { palavras: ['floresta', 'mata', 'árvores', 'selva', 'bosque', 'jardim'], fundo: '#22352b', fundo2: '#4b6b4f', cores: { '#': '#7a9a62', B: '#8b6e52', '=': '#a7c48a' } },
    deserto: { palavras: ['deserto', 'areia', 'pirâmide', 'egito'], fundo: '#6b4b3a', fundo2: '#d9a86c', cores: { '#': '#d8b77a', B: '#c2955f', '=': '#e8cf98' } },
    noite: { palavras: ['noite', 'escuro', 'lua', 'assombrada', 'fantasma', 'terror'], fundo: '#14142a', fundo2: '#2f2c52', cores: { '#': '#5b5878', B: '#6e6890', '=': '#8481a6' } },
    espaco: { palavras: ['espaço', 'galáxia', 'estrelas', 'planeta', 'lua'], fundo: '#0d0f22', fundo2: '#2a2250', cores: { '#': '#6c6f9a', B: '#8a7fb8', '=': '#9db0d8' } },
    caverna: { palavras: ['caverna', 'mina', 'subterrâneo', 'túnel'], fundo: '#1f1a1c', fundo2: '#3d3236', cores: { '#': '#7d6f68', B: '#93806f', '=': '#a59588' } },
    praia: { palavras: ['praia', 'mar', 'ilha', 'oceano', 'pirata'], fundo: '#3d6f8f', fundo2: '#a6d6e3', cores: { '#': '#e6d3a1', B: '#c9a06a', '=': '#f0e2b8', W: '#6fb7d6' } },
    cidade: { palavras: ['cidade', 'rua', 'prédio', 'prédios', 'telhado', 'telhados'], fundo: '#2b2f45', fundo2: '#59607f', cores: { '#': '#8e8ea0', B: '#a8826e', '=': '#b9b9c9' } },
  };
  const CORES_NOME = { laranja: '#e8b07a', amarelo: '#efd27a', azul: '#9fc5e8', verde: '#a7d39a', vermelho: '#e79a9a', rosa: '#efa8c4', roxo: '#b9a2e0', branco: '#f1efe9', preto: '#6a6470', cinza: '#b2b0b8', marrom: '#b08968' };

  const norm = s => String(s || '').toLowerCase();
  // palavra inteira, aceitando plural: "mar" não pode aparecer dentro de "amarelo", nem "rio" dentro de "vários"
  const temPalavra = (t, p) => new RegExp('(^|[^a-zà-ú])' + p + '(s|es)?(?![a-zà-ú])').test(t);
  function numero(tok) { if (/^\d+$/.test(tok)) return +tok; return NUMEROS[tok] || null; }

  // ------------------------------------------------------------------ identificar o tipo
  function identificar(texto, pesosAprendidos) {
    const t = ' ' + norm(texto).replace(/[.,;:!?()"]/g, ' ') + ' ';
    const res = [];
    for (const id in GENEROS) {
      const g = GENEROS[id]; let pts = 0; const achou = [];
      for (const p of g.palavras) { const re = new RegExp('(^|\\s)' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)', 'g'); const n = (t.match(re) || []).length; if (n) { pts += n * (p.includes(' ') ? 2 : 1); achou.push(p); } }
      if (pesosAprendidos && pesosAprendidos[id]) pts *= pesosAprendidos[id];
      res.push({ id, nome: g.nome, icone: g.icone, pontos: pts, palavras: achou });
    }
    const soma = res.reduce((s, r) => s + r.pontos, 0);
    res.forEach(r => r.confianca = soma ? r.pontos / soma : 0);
    res.sort((a, b) => b.pontos - a.pontos);
    if (!soma) { res.forEach(r => r.confianca = r.id === 'plataforma' ? 0.34 : 0.13); res.sort((a, b) => b.confianca - a.confianca); res[0].palavras = ['(nenhuma palavra-chave; sugestão padrão)']; }
    return res;
  }

  // ------------------------------------------------------------------ ler regras do texto
  function lerRegras(texto) {
    const t = norm(texto); const r = { notas: [] };
    let m;
    if ((m = t.match(/(\d+|\b(?:um|uma|duas|dois|três|tres|quatro|cinco|seis|sete|oito|nove|dez)\b)\s+vidas?/))) { r.vidas = numero(m[1]); r.notas.push(`${r.vidas} vidas`); }
    if ((m = t.match(/(?:peg(?:ar?|ando|ue)|colet(?:ar?|ando|e)|junt(?:ar?|ando|e)|recolh(?:er?|endo)|cat(?:ar?|ando)|ach(?:ar?|ando)|encontr(?:ar?|ando)|busca(?:r|ndo)?|procura(?:r|ndo)?)\s+(?:tod[ao]s\s+[ao]s\s+|[ao]s\s+|v[áa]ri[ao]s\s+|muit[ao]s\s+)?(\d+|\b(?:um|uma|duas|dois|três|tres|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|cem)\b)?\s*(moedas|estrelas|frutas|joias|jóias|itens|cristais|maçãs|peixes)/))) {
      r.meta = { tipo: 'moedas', n: m[1] ? numero(m[1]) : 0 }; r.item = m[2]; r.notas.push(`vence pegando ${m[1] || 'todas as'} ${m[2]}`);
    } else if (/(cheg(?:ar?|ando|ue)|alcanç(?:ar?|ando)|encontr(?:ar?|ando)|ach(?:ar?|ando)|volt(?:ar?|ando))\s+(n[ao]|ao|à|a|o|para|pra)?\s*(?:a\s+|o\s+|sua\s+)?(bandeira|saída|fim|final|porta|castelo|casa)/.test(t)) { r.meta = { tipo: 'chegada', n: 0 }; r.notas.push('vence chegando ao fim'); }
    else if (/sobreviv|aguent/.test(t)) { r.meta = { tipo: 'tempo', n: 0 }; r.notas.push('vence sobrevivendo até o tempo acabar'); }
    if ((m = t.match(/(\d+|\b(?:um|dois|três|tres|cinco|dez|vinte|trinta)\b)\s*(segundos|minutos|minuto)/))) { r.tempo = numero(m[1]) * (m[2].startsWith('min') ? 60 : 1); r.notas.push(`tempo de ${r.tempo} s`); if (r.meta && r.meta.tipo === 'tempo') r.notas.push(''); else if (!r.meta) r.meta = { tipo: 'tempo', n: 0 }; }
    if (/pulo duplo|pular duas vezes|dois pulos/.test(t)) { r.pulosExtras = 1; r.notas.push('pulo duplo'); }
    if (/pulo triplo|três pulos|pular três vezes/.test(t)) { r.pulosExtras = 2; r.notas.push('pulo triplo'); }
    if (/sem inimigos?|nenhum inimigo/.test(t)) { r.semInimigos = true; r.notas.push('sem inimigos'); }
    if (/(muitos|vários|varios) inimigos|difícil|dificil/.test(t)) { r.dificil = true; r.notas.push('mais difícil'); }
    if (/fácil|facil|criança|crianças|infantil/.test(t)) { r.facil = true; r.notas.push('mais fácil'); }
    if (/espinho|espinhos|lava|armadilha/.test(t)) { r.espinhos = true; r.notas.push('armadilhas'); }
    if (/chave|chaves|porta|portas/.test(t)) { r.chaves = true; r.notas.push('chave e porta'); }
    if (['água', 'agua', 'nadar', 'nada', 'rio', 'lago'].some(p => temPalavra(t, p) && !(p === 'nada' && !/ nada (?:no|na|em|pelo|até)/.test(t)))) { r.agua = true; r.notas.push('água'); }
    if (/pixel|retrô|retro|8 ?bits|16 ?bits|antigo/.test(t)) { r.dimensao = 'pixel'; r.notas.push('visual pixel'); }
    if (/\b3d\b|tridimensional/.test(t)) r.dimensao = '3d';
    if ((m = t.match(/(\d+|\b(?:uma|duas|três|tres|quatro|cinco)\b)\s+fases/))) { r.fases = Math.min(8, numero(m[1])); r.notas.push(`${r.fases} fases`); }
    for (const c in CENARIOS) if (CENARIOS[c].palavras.some(p => temPalavra(t, p))) { r.cenario = c; r.notas.push('cenário: ' + c); break; }
    if ((m = t.match(/\b(um|uma|o|a)\s+(gato|gata|cachorro|menina|menino|robô|robo|coelho|rato|pinguim|dragão|princesa|cavaleiro|ninja|astronauta|raposa|sapo|bruxa|pirata)\b(?:\s+(laranja|amarelo|amarela|azul|verde|vermelho|vermelha|rosa|roxo|roxa|branco|branca|preto|preta|cinza|marrom))?/))) {
      r.heroi = m[2]; r.notas.push('herói: ' + m[2] + (m[3] ? ' ' + m[3] : ''));
      if (m[3]) r.corJogador = CORES_NOME[m[3].replace(/a$/, 'o')] || CORES_NOME[m[3]];
    }
    // de quem o herói foge ou contra quem luta
    if (!r.semInimigos && (m = t.match(/(?:^|[^a-zà-ú])(?:fog[ea]m?|fug(?:ir|indo|iu)|escap(?:ar?|ando)|desvi(?:ar?|ando)|contra|enfrent(?:ar?|ando)|derrot(?:ar?|ando)|lut(?:ar?|ando) com|persegui[dt][oa] por)\s+(?:(?:de|do|da|dos|das|o|a|os|as|um|uma|uns|umas)\s+)?([a-zà-ú]{3,16})/)) && !/^(espinho|buraco|obst[aá]culo|lugar|tudo|todos|casa|cidade|floresta|pris[aã]o|castelo|labirinto|caverna|masmorra|ilha|noite|planeta)s?$/.test(m[1])) { r.vilao = m[1]; r.notas.push('inimigos: ' + m[1]); }
    r.notas = r.notas.filter(Boolean);
    return r;
  }

  // ------------------------------------------------------------------ gerar fases (sempre alcançáveis)
  function rng(semente) { let s = (semente >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function vazio(w, h) { return Array.from({ length: h }, () => Array(w).fill('.')); }
  const texto = m => m.map(l => l.join(''));

  function fasePlataforma(o) {
    const R = rng(o.semente), w = o.largura || 90, h = 14, m = vazio(w, h); const base = h - 2;
    let x = 0, chao = base; const dif = o.dificil ? 1.4 : o.facil ? 0.6 : 1;
    while (x < w) {
      const trecho = 4 + Math.floor(R() * 7);
      for (let i = 0; i < trecho && x < w; i++, x++) { for (let y = chao; y < h; y++) m[y][x] = '#'; }
      if (x > 8 && x < w - 10 && R() < 0.55) { const vao = 1 + Math.floor(R() * (o.facil ? 2 : 3)); x += vao; }
      if (R() < 0.35) chao = Math.max(base - 3, Math.min(base, chao + (R() < 0.5 ? -1 : 1)));
    }
    for (let y = base; y < h; y++) { for (let i = 0; i < 4; i++) m[y][i] = '#'; for (let i = w - 6; i < w; i++) m[y][i] = '#'; }
    const topo = xx => { for (let y = 0; y < h; y++) if (m[y][xx] === '#') return y; return h; };
    m[topo(1) - 1][1] = 'P'; m[topo(w - 3) - 1][w - 3] = 'F';
    for (let xx = 6; xx < w - 8; xx++) {
      const ty = topo(xx); if (ty >= h) continue;
      const r = R();
      if (r < 0.16 && ty - 1 > 0) m[ty - 1][xx] = 'o';
      else if (r < 0.2 && ty - 4 > 1) { for (let k = 0; k < 3 && xx + k < w; k++) m[ty - 4][xx + k] = R() < 0.5 ? '=' : 'B'; if (ty - 5 > 0) m[ty - 5][xx + 1] = 'o'; }
      else if (!o.semInimigos && r < 0.2 + 0.05 * dif && ty - 1 > 0 && xx > 10) m[ty - 1][xx] = 'E';
      else if (o.espinhos && r < 0.28 + 0.03 * dif && ty - 1 > 0 && xx > 12 && m[ty - 1][xx - 1] !== '^') m[ty - 1][xx] = '^';
      else if (o.agua && r > 0.97 && ty - 1 > 0) m[ty - 1][xx] = 'W';
    }
    if (o.chaves) { const xc = Math.floor(w * 0.4), xd = Math.floor(w * 0.8); m[topo(xc) - 1][xc] = 'C'; const td = topo(xd); for (let y = Math.max(0, td - 4); y < td; y++) m[y][xd] = 'D'; }
    m[Math.max(1, topo(Math.floor(w / 2)) - 6)][Math.floor(w / 2)] = 'H';
    return texto(m);
  }
  function faseCorredor(o) { const f = fasePlataforma(Object.assign({}, o, { largura: o.largura || 160, semInimigos: true, espinhos: true })); return f; }
  function faseAventura(o) {
    const R = rng(o.semente), w = 33, h = 21, m = vazio(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x === 0 || y === 0 || x === w - 1 || y === h - 1) m[y][x] = '#';
    // salas 3x3 com portas
    for (let x = 11; x < w - 1; x += 11) for (let y = 1; y < h - 1; y++) m[y][x] = 'B';
    for (let y = 7; y < h - 1; y += 7) for (let x = 1; x < w - 1; x++) if (m[y][x] === '.') m[y][x] = 'B';
    for (let sx = 0; sx < 3; sx++) for (let sy = 0; sy < 3; sy++) {
      const cx0 = sx * 11, cy0 = sy * 7;
      if (sx < 2) m[cy0 + 3][cx0 + 11] = '.'; if (sy < 2) m[cy0 + 7][cx0 + 5] = '.';
      for (let k = 0; k < 3; k++) { const x = cx0 + 2 + Math.floor(R() * 8), y = cy0 + 2 + Math.floor(R() * 4); if (m[y][x] === '.') m[y][x] = 'o'; }
      if (!o.semInimigos && (sx + sy) > 0 && R() < 0.7) { const x = cx0 + 3 + Math.floor(R() * 6), y = cy0 + 3; if (m[y][x] === '.') m[y][x] = 'E'; }
      if (o.agua && R() < 0.4) for (let k = 0; k < 3; k++) { const x = cx0 + 6 + k, y = cy0 + 5; if (m[y][x] === '.') m[y][x] = 'W'; }
    }
    m[3][3] = 'P'; m[h - 4][w - 4] = 'F';
    if (o.chaves !== false) { m[h - 7][w - 6] = 'D'; m[17][22] = 'B'; m[10][16] = 'C'; }  // porta é a única entrada da sala da saída
    m[17][16] = 'H';
    return texto(m);
  }
  function faseLabirinto(o) {
    const R = rng(o.semente), cw = 15, ch = 9, w = cw * 2 + 1, h = ch * 2 + 1, m = Array.from({ length: h }, () => Array(w).fill('#'));
    const vis = new Set(); const pilha = [[0, 0]]; vis.add('0,0'); m[1][1] = '.';
    while (pilha.length) {
      const [cx, cy] = pilha[pilha.length - 1];
      const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !vis.has(x + ',' + y));
      if (!viz.length) { pilha.pop(); continue; }
      const [nx, ny, dx, dy] = viz[Math.floor(R() * viz.length)];
      m[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = '.'; m[ny * 2 + 1][nx * 2 + 1] = '.'; vis.add(nx + ',' + ny); pilha.push([nx, ny]);
    }
    for (let k = 0; k < 9; k++) { const x = 1 + 2 * Math.floor(R() * cw), y = 1 + 2 * Math.floor(R() * ch); if (m[y][x] === '.') m[y][x] = 'o'; }
    m[1][1] = 'P'; m[h - 2][w - 2] = 'F';
    return texto(m);
  }
  function faseNave(o) {
    const R = rng(o.semente), w = o.largura || 140, h = 12, m = vazio(w, h);
    for (let x = 0; x < w; x++) { m[0][x] = '#'; m[h - 1][x] = '#'; }
    for (let x = 18; x < w - 6; x++) {
      const r = R();
      if (r < 0.07) m[1 + Math.floor(R() * (h - 2))][x] = 'V';
      else if (r < 0.1) { const y0 = R() < 0.5 ? 1 : h - 4; for (let k = 0; k < 3; k++) m[y0 + k][x] = '#'; }
      else if (r < 0.14) m[1 + Math.floor(R() * (h - 2))][x] = 'o';
    }
    m[5][2] = 'P'; m[5][w - 2] = 'F';
    return texto(m);
  }

  function gerarFase(genero, o) {
    o = o || {};
    if (genero === 'corredor') return faseCorredor(o);
    if (genero === 'aventura') return faseAventura(o);
    if (genero === 'labirinto') return faseLabirinto(o);
    if (genero === 'nave') return faseNave(o);
    return fasePlataforma(o);
  }

  // ------------------------------------------------------------------ montar um projeto completo a partir da história
  function novoId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function projetoDe(genero, regras, extra) {
    regras = regras || {}; extra = extra || {};
    const g = GENEROS[genero] || GENEROS.plataforma;
    const cen = CENARIOS[regras.cenario] || null;
    const n = regras.fases || (genero === '3d' ? 1 : 2);
    const semente = extra.semente || Math.floor(Math.random() * 1e9);
    const fases = [];
    for (let i = 0; i < n; i++) fases.push({ nome: 'Fase ' + (i + 1), mapa: gerarFase(genero === '3d' ? 'plataforma' : genero, Object.assign({}, regras, { semente: semente + i * 977, largura: genero === 'corredor' ? 150 + i * 30 : 80 + i * 20 })),
      fundo: cen ? cen.fundo : '#26283b', fundo2: cen ? cen.fundo2 : '#3b3550' });
    const p = {
      versao: 1, id: novoId(), nome: extra.nome || (g.nome + (regras.heroi ? ' do ' + regras.heroi : '')), criado: new Date().toISOString(),
      genero, dimensao: regras.dimensao || g.dim, tile: genero === 'aventura' || genero === 'labirinto' ? 28 : 26,
      historia: extra.historia || '', fases, faseAtual: 0, cores: cen ? Object.assign({}, cen.cores) : {},
      fisica: { pulosExtras: regras.pulosExtras || 0 },
      regras: { vidas: regras.vidas || (regras.facil ? 5 : 3), meta: regras.meta || { tipo: genero === 'labirinto' ? 'chegada' : 'chegada', n: 0 }, tempo: regras.tempo || (genero === 'labirinto' ? 90 : 0) },
      hud: Object.assign({ tema: 'suave', posicao: 'topo' }, g.hud),
      sons: { ligado: true, estilo: regras.dimensao === 'pixel' ? 'retro' : 'suave', musica: false, semente: semente % 1000 },
      corJogador: regras.corJogador || '', heroi: regras.heroi || 'gato', inimigoTipo: regras.vilao || '',
      blocos: [], sprites: {}, mundo3d: genero === '3d' || regras.dimensao === '3d' ? mundo3dPadrao(semente) : null,
      origem: extra.origem || 'criado do zero',
    };
    if (genero === 'nave') p.fisica.rolagem = 80;
    if (genero === 'corredor') p.fisica.vel = 190;
    return p;
  }
  function mundo3dPadrao(semente) {
    const R=rng(semente||3),objetos=[{t:'chao',x:0,y:-.5,z:0,w:14,h:1,d:14,cor:'#7a9a62'},{t:'inicio',x:0,y:.5,z:3}];
    // Deliberately separated platforms: no overlapping solids.
    let x=0,z=-8.6,y=.5;
    for(let i=0;i<7;i++){if(i){x+=(R()-.5)*.8;z-=2.6;y+=.15;}objetos.push({t:'cubo',x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),w:2,h:1,d:2,cor:i%2?'#b48e72':'#a8b8a0'},{t:'moeda',x:+x.toFixed(2),y:+(y+1).toFixed(2),z:+z.toFixed(2)});}
    objetos.push({t:'chegada',x:+x.toFixed(2),y:+(y+1).toFixed(2),z:+z.toFixed(2)});return {objetos,ceu:'#2a3350',neblina:.02};
  }

  // ------------------------------------------------------------------ sugestões depois de identificar
  function sugestoes(genero, regras) {
    const g = GENEROS[genero]; const s = [];
    s.push(`Mesa indicada: ${g.dim === '3d' ? 'Mesa 3D' : regras.dimensao === 'pixel' ? 'Mesa Pixel (desenhe os bonecos em pixel) e depois a Mesa 2D' : 'Mesa 2D'}.`);
    s.push('Mecânicas que combinam: ' + g.mecanicas.join(', ') + '.');
    s.push(`Pontuação sugerida: ${g.hud.pontos}, vida: ${g.hud.vida}${g.hud.tempo !== 'nenhum' ? ', tempo: ' + g.hud.tempo : ''} (troque na mesa Pontuação).`);
    if (!regras.meta) s.push('Você não disse como se vence: vou usar “chegar à bandeira”. Escreva “pegar 10 moedas” ou “sobreviver 60 segundos” para mudar.');
    if (!regras.vidas) s.push('Vidas: não foi dito, uso 3.');
    if (!regras.heroi) s.push('Herói: não foi dito, uso o gato do Player. Desenhe o seu na mesa Personagem.');
    if (genero === 'plataforma' && !regras.pulosExtras) s.push('Dica: o tempo de coiote (0,1 s) já vem ligado, deixa o pulo justo.');
    if (genero === 'nave') s.push('Dica: na nave, Espaço ou X atira.');
    return s;
  }

  // ------------------------------------------------------------------ exemplos jogáveis (variações prontas)
  const EXEMPLOS = [
    { id: 'ex_telhado', nome: 'Gato no Telhado', genero: 'plataforma', historia: 'Um gato laranja pula de telhado em telhado na cidade à noite para pegar 12 moedas. Tem 3 vidas e pulo duplo.', semente: 11 },
    { id: 'ex_neve', nome: 'Pinguim do Gelo', genero: 'plataforma', historia: 'Um pinguim azul atravessa a neve, desvia de espinhos de gelo e chega à bandeira. 5 vidas, fácil.', semente: 27 },
    { id: 'ex_corrida', nome: 'Corrida do Rato', genero: 'corredor', historia: 'Um rato cinza corre sem parar pela floresta pulando espinhos. Sobreviver 45 segundos.', semente: 5 },
    { id: 'ex_chaves', nome: 'Jardim das Chaves', genero: 'aventura', historia: 'Uma raposa explora o jardim visto de cima, acha a chave, abre a porta e chega à saída. Tem água.', semente: 8 },
    { id: 'ex_labirinto', nome: 'Labirinto das Estrelas', genero: 'labirinto', historia: 'Um coelho branco precisa achar a saída do labirinto em 90 segundos pegando estrelas.', semente: 21 },
    { id: 'ex_nave', nome: 'Nave Pastel', genero: 'nave', historia: 'Uma nave atira nos alienígenas no espaço até o fim da galáxia. 3 vidas.', semente: 2 },
    { id: 'ex_3d', nome: 'Ilha 3D', genero: '3d', historia: 'Um gato pula entre blocos em 3D numa ilha na praia e pega as moedas até a bandeira.', semente: 9 },
  ];
  function projetoExemplo(ex, variacao) {
    const r = lerRegras(ex.historia);
    const p = projetoDe(ex.genero, r, { nome: ex.nome + (variacao ? ' (variação ' + variacao + ')' : ''), historia: ex.historia, semente: ex.semente + (variacao || 0) * 1013, origem: 'exemplo ' + ex.id });
    return p;
  }

  G.Generos = { GENEROS, CENARIOS, CORES_NOME, identificar, lerRegras, gerarFase, projetoDe, sugestoes, EXEMPLOS, projetoExemplo, novoId, rng, mundo3dPadrao };
})(typeof window !== 'undefined' ? window : globalThis);

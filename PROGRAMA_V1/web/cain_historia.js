// PLAYER, modo criativo: de duas linhas de história a um jogo inteiro (fases, inimigos, regras, visual, efeitos, sons, textos e mapa).
// O que a pessoa escreveu manda; o que faltou é inventado. Cada proposta só aparece se um robô terminar todas as fases.
// Mapas vistos de cima usam a busca do CAIN R19 (CAIN_CREATIVE); as fases de lado usam o gerador do PLAYER com seleção pelo robô.
'use strict';
(function (G) {
  const norm = s => String(s || '').toLowerCase(), maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);
  const MUNDOS = {
    neve: { lugar: 'a terra gelada', camadas: [['nuvens', '#ffffff'], ['montanhas', '#6f86a8'], ['arvores', '#4d6a7d']] }, floresta: { lugar: 'a floresta', camadas: [['montanhas', '#2c4a40'], ['arvores', '#1d3d2e']] },
    deserto: { lugar: 'o deserto', camadas: [['nuvens', '#f6dcb0'], ['montanhas', '#a8713f']] }, noite: { lugar: 'a noite sem fim', camadas: [['estrelas', '#ffffff'], ['predios', '#15162c']] },
    espaco: { lugar: 'o espaço', camadas: [['estrelas', '#ffffff'], ['montanhas', '#2d2a5c']] }, caverna: { lugar: 'a caverna', camadas: [['montanhas', '#2c2528']] },
    praia: { lugar: 'a ilha', camadas: [['nuvens', '#ffffff'], ['montanhas', '#4f8a78'], ['ondas', '#3f86a8']] }, cidade: { lugar: 'a cidade', camadas: [['estrelas', '#ffffff'], ['predios', '#1d2138']] },
  };
  // cada ideia forte muda o jeito de jogar de verdade; "bom" diz em quais tipos ela funciona
  const VIRADAS = [
    { id: 'lua', nome: 'Gravidade de lua', frase: 'Tudo cai devagar e os pulos são enormes.', bom: ['plataforma'], fisica: { gravidade: 900, pulo: 520 } },
    { id: 'duplo', nome: 'Pulo duplo', frase: 'Dá para pular de novo no ar.', bom: ['plataforma', 'corredor'], fisica: { pulosExtras: 1 } },
    { id: 'cresce', nome: 'Quem coleta fica rápido', frase: 'Cada item deixa você mais veloz.', bom: ['aventura', 'labirinto'], blocos: b => [{ blocos: [b('ao_moeda'), b('velocidade', { v: 270 }), b('dizer', { t: 'Mais rápido!', s: 1 }), b('esperar', { s: 4 }), b('velocidade', { v: 210 })] }] },
    { id: 'premio', nome: 'Cinco itens valem uma vida', frase: 'Explorar compensa: a cada fase, cinco itens dão uma vida.', bom: ['plataforma', 'aventura', 'labirinto', 'nave', 'corredor'], blocos: b => [{ blocos: [b('ao_moeda'), Object.assign(b('se', { q: 'moedas', op: '=', v: 5 }), { filhos: [b('vida', { n: 1 }), b('dizer', { t: 'Vida extra!', s: 2 })] })] }] },
    { id: 'cacada', nome: 'Caçada', frase: 'Os inimigos percebem você e vêm atrás.', bom: ['plataforma', 'aventura'], comp: 'perseguir' },
    { id: 'saltos', nome: 'Inimigos que pulam', frase: 'Eles não ficam no chão: escolha a hora de passar.', bom: ['plataforma'], comp: 'saltar' },
    { id: 'rugido', nome: 'O chão treme', frase: 'De tempos em tempos tudo treme e o céu muda de cor.', bom: ['plataforma', 'corredor', 'aventura', 'labirinto', 'nave'], blocos: b => [{ blocos: [b('a_cada', { n: 9 }), b('tremer'), b('cor_fundo', { c: '#5b2438' }), b('esperar', { s: 1 }), b('cor_fundo', { c: '#26283b' })] }] },
  ];
  const EFEITOS = [
    ['Faíscas', { moeda: { cor: '#ffe27a', cor2: '#ff9d4d', n: 20, forca: 260, abre: 360, grav: 500, tam: 3, vida: 0.6, forma: 'estrela' }, inimigo: { cor: '#ff7ab8', cor2: '#ffd257', n: 26, forca: 300, abre: 360, grav: 700, tam: 5, vida: 0.8, forma: 'quadrado' } }],
    ['Bolhas e poeira', { moeda: { cor: '#9fdcff', cor2: '#e2f6ff', n: 14, forca: 60, abre: 120, grav: -160, tam: 6, vida: 1.2, forma: 'circulo' }, pulo: { cor: '#cdbfae', cor2: '#9c8f80', n: 8, forca: 70, abre: 160, grav: -40, tam: 6, vida: 0.5, forma: 'circulo' } }],
    ['Fogo', { moeda: { cor: '#ffd257', cor2: '#ff6a3d', n: 22, forca: 150, abre: 80, grav: -240, tam: 6, vida: 0.8, forma: 'circulo' }, dano: { cor: '#ff6a3d', cor2: '#ffd257', n: 30, forca: 240, abre: 360, grav: 200, tam: 6, vida: 0.8, forma: 'circulo' } }],
  ];
  const NOMES_FASE = [['A partida', 'Primeiros passos', 'Tudo começa aqui'], ['O caminho some', 'Sem olhar para trás', 'Mais longe'], ['O lugar proibido', 'Quase lá', 'Onde ninguém volta'], ['A última barreira', 'Agora ou nunca', 'O fim do caminho'], ['Além do fim', 'O segredo', 'A grande virada']];

  // ------------------------------------------------------------------ entender o texto
  function entender(texto) {
    const t = norm(texto), regras = G.Generos.lerRegras(texto), tipos = G.Generos.identificar(texto), pedido = [], falta = [];
    const claro = tipos[0].pontos > 0; (claro ? pedido : falta).push('tipo de jogo');
    const heroi = regras.heroi || (t.match(/^\s*(?:era uma vez\s+)?(?:um|uma)\s+([a-zà-ú]{3,14})/) || [])[1] || ''; (heroi ? pedido : falta).push('herói');
    const inim = t.match(/(?:^|[^a-zà-ú])(?:foge|fugir|fugindo|escapar|escapa|contra|enfrentar|enfrenta|derrotar)\s+(?:de|do|da|dos|das|o|a|os|as|um|uma)?\s*([a-zà-ú]{3,16}(?:\s+(?:gigantes?|malvad[oa]s?|selvage(?:m|ns)|sombri[oa]s?))?)/); const vilao = regras.vilao ? (inim && inim[1].startsWith(regras.vilao) ? inim[1] : regras.vilao) : ''; (vilao ? pedido : falta).push('inimigo');
    (regras.cenario ? pedido : falta).push('lugar'); (regras.meta ? pedido : falta).push('como vence'); (regras.vidas ? pedido : falta).push('vidas'); (regras.fases ? pedido : falta).push('número de fases'); falta.push('regra especial', 'visual', 'efeitos', 'textos', 'música');
    return { texto: String(texto).trim(), regras, tipos, claro, heroi, vilao, pedido, falta };
  }

  // ------------------------------------------------------------------ fases
  const acha = (m, ch) => { for (let y = 0; y < m.length; y++) { const x = m[y].indexOf(ch); if (x >= 0) return [x, y]; } return null; };
  const poe = (m, x, y, ch) => { m[y] = m[y].slice(0, x) + ch + m[y].slice(x + 1); };
  // Cada sala é um desenho escolhido pela busca do CAIN; as salas são coladas lado a lado, com porta e chave na última passagem.
  function mapaCain(semente, dif, inimigos, R, salas) {
    const w = 14 + Math.round(dif * 3), h = 12, linhas = Array(h).fill(''); let busca = 0;
    for (let s = 0; s < salas; s++) {
      const rec = G.CAIN_CREATIVE.solve({ domain: 'level', title: 'sala', w, h, walls: Math.round((w - 2) * (h - 2) * (0.24 + dif * 0.1)), minDistance: w + h - 6 }, semente + s * 131, 18, null, false), op = rec.portfolio[Math.floor(R() * rec.portfolio.length)]; busca += rec.metrics.oracleCalls || 0; if (!op) return null;
      let m = op.candidate.grid.map(l => l.map(v => v === 1 ? '#' : '.').join('')); if (s % 2) m = m.reverse(); // sala virada: entra por baixo e sai por cima
      m.forEach((l, y) => { linhas[y] += s ? l.slice(1) : l; });
    }
    const larg = w - 1, m = linhas, fimEmbaixo = salas % 2 === 1; for (let s = 1; s < salas; s++) poe(m, s * larg, s % 2 ? h - 2 : 1, s === salas - 1 ? 'D' : '.');
    poe(m, 1, 1, 'P'); poe(m, salas * larg - 1, fimEmbaixo ? h - 2 : 1, 'F');
    const vistos = new Map([['1,1', 0]]), fila = [[1, 1]]; while (fila.length) { const [x, y] = fila.shift(), d = vistos.get(x + ',' + y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (!vistos.has(k) && '.F'.includes((m[y + b] || '')[x + a] || '#')) { vistos.set(k, d + 1); fila.push([x + a, y + b]); } } }
    const alcance = [...vistos].filter(([, d]) => d > 5).map(([k, d]) => [...k.split(',').map(Number), d]).sort((a, b) => b[2] - a[2]); if (salas > 1) { if (!alcance.length) return null; const c = alcance[Math.floor(R() * Math.min(12, alcance.length))]; poe(m, c[0], c[1], 'C'); }
    const livres = []; m.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] === '.' && x + y > 7) livres.push([x, y]); }); const tirar = () => livres.splice(Math.floor(R() * livres.length), 1)[0];
    for (let i = 0; i < inimigos && livres.length; i++) { const [x, y] = tirar(); poe(m, x, y, 'E'); } for (let i = 0; i < salas * 5 && livres.length; i++) { const [x, y] = tirar(); poe(m, x, y, 'o'); }
    return { mapa: m, busca };
  }
  function montarFase(p, i, ideia, R, semente) {
    const D = p.pedido, sobe = p.fases_total > 1 ? i / (p.fases_total - 1) : 0.4, dif = D.dif === 'facil' ? sobe * 0.45 : D.dif === 'dificil' ? 0.45 + sobe * 0.55 : sobe, g = p.genero, r = ideia.regras; let mapa, busca = 0, partes = [];
    const pedacos = D.acervo && (D.origem === 'pedacos' || D.origem === 'misturar' && (i + (semente & 1)) % 2 === 0), V = G.PlayerMundos;
    if (D.espaco === 'aberto') { const c = V.aberto(R, { dif, w: 58 + i * 6, h: 40 + i * 4, inimigos: !r.semInimigos }); if (!c) return null; mapa = c.mapa; partes = c.lugares; }
    else if (D.espaco === 'salas' || pedacos && (g === 'aventura' || g === 'labirinto')) { const c = V.salas(R, { dif, col: i > 2 ? 4 : 3, lin: i > 1 ? 3 : 2, inimigos: !r.semInimigos, usar: pedacos ? V.recheio(D.acervo) : null }); mapa = c.mapa; partes = c.salas; }
    else if (pedacos && (g === 'plataforma' || g === 'corredor')) { const c = V.emendar(R, D.acervo, Math.round(60 + dif * 45)); if (!c) return null; mapa = c.mapa; partes = c.usados.map(u => u.casas + ' casas de “' + u.de + '”'); }
    else if (g === 'aventura' || g === 'labirinto') { const c = mapaCain(semente, dif, r.semInimigos ? 0 : Math.round(dif * 4 + (g === 'aventura' ? 2 : 1)), R, 2 + i); if (!c) return null; mapa = c.mapa; busca = c.busca || 0; }
    else mapa = G.Generos.gerarFase(g, Object.assign({}, r, { chaves: false, semente, largura: Math.round((g === 'plataforma' ? 60 : 100) + dif * 45), facil: r.facil || dif < 0.34, dificil: r.dificil || dif > 0.8, espinhos: r.espinhos || dif > 0.5 }));
    // o corredor nasce sem inimigos; se a história falou de alguém, ele tem de aparecer no caminho
    if (g === 'corredor' && ideia.vilao && !r.semInimigos) { const m = mapa.slice(), livres = []; for (let y = 1; y < m.length - 1; y++) for (let x = 16; x < m[0].length - 12; x++) if (m[y][x] === '.' && [-2, -1, 0, 1, 2].every(d => m[y + 1][x + d] === '#' && m[y][x + d] !== '^')) livres.push([x, y]); for (let n = 3 + Math.round(dif * 4); n > 0 && livres.length; n--) { const [x, y] = livres.splice(Math.floor(R() * livres.length), 1)[0]; poe(m, x, y, 'E'); for (let i = livres.length - 1; i >= 0; i--) if (Math.abs(livres[i][0] - x) < 9) livres.splice(i, 1); } mapa = m; }
    const f = { nome: NOMES_FASE[Math.min(4, i)][Math.floor(R() * 3)], mapa, fundo: p.paleta.fundo, fundo2: p.paleta.fundo2, camadas: p.mundo.camadas.map(([t, c]) => Object.assign(G.PlayerCamadas.camada(t), { cor: c })) };
    f.objetos = {}; mapa.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] === 'E' || l[x] === 'V') f.objetos[x + ',' + y] = { comp: p.virada.comp && R() < 0.35 + dif * 0.5 && !(l[x] === 'V' && p.virada.comp === 'saltar') ? p.virada.comp : 'andar', vel: Math.round(40 + dif * 45), vida: dif > 0.8 && R() < 0.3 ? 2 : 1 }; });
    return { f, busca, dif, partes };
  }

  // ------------------------------------------------------------------ uma proposta completa
  function proposta(ideia, op, k) { const D = op.pedido || {};
    const R = G.Generos.rng(op.semente + k * 7919 + 1), sorte = l => l[Math.floor(R() * l.length)], r = ideia.regras, dois = ['plataforma', 'corredor', 'aventura', 'labirinto', 'nave'];
    const doTexto = ideia.tipos.filter(t => t.pontos > 0 && dois.includes(t.id)).map(t => t.id); let genero = doTexto[0] || 'plataforma';
    if (k > 0) { const outros = dois.filter(g => !op.usados.includes(g) && g !== genero), segundo = doTexto.find(g => !op.usados.includes(g)); if (segundo) genero = segundo; else if (!ideia.claro || k === 2) genero = outros.length ? sorte(outros) : genero; }
    if (D.genero) genero = D.genero; else if (D.espaco === 'salas' || D.espaco === 'aberto') genero = 'aventura'; else if (D.origem === 'pedacos' && genero === 'nave') genero = 'plataforma';
    const cen = D.cenario || r.cenario || sorte(Object.keys(MUNDOS).filter(c => !op.mundos.includes(c))), viradas = VIRADAS.filter(v => v.bom.includes(genero) && !op.viradas.includes(v.id) && !(r.semInimigos && v.comp)), virada = r.pulosExtras && genero === 'plataforma' ? VIRADAS[1] : sorte(viradas.length ? viradas : VIRADAS.filter(v => v.bom.includes(genero))), total = Math.min(8, D.fases || r.fases || 3);
    const base = G.Generos.projetoDe(genero, Object.assign({}, r, { cenario: cen, fases: 1, meta: { tipo: 'chegada', n: 0 } }), { historia: ideia.texto, semente: op.semente + k, origem: 'PLAYER: criado no modo criativo' });
    Object.assign(base.fisica, virada.fisica); if (r.pulosExtras) base.fisica.pulosExtras = r.pulosExtras;
    // mesmo lugar, outra hora do dia: as três propostas não ficam com a mesma cara
    const hora = k && (D.cenario || r.cenario) ? { fundo: ['', '#241a45', '#8a3f4a'][k], fundo2: ['', '#7a4a86', '#f0a765'][k] } : {}, paleta = Object.assign({}, G.Generos.CENARIOS[cen], hora), [efeito, particulas] = EFEITOS[(op.semente + k) % EFEITOS.length], p = { genero, fases_total: total, paleta, mundo: MUNDOS[cen], virada, pedido: D }, fases = [], provas = [], partes = []; let busca = 0, descartadas = 0;
    base.camera = { zoom: genero === 'labirinto' ? 1.5 : genero === 'nave' || genero === 'corredor' ? 1 : 1.2, suavidade: 6 }; base.particulas = JSON.parse(JSON.stringify(particulas));
    if (r.tempo && !(r.meta && r.meta.tipo === 'tempo')) base.regras.tempo = r.tempo; else if (genero === 'labirinto') base.regras.tempo = 90; else base.regras.tempo = 0;
    const B = (t, a) => { const x = G.BlocosRun.bloco(t); Object.assign(x.args, a); return x; }; base.blocos = virada.blocos ? virada.blocos(B) : []; base.blocos.push({ blocos: [B('ao_comecar'), B('dizer', { t: virada.nome, s: 2 })] });
    base.animacoes = { parado: { dur: 1.6, chaves: [{ t: 0, larg: 1, altura: 1, giro: 0, alt: 0 }, { t: 0.8, larg: 1.05, altura: 0.94, giro: 0, alt: 0 }] } };
    for (let i = 0; i < total; i++) {
      let ok = null;
      for (let q = 0; q < (D.espaco === 'aberto' ? 8 : 14) && !ok; q++) {
        const x = montarFase(p, i, ideia, R, 1 + Math.floor(R() * 1e8)); if (!x) { descartadas++; continue; } busca += x.busca;
        if (q > 8) x.f.mapa = x.f.mapa.map(l => l.replace(/\^/g, '.').replace(/E/g, (c, n) => n % 2 ? '.' : c)); // nas últimas tentativas a fase fica mais leve
        const teste = Object.assign({}, base, { fases: [x.f], faseAtual: 0 }), trilha = [], res = op.provar(teste, D.espaco === 'aberto' ? 200 : 80, trilha); if (!res.ok) { descartadas++; continue; }
        const meta = r.meta && r.meta.tipo === 'moedas' ? r.meta.n || 8 : 0;
        if (meta) { const T = base.tile, m = x.f.mapa, tem = trilha.length ? trilha[trilha.length - 1][3] : 0; let falta = Math.max(0, meta - tem); const pts = trilha.filter((_, n) => n > 5); for (let n = 0; falta > 0 && n < 400; n++) { const c = pts[Math.floor(R() * pts.length)]; if (!c) break; const cx = Math.floor(c[0] / T), cy = Math.floor(c[1] / T); if (m[cy] && m[cy][cx] === '.') { poe(m, cx, cy, 'o'); falta--; } } x.f.regras = { meta: { tipo: 'chegada', n: 0 } }; }
        if (r.meta && r.meta.tipo === 'tempo') { x.f.regras = { meta: { tipo: 'chegada', n: 0 } }; }
        ok = { ...x, res };
      }
      if (!ok) return null; if (fases.some(f => f.nome === ok.f.nome)) ok.f.nome += ' 2'; partes.push(ok.partes); fases.push(ok.f); provas.push({ fase: ok.f.nome, segundos: +ok.res.t.toFixed(1), pontos: ok.res.pontos });
    }
    // objetivo pedido: vale na última fase, somente se o robô também conseguir assim
    let objetivo = 'chegar ao fim de cada fase'; const ult = fases[total - 1];
    if (r.meta && r.meta.tipo === 'moedas') { for (let n = Math.min(r.meta.n || 8, ult.mapa.join('').split('o').length - 1); n >= 1; n--) { ult.regras = { meta: { tipo: 'moedas', n } }; const t = op.provar(Object.assign({}, base, { fases: [ult], faseAtual: 0 }), D.espaco === 'aberto' ? 200 : 80); if (t.ok) { provas[total - 1].segundos = +t.t.toFixed(1); objetivo = 'pegar ' + n + ' ' + (r.item || 'moedas') + ' na última fase'; break; } if (n === 1) { ult.regras = { meta: { tipo: 'chegada', n: 0 } }; } } }
    base.fases = fases; const quem = ideia.heroi || 'gato', lugar = MUNDOS[cen].lugar, vil = ideia.vilao || sorte(['as sombras', 'os guardiões', 'os lobos', 'os invasores']);
    base.nome = sorte([maiuscula(quem) + ' e ' + lugar, virada.nome + ' n' + lugar, 'O segredo d' + lugar.replace(/^o /, 'o ').replace(/^a /, 'a '), maiuscula(quem) + ' contra ' + vil].filter(n => !op.nomes.includes(n))).slice(0, 60); base.heroi = quem; base.inimigoTipo = vil;
    const m = G.PlayerFluxo.mapaPadrao(base), tela = (id, titulo, texto, x) => ({ id, tipo: 'historia', titulo, texto, x, y: 20 }); const ini = m.telas[0]; ini.texto = virada.frase + '\nAperte Enter para começar';
    const abre = tela('abertura', 'Era uma vez…', ideia.texto.replace(/^era uma vez[\s,….]*/i, '').slice(0, 500), 250), meio = tela('meio', 'E então…', sorte(['O pior ainda estava por vir: ' + vil + '.', 'Ninguém tinha ido tão longe. Mas ' + vil + ' também sabia o caminho.', 'Voltar já não era uma opção.']), 250 + Math.floor(total / 2) * 210);
    const troca = (de, quando, nova, volta) => { const l = m.ligacoes.find(x => x.de === de && x.quando === quando), para = l.para; l.para = nova.id; m.telas.push(nova); m.ligacoes.push({ de: nova.id, quando: 'seguir', para }); }; troca('inicio', 'seguir', abre); if (total > 2) troca('fase' + Math.floor(total / 2 + 0.5), 'vencer', meio);
    m.telas.find(t => t.id === 'fim').texto = sorte(['E foi assim que tudo terminou bem.', 'A história acabou. Ou será que começou agora?', 'Valeu a pena cada passo.']); m.telas.forEach(t => { if (t.tipo === 'fase') t.titulo = fases[t.fase].nome; }); base.mapaJogo = m;
    const inventado = ['regra especial: ' + virada.nome, 'nome: ' + base.nome, total + ' fases em dificuldade crescente', 'efeitos: ' + efeito, 'música e textos entre fases']; if (!ideia.claro || genero !== doTexto[0]) inventado.unshift('tipo de jogo: ' + G.Generos.GENEROS[genero].nome); if (!r.cenario && !D.cenario) inventado.push('lugar: ' + lugar); if (!ideia.vilao) inventado.push('inimigo: ' + vil);
    base.sons.musica = true; base.cain = { versao: 'cain-historia/2', pedido: { espaco: D.espaco || '', origem: D.origem || '', dif: D.dif || '' }, partes, semente: op.semente + k, virada: virada.id, genero, cenario: cen, busca, descartadas, provas };
    return { projeto: base, genero, cenario: cen, virada, objetivo, provas, busca, descartadas, inventado, partes, ousadia: ['Fiel à história', 'Com uma surpresa', 'Criatividade extrema'][k] };
  }
  async function criar(texto, o) {
    const ideia = entender(texto); if (ideia.texto.length < 10) throw Error('Escreva pelo menos uma frase.');
    const op = { semente: o.semente || 1, provar: o.provar, usados: [], mundos: [], viradas: [], nomes: [] }, lista = [];
    for (let k = 0; k < 3; k++) {
      if (o.aoAndar) o.aoAndar(k); await new Promise(r => setTimeout(r, 0)); let p = null; for (let q = 0; q < 3 && !p; q++) p = proposta(ideia, { ...op, semente: op.semente + q * 104729 }, k);
      if (!p) continue; lista.push(p); op.nomes.push(p.projeto.nome); op.usados.push(p.genero); op.mundos.push(p.cenario); op.viradas.push(p.virada.id);
    }
    return { ideia, propostas: lista };
  }
  G.PlayerCainHistoria = { entender, criar, proposta, VIRADAS, MUNDOS, NOMES_FASE };
})(typeof window !== 'undefined' ? window : globalThis);

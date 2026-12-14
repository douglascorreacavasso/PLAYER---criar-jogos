// PLAYER · blocos de lógica: definições e execução (Claude, 02/12/2026). Usado pelo editor de blocos e pelo jogo exportado.
// Um roteiro = lista de pilhas; cada pilha começa com um bloco de evento ("quando…") e segue com ações.
'use strict';
(function (G) {
  const TECLAS = { esq: '← esquerda', dir: '→ direita', cima: '↑ cima', baixo: '↓ baixo', pulo: 'Espaço', acao: 'X' };
  const SONS = { pulo: 'pulo', moeda: 'moeda', dano: 'dano', vitoria: 'vitória', tiro: 'tiro', chave: 'chave', vida: 'vida' };
  const DEF = {
    // eventos (chapéu)
    ao_comecar: { cat: 'eventos', tipo: 'evento', texto: 'quando o jogo começar', ev: 'comecar' },
    ao_tecla: { cat: 'eventos', tipo: 'evento', texto: 'quando apertar {k}', args: { k: 'pulo' }, opcoes: { k: TECLAS } },
    ao_moeda: { cat: 'eventos', tipo: 'evento', texto: 'quando pegar moeda', ev: 'moeda' },
    ao_inimigo: { cat: 'eventos', tipo: 'evento', texto: 'quando derrotar inimigo', ev: 'inimigo' },
    ao_dano: { cat: 'eventos', tipo: 'evento', texto: 'quando levar dano', ev: 'dano' },
    ao_pulo: { cat: 'eventos', tipo: 'evento', texto: 'quando pular', ev: 'pulo' },
    ao_chegar: { cat: 'eventos', tipo: 'evento', texto: 'quando vencer', ev: 'chegada' },
    a_cada: { cat: 'eventos', tipo: 'evento', texto: 'a cada {n} segundos', args: { n: 5 } },
    // movimento
    mover: { cat: 'movimento', tipo: 'acao', texto: 'andar {n} passos para {dir}', args: { n: 10, dir: 'direita' }, opcoes: { dir: { direita: 'direita', esquerda: 'esquerda', cima: 'cima', baixo: 'baixo' } } },
    pular: { cat: 'movimento', tipo: 'acao', texto: 'pular' },
    ir_inicio: { cat: 'movimento', tipo: 'acao', texto: 'voltar ao início' },
    velocidade: { cat: 'movimento', tipo: 'acao', texto: 'velocidade = {v}', args: { v: 260 } },
    gravidade: { cat: 'movimento', tipo: 'acao', texto: 'gravidade = {v}', args: { v: 1200 } },
    forca_pulo: { cat: 'movimento', tipo: 'acao', texto: 'força do pulo = {v}', args: { v: 700 } },
    pulos_extras: { cat: 'movimento', tipo: 'acao', texto: 'pulos no ar = {n}', args: { n: 1 } },
    // aparência e som
    dizer: { cat: 'aparencia', tipo: 'acao', texto: 'dizer {t} por {s} s', args: { t: 'Oi!', s: 2 } },
    cor_gato: { cat: 'aparencia', tipo: 'acao', texto: 'cor do herói {c}', args: { c: '#9fc5e8' }, cor: true },
    cor_fundo: { cat: 'aparencia', tipo: 'acao', texto: 'cor do céu {c}', args: { c: '#2a3350' }, cor: true },
    tremer: { cat: 'aparencia', tipo: 'acao', texto: 'tremer a tela' },
    som: { cat: 'aparencia', tipo: 'acao', texto: 'tocar som {nome}', args: { nome: 'moeda' }, opcoes: { nome: SONS } },
    // regras
    pontos: { cat: 'regras', tipo: 'acao', texto: 'somar {n} pontos', args: { n: 10 } },
    vida: { cat: 'regras', tipo: 'acao', texto: 'somar {n} vidas', args: { n: 1 } },
    vencer: { cat: 'regras', tipo: 'acao', texto: 'vencer o jogo' },
    perder: { cat: 'regras', tipo: 'acao', texto: 'perder o jogo' },
    // controle
    esperar: { cat: 'controle', tipo: 'acao', texto: 'esperar {s} s', args: { s: 1 } },
    repetir: { cat: 'controle', tipo: 'c', texto: 'repetir {n} vezes', args: { n: 5 } },
    sempre: { cat: 'controle', tipo: 'c', texto: 'sempre' },
    se: { cat: 'controle', tipo: 'c', texto: 'se {q} {op} {v}', args: { q: 'pontos', op: '>', v: 50 },
      opcoes: { q: { pontos: 'pontos', vidas: 'vidas', moedas: 'moedas', tempo: 'tempo (s)', no_chao: 'está no chão', tocando: 'tocando inimigo', tecla_pulo: 'Espaço apertado' }, op: { '>': '>', '<': '<', '=': '=', sim: 'é verdade' } } },
  };
  const CATS = { eventos: { nome: 'Eventos', cor: '#e8c872' }, movimento: { nome: 'Movimento', cor: '#8fb8e8' }, aparencia: { nome: 'Aparência e som', cor: '#c4a5e8' },
    regras: { nome: 'Regras', cor: '#9fd3b4' }, controle: { nome: 'Controle', cor: '#f0b48a' } };

  function bloco(tipo) { const d = DEF[tipo]; const b = { tipo, args: Object.assign({}, d.args || {}) }; if (d.tipo === 'c') b.filhos = []; return b; }
  function num(v, padrao) { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : padrao; }

  function cond(b, api) {
    const a = b.args, s = api.sensor;
    if (a.q === 'no_chao') return s.noChao();
    if (a.q === 'tocando') return s.tocandoInimigo();
    if (a.q === 'tecla_pulo') return s.tecla('pulo');
    const val = { pontos: s.pontos(), vidas: s.vidas(), moedas: s.moedas(), tempo: s.tempo() }[a.q] || 0, v = num(a.v, 0);
    if (a.op === '>') return val > v; if (a.op === '<') return val < v; if (a.op === '=') return Math.round(val) === Math.round(v); return !!val;
  }

  function* rodar(lista, api, cont) {
    for (const b of lista) {
      if (++cont.n > 500) { cont.n = 0; yield 0; }
      const a = b.args || {}, A = api.acoes;
      switch (b.tipo) {
        case 'mover': { const n = Math.max(-2000, Math.min(2000, num(a.n, 10))); const passos = Math.max(1, Math.round(Math.abs(n) / 4)); for (let i = 0; i < passos; i++) { A.moverPara(a.dir, n / passos * 1.0); if (i % 3 === 2) yield 0; } break; }
        case 'pular': A.pular(); break;
        case 'ir_inicio': A.irInicio(); break;
        case 'velocidade': A.velocidade(Math.max(20, Math.min(900, num(a.v, 210)))); break;
        case 'gravidade': A.gravidade(Math.max(0, Math.min(5000, num(a.v, 1700)))); break;
        case 'forca_pulo': A.pulo(Math.max(100, Math.min(2000, num(a.v, 600)))); break;
        case 'pulos_extras': A.pulosExtras(Math.max(0, Math.min(5, Math.round(num(a.n, 1))))); break;
        case 'dizer': A.dizer(a.t, Math.max(0.3, Math.min(30, num(a.s, 2)))); break;
        case 'cor_gato': A.corJogador(a.c); break;
        case 'cor_fundo': A.corFundo(a.c); break;
        case 'tremer': A.tremer(); break;
        case 'som': A.som(a.nome); break;
        case 'pontos': A.pontos(Math.round(num(a.n, 10))); break;
        case 'vida': A.vida(Math.round(num(a.n, 1))); break;
        case 'vencer': A.vencer(); return;
        case 'perder': A.perder(); return;
        case 'esperar': yield Math.max(0, Math.min(60, num(a.s, 1))); break;
        case 'repetir': { const n = Math.max(0, Math.min(1000, Math.round(num(a.n, 5)))); for (let i = 0; i < n; i++) { yield* rodar(b.filhos || [], api, cont); yield 0; } break; }
        case 'sempre': for (;;) { yield* rodar(b.filhos || [], api, cont); yield 0; }
        case 'se': if (cond(b, api)) yield* rodar(b.filhos || [], api, cont); break;
      }
    }
  }

  // pilhas -> roteiro que o motor entende
  function compilar(pilhas) {
    const r = { __teclas: {}, __cada: [] };
    for (const p of pilhas || []) {
      const lista = p.blocos || []; if (!lista.length) continue;
      const topo = lista[0], d = DEF[topo.tipo]; if (!d || d.tipo !== 'evento') continue;
      const corpo = lista.slice(1); const f = api => rodar(corpo, api, { n: 0 });
      if (topo.tipo === 'ao_tecla') (r.__teclas[topo.args.k] = r.__teclas[topo.args.k] || []).push(f);
      else if (topo.tipo === 'a_cada') r.__cada.push({ n: Math.max(0.2, num(topo.args.n, 5)), fs: [f] });
      else (r[d.ev] = r[d.ev] || []).push(f);
    }
    return r;
  }
  // texto legível (para o professor e para "ver como texto")
  function comoTexto(pilhas) {
    const linha = (b, ind) => {
      const d = DEF[b.tipo]; if (!d) return '';
      let t = d.texto.replace(/\{(\w+)\}/g, (_, k) => { const v = (b.args || {})[k]; return d.opcoes && d.opcoes[k] ? (d.opcoes[k][v] || v) : v; });
      let s = '  '.repeat(ind) + t + '\n';
      if (b.filhos) { for (const f of b.filhos) s += linha(f, ind + 1); s += '  '.repeat(ind) + 'fim\n'; }
      return s;
    };
    return (pilhas || []).map(p => (p.blocos || []).map((b, i) => linha(b, i ? 1 : 0)).join('')).join('\n');
  }
  function contar(pilhas, tipo) { let n = 0; const ver = l => { for (const b of l || []) { if (b.tipo === tipo) n++; ver(b.filhos); } }; for (const p of pilhas || []) ver(p.blocos); return n; }
  function pilhaCom(pilhas, evento, acao) { return (pilhas || []).some(p => p.blocos && p.blocos[0] && p.blocos[0].tipo === evento && contar([{ blocos: p.blocos.slice(1) }], acao) > 0); }

  G.BlocosRun = { DEF, CATS, TECLAS, bloco, compilar, comoTexto, contar, pilhaCom };
})(typeof window !== 'undefined' ? window : globalThis);

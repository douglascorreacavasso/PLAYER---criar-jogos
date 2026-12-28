// PLAYER · robô que procura um jeito de terminar a fase de lado (plataforma e corredor).
// Ele tenta, volta atrás quando morre e tenta de outro jeito. No fim, repete a jogada inteira num jogo novo: só essa repetição vale como prova.
'use strict';
(function (G) {
  const COPIA = o => Object.assign({}, o);
  function foto(jogo) { const s = jogo.estado; return { v: { t: s.t, pontos: s.pontos, vidas: s.vidas, moedas: s.moedas, chaves: s.chaves, combo: s.combo, comboT: s.comboT, quadros: s.quadros, tremor: s.tremor, fim: null }, j: COPIA(s.j), cam: COPIA(s.cam), ini: s.inimigos.map(COPIA), l: jogo.grade.l.map(r => r.slice()), ent: COPIA(jogo.entrada) }; }
  function voltar(jogo, f) { const s = jogo.estado; Object.assign(s, f.v); Object.assign(s.j, f.j); Object.assign(s.cam, f.cam); s.inimigos = f.ini.map(COPIA); s.tiros = []; s.falas = []; s.registro.length = 0; f.l.forEach((r, y) => { jogo.grade.l[y] = r.slice(); }); for (const k in jogo.entrada) delete jogo.entrada[k]; Object.assign(jogo.entrada, f.ent); }
  // jeitos de agir a partir do chão: [andar, quadros segurando o pulo, quadros mínimos]
  const JEITOS = { anda: [1, 0, 5], longo: [1, 40, 8], medio: [1, 11, 8], curto: [1, 4, 6], espera: [0, 0, 14], cima: [0, 40, 8], tras: [-1, 0, 8], trasPulo: [-1, 40, 8] };

  // devolve { entradas, quedas } quando acha; { quedas, motivo } quando não acha dentro do limite de quadros
  function procurar(criarJogo, o) {
    o = o || {}; const jogo = criarJogo(), s = jogo.estado, T = jogo.tile, P = jogo.projeto, corre = P.genero === 'corredor', limite = o.quadros || 40000, tempoMax = (o.segundos || 80) * 60, quedas = [], vistos = new Set();
    jogo.disparar('comecar'); const vidas = () => s.vidas; let gasto = 0, feitas = []; const pilha = [];
    const naGrade = (x, y) => (jogo.grade.l[y] && jogo.grade.l[y][x]) || '.', firme = c => '#B=D'.includes(c);
    function ordem() {
      const j = s.j, f = Math.floor((j.x + j.w + 5) / T), pe = Math.floor((j.y + j.h + 2) / T), corpo = Math.floor((j.y + j.h / 2) / T);
      const perigo = '#BD'.includes(naGrade(f, corpo)) || !firme(naGrade(f, pe)) || [0, 1].some(d => naGrade(f + d, corpo) === '^' || naGrade(f + d, pe) === '^') || s.inimigos.some(e => e.vivo && e.x > j.x && e.x - j.x < T * 2.4 && Math.abs(e.y - j.y) < T * 1.5);
      const l = perigo ? ['longo', 'medio', 'curto', 'anda'] : ['anda', 'longo', 'medio', 'curto']; return corre ? l : [...l, 'espera', 'cima', 'trasPulo', 'tras'];
    }
    function chave() { const j = s.j, meio = T / 2; return Math.round(j.x / meio) + ',' + Math.round(j.y / meio) + ',' + Math.round(j.vx / 70) + ',' + s.chaves + ',' + s.moedas + ',' + (s.inimigos.some(e => e.vivo && Math.abs(e.x - j.x) < T * 7) ? Math.floor(s.t * 4) : 0); }
    // anda até poder decidir de novo; false quando perdeu vida, ficou preso ou passou do tempo
    function agir(nome) {
      const [lado, segura, minimo] = JEITOS[nome], v0 = vidas(); let q = 0;
      for (; q < 240; q++) {
        const e = jogo.entrada; e.dir = lado > 0; e.esq = lado < 0; e.pulo = q < segura; e.cima = e.baixo = e.acao = false; const x = s.j.x + s.j.w / 2, y = s.j.y + s.j.h / 2;
        jogo.passo(); gasto++; feitas.push((lado + 1) | (e.pulo ? 4 : 0));
        if (s.fim) { if (s.fim.venceu) return 'venceu'; quedas.push([x, y]); return false; } if (s.vidas < v0) { quedas.push([x, Math.min(y, (jogo.grade.h - 0.5) * T)]); return false; } if (feitas.length > tempoMax) return false;
        if (q + 1 >= minimo && s.j.chao) return true;
      }
      return true;
    }
    const novo = () => { const k = chave(); if (vistos.has(k)) return false; vistos.add(k); pilha.push({ f: foto(jogo), n: feitas.length, op: ordem() }); return true; };
    while (!s.j.chao && gasto < 200) { for (const k of ['dir', 'esq', 'pulo']) jogo.entrada[k] = false; jogo.passo(); gasto++; feitas.push(1); if (s.fim) return { quedas, motivo: s.fim.motivo }; }
    novo(); let longe = s.j.x;
    while (pilha.length && gasto < limite) {
      const no = pilha[pilha.length - 1]; if (!no.op.length) { pilha.pop(); continue; }
      voltar(jogo, no.f); feitas.length = no.n; const r = agir(no.op.shift()); if (s.j.x > longe && r) longe = s.j.x;
      if (r === 'venceu') return { entradas: feitas.slice(), quedas, gasto };
      if (r) novo();
    }
    return { quedas, gasto, longe, motivo: pilha.length ? 'não achei um jeito de passar da coluna ' + Math.floor(longe / T) : 'não há caminho depois da coluna ' + Math.floor(longe / T) };
  }
  // repete a jogada em um jogo novo e anota o caminho
  function repetir(criarJogo, entradas, trilha) {
    const jogo = criarJogo(), s = jogo.estado; jogo.disparar('comecar');
    for (let k = 0; k < entradas.length && !s.fim; k++) { const v = entradas[k], e = jogo.entrada, lado = (v & 3) - 1; e.dir = lado > 0; e.esq = lado < 0; e.pulo = !!(v & 4); e.cima = e.baixo = e.acao = false; jogo.passo(); if (trilha && k % 6 === 0) trilha.push([s.j.x + s.j.w / 2, s.j.y + s.j.h / 2, s.vidas, s.moedas, s.t]); }
    return jogo;
  }
  const api = { procurar, repetir }; if (typeof module === 'object' && module.exports) module.exports = api; G.PlayerRobo = api;
})(typeof window !== 'undefined' ? window : globalThis);

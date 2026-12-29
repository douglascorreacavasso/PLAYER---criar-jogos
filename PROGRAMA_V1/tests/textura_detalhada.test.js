// Textura detalhada, elementos e moldura das mesas.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), W = f => path.join(__dirname, '../web', f);
const D = require(W('detalhe.js')); globalThis.PlayerDetalhe = D; let n = 0; const ok = (v, m) => { n++; assert(v, m); };
for (const m of Object.keys(D.MATERIAIS)) { const t = D.textura(m, 'floresta', 3), N = t.n; let min = 9, max = -9, dentro = 0, borda = 0; for (let i = 0; i < t.h.length; i++) { ok.length; min = Math.min(min, t.h[i]); max = Math.max(max, t.h[i]); if (!Number.isFinite(t.h[i]) || !Number.isFinite(t.c[i * 3])) throw Error(m + ' com número inválido'); }
  ok(max - min > .15, m + ' tem relevo'); for (let y = 0; y < N; y++) { borda += Math.abs(t.h[y * N] - t.h[y * N + N - 1]) + Math.abs(t.h[y] - t.h[(N - 1) * N + y]); for (const x of [40, 90, 150]) dentro += (Math.abs(t.h[y * N + x] - t.h[y * N + x - 1]) + Math.abs(t.h[x * N + y] - t.h[(x - 1) * N + y])) / 3; }
  ok(borda < dentro * 2.2 + N * .03, m + ' emenda nas bordas: ' + (borda / N).toFixed(3) + ' contra ' + (dentro / N).toFixed(3)); }
for (const t of Object.keys(D.TEMAS)) { const r = D.receita(t, 5), c = D.completa(r); ok(D.MATERIAIS[c.chao] && D.MATERIAIS[c.bloco], t); ok(D.FUNDOS[t], 'fundo ' + t); assert.deepStrictEqual(D.completa(c), c); n++; }
{ const c = D.completa({ tema: 'nada', chao: '<b>', bloco: 'x', topo: 'y', semente: 'z' }); ok(c.tema === 'floresta' && D.MATERIAIS[c.chao] && D.MATERIAIS[c.bloco] && c.semente >= 0, 'receita estragada é consertada'); }
// o jogo exportado leva o detalhe junto, e só quando usa
const E = require(W('engines/game_export.js')), req = p => (E.required || globalThis.PlayerGameExport.required)(p);
const f2 = d => ({ genero: 'plataforma', dimensao: '2d', fases: [{ mapa: ['...'] }, { mapa: ['...'], ...(d ? { detalhe: D.receita('neve', 1) } : {}) }] }), f3 = d => ({ genero: '3d', dimensao: '3d', mundo3d: { objetos: [], ...(d ? { detalhe: D.receita('neve', 1) } : {}) } });
for (const [f, antes] of [[f2, 'jogo_extra.js'], [f3, 'mundo3d.js']]) { const a = req(f(true)), b = req(f(false)); ok(a.includes('detalhe.js') && a.indexOf('detalhe.js') < a.indexOf(antes), 'exporta detalhe antes de ' + antes); ok(!b.includes('detalhe.js'), 'não leva peso à toa'); }
// elementos: todos os tipos desenham algo e dão a volta sem pulo
const L = require(W('elementos_core.js')); let tipos = 0;
for (const [el, d] of Object.entries(L.ELEMENTOS)) for (const tipo of Object.keys(d.tipos)) { tipos++; const q = L.receita({ el, tipo, semente: 4 }), S = 48, a = L.quadro(q, S, 0), soma = v => { let s = 0; for (let i = 3; i < v.length; i += 4) s += v[i]; return s; }, dif = (x, y) => { let s = 0; for (let i = 3; i < x.length; i += 4) s += Math.abs(x[i] - y[i]); return s; }; const meio = L.quadro(q, S, .4); ok(soma(meio) > 0, el + '/' + tipo + ' aparece'); if (!L.umaVez(q) && el !== 'raio') ok(dif(L.quadro(q, S, .999), a) <= Math.max(dif(L.quadro(q, S, .04), a) * 1.6, S * S * 9), el + '/' + tipo + ' emenda a volta'); }
ok(tipos === 24, tipos + ' tipos');
// páginas: tudo que a mesa usa está carregado na ordem certa e cada mesa tem uma área só
const html = fs.readFileSync(W('index.html'), 'utf8'), pos = f => html.indexOf('src="' + f + '"'); for (const [a, b] of [['detalhe.js', 'detalhe_mesa.js'], ['elementos_core.js', 'elementos_mesa.js'], ['bancada.js', 'detalhe_mesa.js'], ['app.js', 'detalhe_mesa.js']]) ok(pos(a) > 0 && pos(a) < pos(b), a + ' antes de ' + b);
const areas = fs.readFileSync(W('areas.js'), 'utf8'); for (const m of ['chao_paredes', 'efeitos_elementos']) ok(areas.split("'" + m + "'").length === 2, m + ' em uma área só');
console.log('textura_detalhada: ' + n + ' conferências passaram');

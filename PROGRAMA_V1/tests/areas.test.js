'use strict';
// Toda mesa registrada precisa estar em uma área, e a casca precisa dos arquivos que ligam Início, Aulas e Tutorial.
const assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),web=path.join(__dirname,'../web');
const A=require('../web/areas.js'),html=fs.readFileSync(path.join(web,'index.html'),'utf8');
const ids=fs.readdirSync(web).filter(f=>f.endsWith('.js')).flatMap(f=>[...fs.readFileSync(path.join(web,f),'utf8').matchAll(/App\.mesa\('([a-z0-9_]+)'/g)].map(m=>m[1]));
const nas=A.lista.flatMap(a=>a.mesas);
assert(ids.length>=29);assert.deepStrictEqual([...ids].sort(),[...nas].sort());assert.strictEqual(new Set(nas).size,nas.length);
assert.strictEqual(A.de('mesa_nova'),'laboratorio');
const cena=A.ordenar('cena',ids);assert.strictEqual(A.primeira('cena',cena,{genero:'3d'}),'m3d');assert.strictEqual(A.primeira('cena',cena,{mechanics:{}}),'modelo_config');assert.strictEqual(A.primeira('cena',cena,{genero:'plataforma'}),'m2d');
for(const id of ['areas','trilho','palco','nome-projeto','estado-salvo','bt-inicio','bt-aulas','bt-tutorial','bt-manual','bt-salvar','bt-testar','teste-area','player-update-check'])assert(html.includes(`id="${id}"`),id);
assert(html.indexOf('areas.js')<html.indexOf('"app.js"'));assert(html.indexOf('player_padrao.js')>html.indexOf('"tour.js"'));
assert(fs.readFileSync(path.join(web,'player_padrao.js'),'utf8').includes('G.PlayerPadrao = {'));
console.log('areas ok');

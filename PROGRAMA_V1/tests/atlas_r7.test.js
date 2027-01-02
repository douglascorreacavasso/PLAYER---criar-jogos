'use strict';
const assert=require('node:assert/strict');
const {deck,city,fits}=require('../web/atlas_r7.js');
const catalog=require('../../experiencias/atlas_r7.json');
assert.equal(Object.keys(catalog).length,225);
assert.equal(Object.entries(catalog).filter(([id])=>id==='01.01'||!/^0[1234567]\./.test(id)).flatMap(([,r])=>r.prototipos).length,98);
const {chapters}=require('../web/engines/tide.js');
assert.equal(chapters.length,8);
chapters.forEach((c,i)=>assert.deepEqual(catalog['03.0'+(i+1)].prototipos,c.slice(0,3)));
assert.equal(Object.values(catalog).filter(r=>!r.prototipos.length).length,126);
const C=require('../web/engines/quay');
C.zones.forEach((r,i)=>assert.deepEqual(catalog[C.id(i)].prototipos,C.modes[i].map(m=>r[0]+' · '+m)));
assert.equal(Object.values(catalog).flatMap(r=>r.prototipos).length,299);
assert.deepEqual(catalog['WEB-019'].prototipos,require('../web/engines/vila19').levels.map(c=>'Vila das Nascentes · '+c[0]));
assert.deepEqual(catalog['WEB-018'].prototipos,require('../web/engines/trilha18').levels.map(c=>'Refúgio da Neblina · '+c[0]));
assert.deepEqual(catalog['WEB-048'].prototipos,require('../web/engines/frota48').levels.map(c=>'Barcas do Açor · '+c[0]));
assert.deepEqual(catalog['WEB-017'].prototipos,require('../web/engines/voo17').routes.map(c=>'Correio das Brumas · '+c[0]));
assert.deepEqual(catalog['WEB-016'].prototipos,require('../web/engines/doca16').levels.map(c=>'Oficina das Marés · '+c[0]));
assert.deepEqual(catalog['WEB-015'].prototipos,require('../web/engines/garden15').modes.map(c=>'Sítio das Andorinhas · '+c[0]));
assert.deepEqual(catalog['WEB-014'].prototipos,require('../web/engines/bay14').modes.map(c=>'Baía das Acácias · '+c[0]));
for(const [id,title,missions] of require('../web/engines/fronts').games)
 assert.deepEqual(catalog[id].prototipos,missions.map(m=>title+' · '+m));
assert.deepEqual(catalog['WEB-012'].prototipos,require('../web/engines/beacon').modes.map(c=>'Farol de Âmbar · '+c[0]));
assert.deepEqual(catalog['WEB-011'].prototipos,require('../web/engines/delta').modes.map(c=>'Cartas do Estuário · '+c[0]));
assert.deepEqual(catalog['WEB-051'].prototipos,require('../web/engines/valley').modes.map(c=>'A Guarda do Vale · '+c[0]));
assert.deepEqual(catalog['WEB-010'].prototipos,require('../web/engines/boreal').modes.map(c=>'Vigília Boreal · '+c[0]));
assert.deepEqual(catalog['WEB-009'].prototipos,require('../web/engines/amber').modes.map(c=>'Orla de Âmbar · '+c[0]));
assert.deepEqual(catalog['WEB-008'].prototipos,require('../web/engines/lunar').modes.map(c=>'Sal da Lua · '+c[0]));
assert.deepEqual(catalog['WEB-053'].prototipos,require('../web/engines/drama').stories.map(c=>'Duas Margens · '+c.title));
assert.deepEqual(catalog['WEB-007'].prototipos,require('../web/engines/rail').stories.map(c=>'O Último Ramal · '+c.title));
assert.deepEqual(catalog['WEB-006'].prototipos,require('../web/engines/house').cases.map(c=>'A Casa das Marés · '+c[0]));
assert.deepEqual(catalog['WEB-005'].prototipos,require('../web/engines/royale').modes.map(m=>'Ilha do Vento · '+m));
assert.deepEqual(catalog['WEB-004'].prototipos,require('../web/engines/flight').modes.map(m=>'Asa de Cobre · '+m));
assert.deepEqual(catalog['WEB-003'].prototipos,require('../web/engines/farol').modes.map(m=>'Farol de Sal · '+m));
const B=require('../web/engines/blades');
B.zones.forEach((r,i)=>assert.deepEqual(catalog[B.id(i)].prototipos,B.modes.map(m=>r[0]+' · '+m)));
const order=require('../web/engines/order');
order.places.forEach((c,i)=>assert.deepEqual(catalog['07.0'+(i+1)].prototipos,order.modes.map(m=>c[0]+' · '+m)));
const salvage=require('../web/engines/salvage');
salvage.zones.forEach((c,i)=>assert.deepEqual(catalog[salvage.id(i)].prototipos,salvage.modes.map(m=>c[0]+' · '+m)));
const A=require('../web/engines/archive');
A.cases.forEach((c,i)=>assert.deepEqual(catalog['05.0'+(i+1)].prototipos,A.modes.map(m=>c[0]+' · '+m)));
const V=require('../web/engines/veil');
V.scenes.forEach((c,i)=>assert.deepEqual(catalog['04.0'+(i+1)].prototipos,V.modes.map(m=>c[0]+' · '+m)));
for(const size of [6,8,10])for(const mode of [0,1,2]){
 const d=deck(mode,size,()=>.99);
 d.pick(0);d.pick(0);assert.deepEqual(d.open,[0]);
 d.pick(1);d.pick(2);assert.deepEqual(d.open,[0,1]);
 d.step(.7);
 assert.equal(d.turn,mode===2?1:0);
 assert.equal(d.cards[0],mode===1?d.cols-1:0);
 for(let i=0;i<size;i++){
  d.pick(d.cards.indexOf(i));d.pick(d.cards.lastIndexOf(i));d.step(.7);
 }
 assert.ok(d.end);assert.equal(d.found.size,2*size);
 assert.equal(d.points[d.turn],size);
}
const timed=deck(1,8);timed.step(90);timed.pick(0);assert.deepEqual(timed.open,[]);
assert.ok(!fits({x:0,y:0,r:10},{x:5,y:0,r:6}));
assert.ok(fits({x:0,y:0,r:10},{x:3,y:0,r:6}));
const duel=city(5);
Object.assign(duel.actors[0],{r:35,points:50});
Object.assign(duel.actors[1],{x:360,y:225,points:12});
duel.step(1/60);assert.equal(duel.actors[1].alive,false);
assert.equal(duel.actors[1].points,0);
assert.equal(duel.actors.reduce((sum,a)=>sum+a.points,0),62+duel.items.filter(t=>t.gone).reduce((n,t)=>n+t.value,0));
for(let mode=3;mode<=5;mode++){
 const s=city(mode),a=s.actors[0];
 for(let i=0;i<18000&&!s.end;i++){
  const cost=t=>Math.hypot(a.x-t.x,a.y-t.y)/Math.sqrt(t.value);
  const t=s.items.filter(t=>!t.gone&&t.r<a.r&&(mode!==4||t.type!=='tree')).sort((x,y)=>cost(x)-cost(y))[0];
  s.step(1/60,t?t.x-a.x:0,t?t.y-a.y:0);
 }
 console.log(mode,s.end,s.time,s.trees,s.actors.map(a=>a.points));
 assert.equal(s.end,'Vitória');
 assert.equal(s.actors.reduce((n,a)=>n+a.points,0),mode===4?288:336);
 const result=JSON.stringify(s);s.step(1/60,1,0);assert.equal(JSON.stringify(s),result);
}

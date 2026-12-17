'use strict';
const assert=require('node:assert/strict'),N=require('../web/engines/npc_navigation.js'),O=require('../web/engines/npc_objectives.js');
const grid=Array.from({length:8},()=>'.'.repeat(12));
const actors=Array.from({length:32},(_,i)=>({id:'n'+i,x:i%12,y:Math.floor(i/12),hp:10}));
const initial={tick:0,actors,collected:[]},items=Array.from({length:12},(_,i)=>({id:'gem'+i,target:{x:i,y:7}}));
let t=initial,events=0;
for(let i=0;i<200;i++){
 const p=O.planMission(N,grid,t,items);
 assert.equal(new Set(p.reservations.map(r=>r.itemId)).size,p.reservations.length);
 assert.equal(new Set(p.reservations.map(r=>r.actorId)).size,p.reservations.length);
 t=O.stepTeam(N,grid,t,p.goals);events+=t.events.filter(e=>e.type==='pickup').length;
 assert.equal(new Set(t.actors.map(a=>a.x+','+a.y)).size,32);
}
assert.equal(events,12);assert.equal(t.collected.length,12);assert.equal(O.planMission(N,grid,t,items).finished,true);
assert.deepEqual(initial,{tick:0,actors,collected:[]});
const blocked=O.planMission(N,['.#.'],{tick:0,actors:[{id:'A',x:0,y:0,hp:1}],collected:[]},[{id:'b',target:{x:2,y:0}}]);
assert.deepEqual(blocked.unassigned,['b']);assert.equal(blocked.finished,false);
assert.throws(()=>O.planMission(N,grid,initial,[items[0],items[0]]));
assert.throws(()=>O.planMission(N,grid,initial,[{id:'x',target:{x:-1,y:0}}]));
console.log('R25: 6400 passos de NPCs (32 x 200), 12 itens únicos, reservas exclusivas e missão concluída');

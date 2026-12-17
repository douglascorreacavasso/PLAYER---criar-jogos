'use strict';
const assert=require('node:assert/strict'),N=require('../web/engines/npc_navigation.js'),O=require('../web/engines/npc_objectives.js');
const grid=['.......','.###...','.......'],initial={tick:0,actors:[{id:'A',x:0,y:0,hp:10},{id:'B',x:6,y:2,hp:10}],collected:[]};
const pickup={type:'pickup',id:'gem',target:{x:5,y:0}},patrol={type:'patrol',points:[{x:6,y:0},{x:6,y:2}]};
function run(goals){let s=initial,events=[];for(let i=0;i<1000;i++){s=O.stepTeam(N,grid,s,goals);events.push(...s.events);assert.equal(new Set(s.actors.map(a=>a.x+','+a.y)).size,2);assert.ok(s.actors.every(a=>grid[a.y][a.x]!== '#'));}return {s,events};}
const a=run([pickup,patrol]);assert.deepEqual(a.s.collected,['item:gem']);assert.equal(a.events.filter(e=>e.type==='pickup').length,1);assert.deepEqual(a,run([pickup,patrol]));
const b=run([pickup,pickup]);assert.equal(b.events.filter(e=>e.type==='pickup').length,1);
assert.deepEqual(initial,{tick:0,actors:[{id:'A',x:0,y:0,hp:10},{id:'B',x:6,y:2,hp:10}],collected:[]});
const narrow={tick:0,actors:[{id:'A',x:0,y:0,hp:10},{id:'B',x:1,y:0,hp:10}],collected:[]};
const swap=O.stepTeam(N,['..'],narrow,[{type:'go',target:{x:1,y:0}},{type:'go',target:{x:0,y:0}}]);assert.deepEqual(swap.actors.map(a=>a.x),[0,1]);assert.ok(swap.actors.every(a=>a.status==='bloqueado'));
assert.throws(()=>O.stepTeam(N,grid,{...initial,actors:[initial.actors[0],{...initial.actors[0],id:'B'}]},[pickup,pickup]));
assert.throws(()=>O.stepTeam(N,grid,initial,[pickup]));
console.log('R24: 3000 passos de equipe, replay, coleta única, paredes, ocupação e corredor estreito aprovados');

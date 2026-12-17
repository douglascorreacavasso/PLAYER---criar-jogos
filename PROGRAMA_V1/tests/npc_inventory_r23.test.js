'use strict';
const assert=require('node:assert/strict'),N=require('../web/engines/npc_navigation.js'),O=require('../web/engines/npc_objectives.js');
const grid=['.......','.###...','.......'],start={x:0,y:1,hp:10},target={x:5,y:1};
const a={type:'pickup',target,id:'a'},b={...a,id:'b'},initial={npc:start,collected:[]};
let r=initial,events=0;
for(let i=0;i<1000;i++){r=O.stepRuntime(N,grid,r,a);events+=Number(r.npc.event==='pickup');}
assert.equal(events,1);assert.deepEqual(r.collected,['item:a']);assert.deepEqual(initial,{npc:start,collected:[]});
r=O.stepRuntime(N,grid,r,b);assert.equal(r.npc.event,'pickup');
r=O.stepRuntime(N,grid,r,a);assert.equal(r.npc.event,null);assert.equal(r.npc.status,'item já coletado');
r=O.stepRuntime(N,grid,{...r,npc:O.reset(r.npc)},a);assert.equal(r.npc.event,null);assert.deepEqual(r.collected,['item:a','item:b']);
r=O.stepRuntime(N,grid,r,{type:'pickup',target});assert.equal(r.npc.event,'pickup');assert.equal(r.collected.length,3);
r=O.stepRuntime(N,grid,{...r,npc:O.reset(r.npc)},{type:'pickup',target});assert.equal(r.npc.event,null);
let blocked=O.stepRuntime(N,['#'],{npc:{x:0,y:0,hp:1},collected:[]},{type:'pickup',target:{x:0,y:0}});
assert.equal(blocked.npc.status,'bloqueado');assert.deepEqual(blocked.collected,[]);
assert.throws(()=>O.stepRuntime(N,grid,{npc:start,collected:['x','x']},a));
assert.equal(O.stepRuntime(N,grid,{...r,npc:{...r.npc,hp:0}},a).npc.event,null);
console.log('R23: inventário único, reativação, reset NPC, célula sólida e imutabilidade aprovados');

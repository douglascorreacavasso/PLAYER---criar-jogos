'use strict';
const assert=require('node:assert/strict'),N=require('../web/engines/npc_navigation.js'),O=require('../web/engines/npc_objectives.js');
const grid=['.......','.###...','.......'],start={x:0,y:1,hp:10},target={x:5,y:1},goal={type:'pickup',target,id:'coin-a'};
let s=start,events=0;
for(let i=0;i<1000;i++){s=O.step(N,grid,s,goal);events+=Number(s.event==='pickup');}
assert.equal(events,1);assert.equal(s.status,'concluído');assert.equal(s.event,null);assert.deepEqual(start,{x:0,y:1,hp:10});
s=O.step(N,grid,s,{...goal,id:'coin-b'});assert.equal(s.event,'pickup');
s=O.step(N,grid,s,goal);assert.equal(s.event,'pickup'); // switching task intentionally permits a new activation; inventory ownership belongs to runtime
s=O.step(N,grid,O.reset(s),goal);assert.equal(s.event,'pickup');
let t={...target,hp:10},attacks=0;
for(let i=0;i<40;i++){t=O.step(N,grid,t,{type:'challenge',target,equipped:true,cooldownTicks:4});attacks+=Number(t.event==='game_attack');}
assert.equal(attacks,10);
t=O.step(N,grid,t,{type:'challenge',target,equipped:false});assert.equal(t.event,null);
t=O.step(N,grid,{...t,hp:0},{type:'challenge',target,equipped:true});assert.equal(t.event,null);assert.equal(t.pose,'defeat');
let blocked={x:0,y:0,hp:1};for(let i=0;i<4;i++)blocked=O.step(N,['.#.'],blocked,{type:'go',target:{x:2,y:0},maxTicks:3});assert.equal(blocked.status,'tempo esgotado');
assert.throws(()=>O.step(N,grid,start,{type:'patrol',points:[]}));
assert.throws(()=>O.step(N,grid,start,{...goal,maxTicks:0}));
let patrol={x:0,y:0,hp:1};for(let i=0;i<20;i++){patrol=O.step(N,grid,patrol,{type:'patrol',points:[{x:0,y:0},{x:1,y:0}]});assert.equal(patrol.event,null);}
console.log('R22: 1000 ticks de coleta, cooldown, timeout, patrulha, reset e derrota aprovados');

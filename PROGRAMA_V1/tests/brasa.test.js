'use strict';
const assert=require('node:assert/strict');
global.THREE=require('../web/vendor/three.min.js');
const rigs=require('../web/engines/player_rig.js'),hearth=require('../web/engines/hearth.js');
const {optical,vigil}=require('../web/engines/ash_games.js');
for(let level=0;level<3;level++){
 const g=optical(level);
 assert.equal(g.won,false);
 for(let j=0;j<2*level+2;j++)g.rotate(j);
 assert.equal(g.won,true);
 const n=g.moves;g.rotate(0);assert.equal(g.moves,n);
}
const v=vigil();
while(!v.end&&v.time<35){
 const p=v.player,t=v.carrying?v.altar:v.points[v.count];
 v.step(t.x-p.x,t.z-p.z,v.waves.some(w=>Math.abs(w.radius-Math.hypot(p.x,p.z))<1.3));
}
assert.equal(v.count,4);
const idle=vigil();for(let j=0;j<1200;j++)idle.step(0,0,false);
assert.equal(idle.hp,0);
const obs={alternating:true};
for(const kind of ['water','ice']){
 const h=hearth.create();
 h.add(kind);
 let melted=false,evaporated=false,residual=false,off=0;
 for(let j=1;j<=1200;j++){
  h.step(1/60);
  assert.ok(Math.abs(h.water+h.ice+h.evaporated-1)<1e-8);
  if(h.ice<1)melted=true;
  if(h.steam>0)evaporated=true;
  if(!h.lit&&h.smoke>0)residual=true;
  if(!h.lit&&!off)off=j;
 }
 assert.ok(off&&melted&&evaporated&&residual);
 assert.equal(h.intensity+h.smoke+h.steam,0);
 obs[kind]={off,evaporated,residual,ice:h.ice,intensity:h.intensity};
}
const small=hearth.create();small.add('water',.04);
for(let j=0;j<240;j++)small.step(1/60);
assert.equal(small.lit,true);
const scene=new THREE.Scene();
for(const id of ['knight','guardian','runner']){
 const o=rigs.create(scene,x=>x,id,null);
 o.animate(0,0,0);
 const size=g=>new THREE.Box3().setFromObject(g,true).getSize(new THREE.Vector3());
 const heads=size(o.root).y/size(o.head).y;
 const pelvis=o.hips.getWorldPosition(new THREE.Vector3()).y/size(o.root).y;
 obs[id]={heads,pelvis};
 assert.ok(heads>7&&heads<8.4);
 assert.ok(pelvis>.47&&pelvis<.56);
 for(let j=0;j<60;j++)o.animate(1/60,j/60,1.5);
 for(let j=0;j<60;j++){
  o.animate(1/60,j/60,1.5);
  obs.alternating=obs.alternating&&o.arms[0].arm.rotation.x*o.arms[1].arm.rotation.x<=0;
 }
 assert.ok(obs.alternating);
}
obs.stance=Array.from({length:100},(_,j)=>rigs.solve(j/100)).filter(q=>!q.swing).length;
assert.equal(obs.stance,60);
assert.equal(rigs.gait('horse','walk').length,4);
assert.deepEqual(rigs.gait('horse','trot'),[['LH','RF'],['RH','LF']]);
assert.equal(rigs.gait('unknown','walk'),null);
obs.horseWalk=rigs.gait('horse','walk').length;obs.horseTrot=rigs.gait('horse','trot');
console.log(JSON.stringify(obs));

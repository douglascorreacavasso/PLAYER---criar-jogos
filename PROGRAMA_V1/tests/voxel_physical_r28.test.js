'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
const low='808080'.repeat(48*48);
let samples=0;
for(const id of M.physicalKinds){
 const p=M.voxelRecipe(id,low),q=M.normalize({...p,level:10,voxel:{...p.voxel,physical:true}});
 assert.equal(M.normalize(JSON.parse(JSON.stringify(q))).voxel.physical,true);
 assert.ok(M.mapsFor(q).includes('transmission'));
 assert.ok(!M.mapsFor({...q,level:1}).includes('transmission'));
 let sum={emission:0,transmission:0,scatter:0,rough:0},heights=[];
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const u=x/32,v=y/32,s=M.physicalFields(q,u,v,0),s2=M.physicalFields(q,u+1,v+1,0);assert.deepEqual(s,s2);
  for(const k of ['height','rough','transmission','emission','scatter','mask'])assert.ok(Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1);
  for(const k of Object.keys(sum))sum[k]+=s[k];heights.push(s.height);samples++;
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)>.005);
 if(id==='ice'||id==='water')assert.ok(sum.transmission>100);else assert.equal(sum.transmission,0);
 if(id==='lava')assert.ok(sum.emission>50);else assert.equal(sum.emission,0);
 if(id==='snow_block')assert.ok(sum.scatter>700&&sum.rough>800);
 for(const map of ['height','normal','transmission','emission','scatter']){const out=M.render(q,64,map);assert.equal(out.length,64*64*4);assert.ok(out.every(Number.isFinite));}
}
const p=M.voxelRecipe('water',low),q=M.normalize({...p,level:10,voxel:{...p.voxel,physical:true}});
assert.ok(M.physicalFields(q,.125,.25,0).height!==M.physicalFields(q,.125,.25,1).height);
assert.deepEqual(M.physicalFields(q,.125,.25,0),M.physicalFields(q,.125,.25,20));
assert.equal(M.sample({...p,level:10},.1,.2).height,.5);
console.log('R28: '+samples+' amostras físicas, 20 mapas RGBA, limites, periodicidade e onda temporal');

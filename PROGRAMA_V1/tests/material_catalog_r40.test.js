'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
assert.equal(M.materialCatalog.length,14);assert.equal(M.kinds.length,7);assert.equal(M.allKinds.length,21);
const hashes=new Set();
for(const item of M.materialCatalog){
 const p=M.preset(item.id,10,42);assert.equal(p.kind,item.id);assert.equal(p.schema,2);assert.deepEqual(M.importRecipe(p),p);assert.equal(item.measured,false);
 for(let level=1;level<=10;level++){const r=M.preset(item.id,level,42);for(const [u,v] of [[0,0],[.24,.72],[.98,.33]]){
  const a=M.sample(r,u,v),b=M.sample(r,u+1,v-1);for(const k of ['height','rough','metal','ao','mask']){assert.ok(a[k]>=0&&a[k]<=1);assert.ok(Math.abs(a[k]-b[k])<1e-8);}
  for(let i=0;i<3;i++){assert.ok(a.color[i]>=0&&a.color[i]<=1);assert.ok(Math.abs(a.color[i]-b.color[i])<1e-8);}
 }}
 const maps=M.mapsFor(p);assert.equal(maps.length,7);
 for(const map of maps){const pixels=M.render(p,64,map);assert.equal(pixels.length,16384);assert.ok(pixels.every((v,i)=>i%4!==3||v===255));if(map==='albedo')hashes.add(M.crc32(pixels));}
 const hi=M.render(p,64,'albedo'),lo=M.render(M.preset(item.id,1,42),64,'albedo');assert.ok(hi.some((x,i)=>x!==lo[i]));
}
assert.equal(hashes.size,14);
console.log('R40: 14 materiais, 140 níveis, 98 mapas, periodicidade e importação.');

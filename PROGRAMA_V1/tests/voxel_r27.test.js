'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
assert.equal(M.voxelCatalog.length,12);assert.equal(new Set(M.voxelCatalog.map(x=>x.id)).size,12);
assert.ok(M.voxelCatalog.every(x=>x.png.startsWith('iVBORw0KGgo')&&x.license==='CC0-1.0'));
const low='ff0000'.repeat(48*48),ref={version:1,pyramid:Object.fromEntries([4,8,16,32,64,128,256].map(n=>[n,'0000ff'.repeat(n*n)]))};
for(const e of M.voxelCatalog){const p=M.voxelRecipe(e.id,low,ref,'local','CC0');let prev=-1;
 for(let level=1;level<=10;level++){const q=M.normalize({...p,level}),s=M.sample(q,.1,.2);assert.ok(s.color[2]>=prev);prev=s.color[2];assert.equal(s.height,.5);assert.deepEqual(M.sample(q,.125,.25),M.sample(q,1.125,.25));}
 assert.deepEqual(M.sample(M.normalize({...p,level:1}),0,0).color,[1,0,0]);assert.ok(M.sample(p,0,0).color[2]>.999);assert.equal(M.normalize(JSON.parse(JSON.stringify(p))).voxel.id,e.id);}
assert.equal(M.voxelRecipe('ice',low).level,1);assert.throws(()=>M.voxelRecipe('snow_block','bad'));assert.equal(M.preset('stone',5).voxel,undefined);
console.log('R27: 12 materiais, 120 amostras de níveis, extremos, periodicidade e serialização aprovados');
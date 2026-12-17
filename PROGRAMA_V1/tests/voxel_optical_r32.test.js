'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
const low='8090a0'.repeat(48*48);
const recipe=id=>M.normalize({...M.voxelRecipe(id,low),level:10,voxel:{id,low,physical:true}});
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
for(const id of M.physicalKinds){
 const p=recipe(id),a=M.preview(p,64),b=M.preview(p,64,{optical:false});
 assert.equal(a.length,64*64*4);assert.ok(!equal(a,b),id+' optical effect');
 assert.ok(equal(a,M.preview(p,64)),id+' deterministic');
 assert.ok(a.every((v,i)=>i%4!==3||v===255));
 assert.ok(equal(M.render(p,64,'albedo'),M.render(p,64,'albedo')));
}
for(const id of ['water','lava'])assert.ok(!equal(M.preview(recipe(id),64,{time:0}),M.preview(recipe(id),64,{time:2})),id+' time');
for(const id of M.solidKinds){const p=recipe(id);assert.ok(equal(M.preview(p,64),M.preview(p,64,{optical:false})),id+' unchanged');}
const p=M.preset('wood',10);assert.ok(equal(M.preview(p,64),M.preview(p,64,{optical:false})));
assert.throws(()=>M.preview(p,64,{time:NaN}));
assert.throws(()=>M.preview(p,64,{optical:'yes'}));
console.log('R32: 4 materiais ópticos, 2 temporais, 8 sólidos, 1 procedural e validações aprovados.');

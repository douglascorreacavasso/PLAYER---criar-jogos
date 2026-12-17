'use strict';
const assert=require('node:assert/strict'),W=require('../web/engines/world3d_core.js'),L=require('../web/engines/scene_light.js'),M=require('../web/texturas_core.js');
const base=W.object('cubo'),wood=M.preset('wood',7),brick=M.preset('brick',4);
let o=W.setMaterial(base,'all',wood,M.normalize);o=W.setMaterial(o,'top',brick,M.normalize);
assert.equal(W.faceRecipe(o,'front').kind,'wood');assert.equal(W.faceRecipe(o,'top').kind,'brick');assert.equal(base.material,undefined);
o=W.setMaterial(o,'top',null,M.normalize);assert.equal(W.faceRecipe(o,'top').kind,'wood');
o=W.setMaterial(o,'all',null,M.normalize);assert.equal(W.faceRecipe(o,'top'),null);assert.throws(()=>W.setMaterial(o,'bad',wood,M.normalize));
const low='8090a0'.repeat(48*48),recipe=id=>M.normalize({...M.voxelRecipe(id,low),level:10,voxel:{id,low,physical:true}});
const c=L.context({level:10},[0,0,0],[0,0,1],[1,0,0],[0,1,0]);
for(const id of ['ice','water'])assert.ok(L.render(M,recipe(id),c,16).some((x,i)=>i%4===3&&x<255));
for(const id of ['snow_block','lava'])assert.ok(L.render(M,recipe(id),c,16).every((x,i)=>i%4!==3||x===255));
for(const id of ['water','lava']){const a=L.render(M,recipe(id),c,16,0),b=L.render(M,recipe(id),c,16,2);assert.ok(a.some((v,i)=>v!==b[i]));}
const p=M.voxelRecipe('ice',low);assert.ok(L.render(M,p,c,16).every((x,i)=>i%4!==3||x===255));
console.log('R35: atribuição, fallback, remoção, transparência, emissão e tempo testados.');

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../web/vendor/three.min.js');
global.PlayerN10Game=require('../web/engines/player-n10-game');
global.PlayerN10C19=require('../web/engines/player-n10-c19');
const D=require('../web/engines/player-n10-detail');
const C=require('../web/engines/player-n10-c20');
test('C20 swaps exactly X-face UV axes, preserves original bevel and all vertex/normal/topology bytes',()=>{
 const base=D.markedBevel(T),fixed=C.metricBevel(base),u=base.attributes.uv,v=fixed.attributes.uv,f=base.attributes.n10FaceNormal;
 assert.deepEqual(fixed.attributes.position.array,base.attributes.position.array);
 assert.deepEqual(fixed.attributes.normal.array,base.attributes.normal.array);
 assert.deepEqual(fixed.attributes.n10FaceNormal.array,f.array);
 assert.notEqual(v,u);let n=0;
 for(let i=0;i<u.count;i++)if(Math.abs(f.getX(i))>.5){assert.equal(v.getX(i),u.getY(i));assert.equal(v.getY(i),u.getX(i));n++;}else{assert.equal(v.getX(i),u.getX(i));assert.equal(v.getY(i),u.getY(i));}
 assert(n>0);assert(base.attributes.uv.array.some((x,i)=>x!==fixed.attributes.uv.array[i]));
});
test('contact strips lie outside the exact architecture footprint, no physics data modification',()=>{
 const source=[[-2,0,4,2,3,6]],copy=JSON.stringify(source),r=C.contactRects(source);
 assert.equal(r.length,4);assert.equal(JSON.stringify(source),copy);
 assert.equal(r[0][2],6+C.WIDTH/2);assert.equal(r[1][2],4-C.WIDTH/2);
 assert.equal(r[2][0],2+C.WIDTH/2);assert.equal(r[3][0],-2-C.WIDTH/2);
 assert(r.every(a=>a[1]===C.DEPTH&&a[4]===C.WIDTH));
 for(const bad of [[[-2,0,4,-3,3,6]],[[0,0,0,1,1,NaN]],[[1,2]]])assert.throws(()=>C.contactRects(bad));
 assert.throws(()=>C.contactRects(source,1));
 const owned=new Set(),mesh=C.contactFloor(T,source,x=>(owned.add(x),x));
 assert.equal(mesh.count,4);assert.equal(mesh.visible,false);assert.equal(mesh.castShadow,false);assert.equal(mesh.material.depthWrite,false);assert.equal(owned.size,4);
 const m=new T.Matrix4(),near=new T.Vector3(0,.5,0),expected=[[0,6],[0,4],[2,5],[-2,5]];
 for(let i=0;i<4;i++){mesh.getMatrixAt(i,m);const p=near.clone().applyMatrix4(m);assert(Math.abs(p.x-expected[i][0])<1e-6);assert(Math.abs(p.z-expected[i][1])<1e-6);}
});
test('nine environmental material roles retain admitted PBR maps and isolated program cache',()=>{
 const paint={map:new T.Texture(),normal:new T.Texture(),arm:new T.Texture(),scaleMeters:1},steel={map:new T.Texture(),normal:new T.Texture(),arm:new T.Texture(),scaleMeters:2};
 const scan={paint},base={maps:{metal:steel}};
 for(const role of Object.keys(C.MATERIALS)){
  const prior=PlayerN10C19.roleMaterial(T,base,scan,role,'bevel'),m=C.roleMaterial(T,base,scan,role,'bevel');
  for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])assert.equal(m[key],prior[key]);
  assert.notEqual(m.customProgramCacheKey(),prior.customProgramCacheKey());const sh={vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(sh);assert(m.userData.c20Compiled);assert(m.userData.c19Compiled);
 }
 assert.throws(()=>C.roleMaterial(T,base,scan,'prop-shell','box'));
});

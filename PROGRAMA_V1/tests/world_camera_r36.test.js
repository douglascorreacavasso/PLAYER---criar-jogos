'use strict';
const assert=require('node:assert/strict'),W=require('../web/engines/world3d_core.js'),L=require('../web/engines/scene_light.js'),M=require('../web/texturas_core.js');
const colors=['#111111','#222222','#333333','#444444','#555555','#666666'];
let o=W.object('cubo',[3,2,-4]);for(let i=0;i<6;i++)o=W.setMaterial(o,W.FACE_KEYS[i],{...M.preset('stone',5),color:colors[i]},M.normalize);
const box=W.box(o),seen=new Set(),geometry=new Map(),original=JSON.stringify(o);
for(const below of [false,true])for(let yaw=0;yaw<4;yaw++){
 const q={yaw,below},c=W.camera(q),faces=W.visibleFaces(box,o,q);
 assert.equal(faces.length,3);assert.deepEqual(c.inverse(c.transform([2,3,4])),[2,3,4]);
 for(const f of faces){
  seen.add(f.side);assert.ok(f.normal.reduce((s,x,i)=>s+x*c.view[i],0)>0);
  assert.equal(f.material.color,colors[W.FACE_KEYS.indexOf(f.side)]);
  const coords=JSON.stringify(f.ps);if(geometry.has(f.side))assert.equal(geometry.get(f.side),coords);geometry.set(f.side,coords);
  const axis=f.normal.findIndex(x=>x!==0);assert.ok(f.ps.every(p=>p[axis]===(f.normal[axis]>0?box.max[axis]:box.min[axis])));
  assert.ok(Number.isFinite(f.depth));
 }
 for(const side of W.FACE_KEYS)assert.ok(W.camera(W.cameraForFace(side,q)).visible.includes(side));
}
assert.equal(seen.size,6);assert.equal(JSON.stringify(o),original);
assert.deepEqual(W.visibleFaces(box,o).map(f=>f.side),['front','right','top']);
const legacyIds=[[4,5,7,6],[1,3,7,5],[2,6,7,3]],v=Array.from({length:8},(_,i)=>[0,1,2].map(k=>i&(1<<k)?box.max[k]:box.min[k]));
assert.deepEqual(W.visibleFaces(box,o).map(f=>f.ps),legacyIds.map(ids=>ids.map(i=>v[i])));
assert.deepEqual(W.camera({yaw:-1}).visible,W.camera({yaw:3}).visible);
const p=M.preset('metal',7),scene={level:7},N=[0,1,0],U=[0,0,1],V=[1,0,0];
const a=L.context(scene,[0,0,0],N,U,V),b=L.context(scene,[0,0,0],N,U,V,[],null,.25,W.camera({yaw:2}).view);
assert.notDeepEqual(a.view,b.view);assert.deepEqual(a.lights,b.lights);
assert.equal(L.render(M,p,b,16).length,1024);
console.log('R36: 8 vistas, 24 faces visíveis, 6 materiais, 48 seleções automáticas, UVs fixas e iluminação independente.');

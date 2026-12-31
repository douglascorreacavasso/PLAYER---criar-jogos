'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
global.PlayerN10Game=require('../web/engines/player-n10-game');
const D=require('../web/engines/player-n10-detail');
test('C17 keeps C16 package provenance and targets only eight decorative roles',()=>{
 assert.deepEqual(Object.keys(D.MARKED),['orange-band','orange-ladder','orange-ring','orange-crate','roof-beam','roof-brace','ladder-rail','fastener']);
 for(const [role,r] of Object.entries(D.MARKED)){assert(r.meters>0&&r.meters<=1.3&&r.roughness>=.38&&r.roughness<=.56);assert.equal(r.paint,role.startsWith('orange-'))}
 assert.equal(D.selection(true).length,8);assert.equal(D.selection(false).length,6);
});
test('C17 material shader augments base metric UVs and preserves source map channels',()=>{
 class Vector2{constructor(x,y){this.set(x,y)}set(x,y){this.x=x;this.y=y}}
 class MeshStandardMaterial{constructor(p){Object.assign(this,p);this.userData={};this.onBeforeCompile=()=>{};this.customProgramCacheKey=()=> 'stub';}}
 const T={MeshStandardMaterial,Vector2},scan={map:{id:'pinned-diff'},normal:{id:'pinned-normal'},arm:{id:'pinned-arm'},scaleMeters:2.5};
 const source={maps:{blue:scan}};
 const shader=()=>({vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>\n#include <metalnessmap_fragment>\n#include <roughnessmap_fragment>'});
 for(const role of Object.keys(D.MARKED)){
  const m=D.markedMaterial(T,source,role,role==='fastener'?'tube':'bevel'),s=shader();
  assert.equal(m.map,scan.map);assert.equal(m.normalMap,scan.normal);assert.equal(m.roughnessMap,scan.arm);
  m.onBeforeCompile(s);assert(m.userData.markedCompiled);assert(s.vertexShader.includes('playerN10Repeat'));assert(s.fragmentShader.includes('c17Luma'));
  assert(s.fragmentShader.includes(D.MARKED[role].paint?'c17Coating':'0.62,0.93'));
 }
 assert.throws(()=>D.markedMaterial(T,source,'unapproved','box'));
 assert.equal(scan.scaleMeters,2.5);
});

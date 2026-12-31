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

test('C17 bevel has 44 triangles with metric face attributes and outward winding',()=>{
 const T=require('../web/vendor/three.min.js'),g=D.markedBevel(T),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,f=g.attributes.n10FaceNormal;
 assert.equal(p.count,132);assert.equal(n.count,p.count);assert.equal(uv.count,p.count);assert.equal(f.count,p.count);
 for(let i=0;i<p.count;i+=3){
  const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1),c=new T.Vector3().fromBufferAttribute(p,i+2);
  const cross=b.sub(a).cross(c.sub(a)),normal=new T.Vector3().fromBufferAttribute(n,i);
  assert(cross.dot(normal)>0);
  for(let k=i;k<i+3;k++){assert(Math.abs(p.getX(k))<=.50001&&Math.abs(p.getY(k))<=.50001&&Math.abs(p.getZ(k))<=.50001);assert(Math.abs(new T.Vector3().fromBufferAttribute(n,k).length()-1)<1e-6);}
 }
 g.dispose();
});

test('C18 weather shader is opt-in and combines photo luminance, physical face edges, mip-safe wear and varying roughness',()=>{
 const T=require('../web/vendor/three.min.js'),scan={map:{},normal:{},arm:{},scaleMeters:2.5},source={maps:{blue:scan},weatherMask:()=>({id:'test-mask'})};
 const s=()=>({uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>\n#include <metalnessmap_fragment>\n#include <roughnessmap_fragment>'});
 for(const role of Object.keys(D.MARKED)){
  const m=D.markedMaterial(T,source,role,'bevel',true),shader=s();m.onBeforeCompile(shader);
  assert(m.userData.weatheredCompiled);assert(shader.vertexShader.includes('c18FaceSize'));assert(shader.fragmentShader.includes('c18Photo'));assert(shader.fragmentShader.includes('fwidth'));assert(shader.fragmentShader.includes('c18Wear'));assert(shader.fragmentShader.includes('texture2D(c18Mask'));assert(!shader.fragmentShader.includes('c18Hash'));assert.equal(shader.uniforms.c18Mask.value.id,'test-mask');
  const old=D.markedMaterial(T,source,role,'bevel'),before=s();old.onBeforeCompile(before);assert(!old.userData.weatheredCompiled&&!before.fragmentShader.includes('c18Wear'));assert.notEqual(old.customProgramCacheKey(),m.customProgramCacheKey());
 }
});

test('C18 baked weather fields are deterministic, distinct, mipmapped, and use no source assets',()=>{
 const T=require('../web/vendor/three.min.js'),a=D.makeWeatherMask(T),b=D.makeWeatherMask(T);
 assert.equal(a.image.width,512);assert.equal(a.image.height,512);assert.deepEqual(a.image.data,b.image.data);
 assert.equal(a.minFilter,T.LinearMipmapLinearFilter);assert(a.generateMipmaps);assert.equal(a.colorSpace,T.NoColorSpace);
 for(let c=0;c<4;c++){const s=new Set();for(let i=c;i<a.image.data.length;i+=4)s.add(a.image.data[i]);assert(s.size>16)}
 a.dispose();b.dispose();
});

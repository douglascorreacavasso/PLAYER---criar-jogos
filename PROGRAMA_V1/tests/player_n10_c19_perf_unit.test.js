'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../web/vendor/three.min.js');
global.PlayerN10Game=require('../web/engines/player-n10-game');
const C=require('../web/engines/player-n10-c19');
const fixture=require('../web/n10/c19/manifest.json');
test('C19 exact 10 public source map pins and 7 per profile; source types explicit',()=>{
 assert.equal(C.validate(fixture),fixture);assert.equal(Object.keys(C.PIN).length,10);
 assert.equal(C.selection(true).length,7);assert.equal(C.selection(false).length,7);
 assert(C.SOURCES.cosmetic.includes('not scan'));assert(C.SOURCES.orange.includes('1m'));
 for(const f of fixture.files){const tampered=JSON.parse(JSON.stringify(fixture));tampered.files.find(x=>x.name===f.name).sha256='0'.repeat(64);assert.throws(()=>C.validate(tampered))}
});
test('C19 eight original roles plus ceiling, with independent physical source channels and metric UV',()=>{
 const paint={map:new T.Texture(),normal:new T.Texture(),arm:new T.Texture(),scaleMeters:1},steel={map:new T.Texture(),normal:new T.Texture(),arm:new T.Texture(),scaleMeters:2};
 const scan={paint},base={maps:{metal:steel}};
 assert.equal(Object.keys(C.ROLES).length,9);
 for(const [role,recipe] of Object.entries(C.ROLES)){
  const m=C.roleMaterial(T,base,scan,role,role==='fastener'?'tube':'bevel');
  const source=recipe.paint?paint:steel;assert.equal(m.map,source.map);assert.equal(m.normalMap,source.normal);assert.equal(m.roughnessMap,source.arm);assert.equal(m.metalnessMap,source.arm);assert.equal(m.aoMap,source.arm);
  const shader={vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(shader);
  assert(m.userData.c19Compiled);assert(shader.vertexShader.includes('playerN10Origin'));assert(!shader.fragmentShader.includes('c18Noise')&&!shader.fragmentShader.includes('c18Mask'));assert(shader.fragmentShader.includes(recipe.paint?'vec3(1.':'c19Y'));
 }
 assert.throws(()=>C.roleMaterial(T,base,scan,'unapproved','box'));
});
test('C19 cosmetic material has independent brushed metal color, normal, roughness, metalness and no pattern synthesis',()=>{
 const b={map:new T.Texture(),normal:new T.Texture(),rough:new T.Texture(),metal:new T.Texture()};
 const a=C.propMaterial(T,{brush:b},false),trim=C.propMaterial(T,{brush:b},true);
 for(const m of [a,trim]){assert.equal(m.map,b.map);assert.equal(m.normalMap,b.normal);assert.equal(m.roughnessMap,b.rough);assert.equal(m.metalnessMap,b.metal);
  const shader={fragmentShader:'#include <roughnessmap_fragment>'};m.onBeforeCompile(shader);
  assert(m.userData.c19Compiled);assert(shader.fragmentShader.includes('roughnessFactor=clamp('));assert(!shader.fragmentShader.includes('c18Mask'));
 }assert.notEqual(a.customProgramCacheKey(),trim.customProgramCacheKey());
});

test('C19 performance profile uses actual 4K color and 2K normal/ARM from same source; full unmodified',()=>{
 assert.deepEqual(C.selection(true,true).filter(x=>x.startsWith('paint_')).sort(),['paint_arm_2k.jpg','paint_diff_4k.jpg','paint_nor_gl_2k.jpg'].sort());
 assert.deepEqual(C.selection(true,false).filter(x=>x.startsWith('paint_')).sort(),['paint_arm_4k.jpg','paint_diff_4k.jpg','paint_nor_gl_4k.jpg'].sort());
 const b={map:new T.Texture(),normal:new T.Texture(),rough:new T.Texture(),metal:new T.Texture(),metalWhite:true};
 const full=C.propMaterial(T,{brush:b,fast:false},false),fast=C.propMaterial(T,{brush:b,fast:true},false);
 assert.equal(full.metalnessMap,b.metal);assert.equal(fast.metalnessMap,null);assert.equal(fast.metalness,1);
 const uncertain=C.propMaterial(T,{brush:{...b,metalWhite:false},fast:true},false);assert.equal(uncertain.metalnessMap,b.metal);
 assert(C.textureBytes(4096)>C.textureBytes(2048));
});

'use strict';
const assert=require('node:assert/strict'),W=require('../web/engines/world3d_core'),B=require('../web/engines/studio_world_bridge'),C=require('../web/studio-runtime/project'),SW=require('../web/studio-runtime/workspace'),G=require('../web/studio-runtime/game'),S=require('../web/studio-runtime/solidity'),T=require('../web/texturas_core');
const copy=x=>JSON.parse(JSON.stringify(x));let n=0;
const test=(name,fn)=>{fn();n++;console.log('OK '+name);};
function fixture(){const w={objetos:[{...W.object('chao',[0,-.5,0]),w:12,d:12},W.object('inicio',[-3,.5,0]),W.object('chegada',[3,.5,0]),{...W.object('cubo',[0,.5,3]),material:T.preset('wood',7),faceMaterials:{top:T.preset('metal',5)}}],ceu:'#2a3350',license:'CC0-1.0'};return W.audit(w).world;}
test('geometry, face recipes and license survive native roundtrip',()=>{const w=fixture(),s=C.validate(B.toStudio(w,'Referência R44')),back=B.fromStudio(s).world;assert.equal(back.objetos.length,w.objetos.length);assert.equal(back.license,w.license);for(let i=0;i<w.objetos.length;i++){const a=back.objetos[i],b=w.objetos[i];assert.deepEqual(W.box(a),W.box(b));assert.equal(a.t,b.t);assert.deepEqual(a.material,b.material);assert.deepEqual(a.faceMaterials,b.faceMaterials);}assert.ok(!S.audit(s).length);});
test('both original game engines reach their goal in the same simple geometry',()=>{const w=fixture(),a=W.create({mundo3d:w}),b=G.create(SW.create(C.validate(B.toStudio(w))),'entry');for(let i=0;i<180&&!a.state.fim;i++)a.step({dir:true});for(let i=0;i<300&&b.challenge.status==='playing';i++)G.step(b,1/120,{x:1});assert.equal(a.state.fim.venceu,true);assert.equal(b.challenge.status,'won');console.log('PLAYER vitória '+a.state.t.toFixed(3)+' s; Studio vitória '+b.runtime.t.toFixed(3)+' s; regras distintas');});
test('reject rotated mesh, NPC, multi-level and unsupported gameplay',()=>{const s=B.toStudio(fixture());for(const transform of [x=>x.entities[0].rotationY=45,x=>x.entities[0].mesh={},x=>x.actors.push({...x.actors[0],id:'npc',kind:'npc'}),x=>x.challenge.mode='collect']){const p=copy(s);transform(p);assert.throws(()=>B.fromStudio(p));}assert.throws(()=>B.fromStudio(SW.add(SW.create(s),'second',C.blank())));const w=fixture();w.objetos.push(W.object('moeda',[0,.5,0]));assert.throws(()=>B.toStudio(w));});
test('native Studio flat-ground scene becomes audited explicit floor and keeps source ID',()=>{const p=C.blank('Native Studio');p.area=8;p.entities=[C.entity('hero',{role:'character',body:'kinematic',position:[-2,0,0],size:[.7,1,.7]}),C.entity('door',{role:'environment',collision:'decoration',position:[2,0,0]}),C.entity('wall',{position:[0,0,3]})];p.actors=[{id:'hero',kind:'player',speed:4.8,initial:'idle',home:[-2,0,0],route:[[-2,0,0]],rules:[]}];p.challenge={id:2,mode:'exit',targets:['door'],seconds:90,description:'Saída'};C.validate(p);const r=B.fromStudio(p);assert.equal(r.world.objetos.length,4);assert.equal(r.world.objetos[0].studioId,'hero');assert.equal(r.world.objetos.at(-1).studioId,'implicit-floor');assert.ok(W.audit(r.world).ok);});
test('invalid overlapping solids rejected before use',()=>{const s=B.toStudio(fixture());s.entities[3].position=[0,-.25,0];assert.throws(()=>B.fromStudio(s),/interpenetrados/);});
test('quarter turns preserve bounds, source IDs and face recipes in both engines',()=>{
 for(const angle of [-270,-180,-90,0,90,180,270,360,450]){
  const s=B.toStudio(fixture()),e=s.entities[3];
  e.id='rotated-wall';e.rotationY=angle;e.size=[2,1,.5];
  e.playerObject.faceMaterials.front=T.preset('wood',6);
  const original=copy(s),bounds=S.bounds(e),w=B.fromStudio(C.validate(s)).world;
  const o=w.objetos[3],box=W.box(o);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)assert.ok(Math.abs(bounds[j][i]-[box.min,box.max][j][i])<1e-8);
  assert.deepEqual(o.faceMaterials[['front','right','back','left'][((angle/90)%4+4)%4]],e.playerObject.faceMaterials.front);
  const back=C.validate(B.toStudio(w)),r=back.entities[3];
  assert.equal(r.id,e.id);assert.equal(r.rotationY,angle);assert.deepEqual(r.size,e.size);
  assert.deepEqual(r.playerObject.faceMaterials,e.playerObject.faceMaterials);
  assert.deepEqual(B.fromStudio(back).world.objetos[3].faceMaterials,o.faceMaterials);
  assert.deepEqual(s.entities[3].size,original.entities[3].size);
 }
});
test('incompatible angles are never rounded',()=>{
 for(const a of [89.99,91,135]){const s=B.toStudio(fixture());s.entities[3].rotationY=a;assert.throws(()=>B.fromStudio(s));}
});
console.log('R44: '+n+' verificações nativas aprovadas');

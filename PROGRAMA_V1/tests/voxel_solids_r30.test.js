'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
const low='808080'.repeat(48*48);
assert.equal(M.solidKinds.length,8);assert.equal(M.supportedPhysicalKinds.length,12);
let samples=0;const signatures=[];
for(const id of M.solidKinds){
 const p=M.voxelRecipe(id,low),q=M.normalize({...p,level:10,voxel:{...p.voxel,physical:true}});
 assert.equal(M.normalize(JSON.parse(JSON.stringify(q))).voxel.physical,true);
 const hs=[];
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const u=x/32,v=y/32,s=M.solidFields(q,u,v);assert.deepEqual(s,M.solidFields(q,u+1,v+1));
  for(const k of ['height','rough','mask','ao'])assert.ok(Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1);
  assert.equal(s.emission,0);assert.equal(s.transmission,0);assert.equal(s.scatter,0);
  assert.equal(M.sample(q,u,v).height,s.height);
  assert.equal(M.sample({...q,level:1},u,v).height,.5);
  hs.push(s.height);samples++;
 }
 assert.ok(Math.max(...hs)-Math.min(...hs)>.005);signatures.push(JSON.stringify(hs));
 assert.equal(M.sample({...q,voxel:{...q.voxel,physical:false}},.25,.5).height,.5);
 for(const map of ['height','normal','roughness','ao','mask']){
  const data=M.render(q,64,map);assert.equal(data.length,64*64*4);
  assert.ok(data.some((v,i)=>i%4!==3&&v!==data[0]));
 }
}
assert.equal(new Set(signatures).size,8);
const p=M.voxelRecipe('clay',low),q=M.normalize({...p,level:10,voxel:{...p.voxel,physical:true}});
let dry=0,wet=0,crackDry=0,crackWet=0;
for(let i=0;i<64;i++){const u=(i%8)/8,v=Math.floor(i/8)/8,a=M.solidFields({...q,wet:0},u,v),b=M.solidFields({...q,wet:1},u,v);dry+=a.rough;wet+=b.rough;crackDry+=a.mask;crackWet+=b.mask;}
assert.ok(dry>wet);assert.ok(crackDry>crackWet);assert.equal(crackWet,0);
console.log('R30: '+samples+' amostras de 8 sólidos, 40 mapas, assinaturas distintas, periodicidade e argila seca/molhada');

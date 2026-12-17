'use strict';
const assert=require('node:assert/strict'),F=require('../web/materiais_faces.js'),T=require('../web/texturas_core.js'),M=require('../web/malhas_core.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
let count=0;
for(const kind of ['cube','plane','sphere']){
 const mesh=M.primitive(kind),uv=M.uv(mesh);
 for(let i=0;i<mesh.f.length;i++){
  const u=F.triangleUV(mesh.f[i],mesh.v);assert.deepEqual(u,uv[i]);
  const dest=[[10,20],[170,55],[80,200]],q=F.affineUV(u,dest,128);assert.ok(q);
  const [a,b,c,d,e,f]=q.matrix;
  q.source.forEach(([x,y],j)=>{near(a*x+c*y+e,dest[j][0]);near(b*x+d*y+f,dest[j][1]);});count++;
 }
}
const translated=[[100.2,-20.3],[101.2,-20.3],[100.2,-19.3]],dst=[[0,0],[100,0],[0,100]];
assert.ok(F.affineUV(translated,dst,64));assert.equal(F.affineUV([[0,0],[0,0],[0,0]],dst,64),null);
let calls=[],ctx={save(){calls.push('save')},restore(){calls.push('restore')},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){calls.push('clip')},transform(...m){assert.equal(m.length,6);calls.push('transform')},fillRect(){calls.push('fill')}};
assert.ok(F.paintTriangle(ctx,{},translated,dst,64));assert.deepEqual(calls,['save','clip','transform','fill','restore']);
assert.equal(F.paintTriangle(ctx,null,translated,dst,64),false);
const p=M.primitive('cube'),wood=T.preset('wood',5),stone=T.preset('stone',8);
let s=F.state(p.f.length);s=F.assign(s,[0,2,4],wood,T.normalize);s=F.assign(s,[1,3],stone,T.normalize);
assert.deepEqual(F.importState(p.f.length,JSON.parse(JSON.stringify(s)),T.importRecipe),s);
assert.throws(()=>F.importState(p.f.length,{...s,faces:[999]},T.importRecipe));
assert.throws(()=>F.importState(p.f.length,{...s,recipes:[{}]},T.importRecipe));
const sub={f:Array(p.f.length*4)};assert.deepEqual(F.remap(s,p,sub,'subdivide').faces,s.faces.flatMap(v=>[v,v,v,v]));
console.log('R38: '+count+' UVs e transformações afins, repetição, Canvas simulado, importação de materiais e remapeamento.');

'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),crypto=require('crypto');
const d=path.resolve(__dirname,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const w=process.env.PLAYER_ENGINES||d+'/../engines';
global.PlayerNPCNavigation=require(w+'/npc_navigation');global.PlayerSolidContact=require(w+'/solid_contact');global.PlayerWorld3D=require(w+'/world3d_core');
const B=require(d+'/bridge'),meta=JSON.parse(fs.readFileSync(d+'/assets/catalog.json'))[0],raw=fs.readFileSync(d+'/assets/'+meta.model,'utf8'),m=B.validateModel(JSON.parse(raw));
(async()=>{let good=0,bad=0;assert.equal(sha(raw),meta.rmodeloSha);good++;
const clip=B.procedural(m,1,20,1.6),r=B.ruleSpec(meta.id,{speed:1.2,radius:2,cooldown:2,start:{x:0,y:0},goal:{x:8,y:4}});
const p=await B.createPackage(raw,meta,clip,'procedural-transform',-1,r);assert((await B.validatePackage(p,raw,meta)).valid);good++;
assert.notDeepEqual(B.matrices(m,clip,0)[2],B.matrices(m,clip,.4)[2]);good++;
for(const change of [x=>x.target.id=0,x=>x.target.rmodeloSha256='0'.repeat(64),x=>x.target.hierarchySha256='0'.repeat(64),x=>x.edit.clip.canais[0].no=100,x=>x.edit.clip.canais[0].tempos[0]=-1,x=>x.rule.nativeAuthority='active',x=>x.rule.command='execute']){const q=JSON.parse(JSON.stringify(p));change(q);await assert.rejects(()=>B.validatePackage(q,raw,meta));bad++;}
assert.equal(sha(fs.readFileSync(d+'/assets/'+meta.model)),meta.rmodeloSha);good++;
console.log('Authorial fixture PASS',good,'positive',bad,'expected rejections; not Unity');
})().catch(e=>{console.error(e);process.exit(1)});

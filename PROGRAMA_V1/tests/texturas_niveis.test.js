'use strict';
const M=require('../web/texturas_core.js'),assert=require('node:assert/strict');let n=0;const ok=(v,msg)=>{assert.ok(v,msg);n++;};
const delta=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
for(const kind of M.kinds){
 const base=M.preset(kind,5,42);let previous=null;
 for(let l=1;l<=10;l++){
  const p=M.normalize({...base,level:l}),a=M.render(p,128),again=M.render(p,128);
  ok(delta(a,again)===0,'determinism '+kind+l);
  for(let i=0;i<25;i++){const u=(i*.137)%1,v=(i*.271)%1,x=M.sample(p,u,v),y=M.sample(p,u+1,v-1);ok(Math.abs(x.height-y.height)<1e-8&&x.color.every((c,k)=>Math.abs(c-y.color[k])<1e-8),'periodicity');ok([x.height,x.rough,x.metal,x.ao,x.mask,...x.color].every(v=>Number.isFinite(v)&&v>=0&&v<=1),'range');}
  const fields=Array.from({length:64},(_,i)=>M.sample(p,(i*.137)%1,(i*.271)%1));
  if(previous)ok(fields.some((s,i)=>Object.keys(s).some(k=>k==='color'?s.color.some((v,j)=>Math.abs(v-previous[i].color[j])>1e-7):Math.abs(s[k]-previous[i][k])>1e-7)),kind+' N'+l+' unchanged');
  previous=fields;
  if(l===1)ok(a.every((v,i)=>v===a[i%4]),'flat');
  if(l>=4){const norm=M.render(p,64,'normal');ok(norm.every((v,i)=>i%4!==3||v===255));const mip=M.mipmap(norm,64,'normal');ok(mip.size===32);for(let i=0;i<mip.data.length;i+=4)ok(Math.abs(Math.hypot(...Array.from(mip.data.slice(i,i+3),x=>x/127.5-1))-1)<.025);}
  if(l>=5){ok(kind==='metal'?fields.some(s=>s.metal>.5):fields.every(s=>s.metal===0));}
 }
}
const gray=M.mipmap(Uint8ClampedArray.from([0,0,0,255,255,255,255,255,0,0,0,255,255,255,255,255]),2);ok(gray.data[0]>=187&&gray.data[0]<=189);
ok(M.inspectProfile(M.preset('stone',10)).missing.some(x=>x.includes('path tracing')));
ok(M.normalize({kind:'wood'}).schema===1);
console.log(n+' verificações da matriz de texturas V2 aprovadas');
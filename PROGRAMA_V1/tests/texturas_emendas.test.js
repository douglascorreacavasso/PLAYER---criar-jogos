'use strict';
const M=require('../web/texturas_core.js'),assert=require('node:assert/strict');let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};
for(const kind of M.kinds)for(const level of [3,4,7,10])for(const cols of [5,6,7,8]){
 const p=M.normalize({...M.preset(kind,level),cols,rows:8});
 for(let i=0;i<64;i++){const t=(i+.37)/64;for(const [a,b] of [[[1e-7,t],[1-1e-7,t]],[[t,1e-7],[t,1-1e-7]]]){const x=M.sample(p,...a),y=M.sample(p,...b);ok(Math.max(Math.abs(x.height-y.height),...x.color.map((c,j)=>Math.abs(c-y.color[j])))<.001,'seam '+kind+' '+level+' '+cols);}}
}
for(const kind of M.kinds){const p=M.preset(kind,7),a=M.preview(p,64),b=M.preview(p,64,{light:[.8,.1,1]});ok(a.length===64*64*4);ok(a.every((v,i)=>i%4!==3||v===255));ok(a.some((v,i)=>v!==b[i]));const low=M.preview({...p,level:1},64);ok(low.every((v,i)=>v===low[i%4]));}
const m=M.preset('metal',5),a=M.preview({...m,rough:.15},64),b=M.preview({...m,rough:.85},64);ok(a.some((v,i)=>v!==b[i]));console.log(n+' verificações de emendas e iluminação aprovadas');
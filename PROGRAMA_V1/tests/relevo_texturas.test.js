'use strict';
const M=require('../web/malhas_core.js'),T=require('../web/texturas_core.js'),assert=require('node:assert/strict');let n=0;function ok(v){assert.ok(v);n++;}
for(const k of ['plane','cube','sphere']){let m=M.primitive(k);for(let j=0;j<3;j++)m=M.subdivide(m,k==='sphere');const old=JSON.stringify(m);
for(const kind of T.kinds){const p=T.normalize({kind,level:8}),fn=(u,v)=>T.sample(p,u,v).height;
const a=M.displaceHeight(m,fn,.04),b=M.displaceHeight(m,fn,.04);ok(M.inspect(a).ok);ok(a.f.length===m.f.length);ok(a.v.length===m.v.length);ok(JSON.stringify(a)===JSON.stringify(b));ok(JSON.stringify(m)===old);ok(a.v.some((v,i)=>v.some((x,j)=>Math.abs(x-m.v[i][j])>1e-9)));ok(M.inspect(a).closed===M.inspect(m).closed);}
ok(JSON.stringify(M.displaceHeight(m,()=>.5,.1))===old);}
for(const f of [()=>M.displaceHeight(M.primitive('cube'),()=>NaN),()=>M.displaceHeight(M.primitive('cube'),()=>2),()=>M.displaceHeight(M.primitive('cube'),()=>.5,1)]){let reject=false;try{f();}catch(e){reject=true;}ok(reject);}
console.log(n+' verificações de relevo aprovadas');
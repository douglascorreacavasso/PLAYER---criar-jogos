'use strict';
const M=require('../web/texturas_core.js'),assert=require('node:assert/strict');let count=0;function ok(c){assert.ok(c);count++;}
for(const kind of M.kinds){for(let level=1;level<=10;level++){const p=M.normalize({kind,level});for(const map of M.available(level)){const a=M.render(p,64,map);ok(a.length===64*64*4);ok(a.every((v,i)=>i%4!==3||v===255));}for(let i=0;i<16;i++){const u=i/16,v=.28,a=M.sample(p,u,v),b=M.sample(p,u+1,v+1);ok(Math.abs(a.height-b.height)<1e-9);ok(a.color.every((x,j)=>Math.abs(x-b.color[j])<1e-9));}}}
const p=M.normalize({kind:'brick',level:7});const ref=M.render(p,64),again=M.render(p,64);ok(ref.every((x,i)=>x===again[i]));
ok(M.estimate(1024,1,false)===4194304);ok(M.normalize({rows:7}).rows%2===0);ok(M.normalize({level:99}).level===10);ok(M.normalize({level:NaN}).level===5);
const a=M.render(p,64),b=M.render({...p,seed:43},64);ok(a.some((x,i)=>x!==b[i]));console.log(count+' verificações aprovadas');

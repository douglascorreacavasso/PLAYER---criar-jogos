'use strict';
const M=require('../web/malhas_core.js'),V=require('../web/engines/volume_guard.js'),R=require('../web/engines/rig.js'),assert=require('node:assert/strict');let n=0;const ok=v=>{assert.ok(v);n++;};
const cube=M.primitive('cube'),plane=M.primitive('plane'),shift=(m,d,s=1)=>({v:m.v.map(v=>v.map((x,k)=>x*s+d[k])),f:m.f.map(f=>[...f])}),merge=(a,b)=>({v:[...a.v,...b.v],f:[...a.f,...b.f.map(f=>f.map(i=>i+a.v.length))]});
ok(Math.abs(V.reference(M,cube)[0].volume-8)<1e-10);
ok(V.check(M,plane,shift(plane,[0,0,5],.5)).open===1);
for(let i=0;i<30;i++){const d=[i*20,-i*3,i*.1],r=V.check(M,cube,shift(cube,d));ok(r.ok);ok(Math.abs(r.components[0].ratio-1)<1e-9);ok(!V.check(M,cube,shift(cube,d,.5)).ok);ok(!V.check(M,cube,shift(cube,d,1.5)).ok);}
const a=merge(cube,shift(cube,[8,0,0])),b=merge(shift(cube,[0,0,0],Math.cbrt(.6)),shift(cube,[8,0,0],Math.cbrt(1.4)));const q=V.check(M,a,b);ok(!q.ok);ok(q.components.length===2);ok(q.components.every(x=>!x.ok));ok(Math.abs(q.components.reduce((s,x)=>s+x.posedVolume,0)-16)<1e-8);
const rotated={v:cube.v.map(([x,y,z])=>[-x,-y,z]),f:cube.f};ok(V.check(M,cube,rotated).ok);ok(!V.check(M,cube,rotated,{previous:cube}).ok);
const mild={v:cube.v.map(([x,y,z])=>[x*.98,y,z]),f:cube.f};ok(V.check(M,cube,mild,{previous:cube}).ok);
const j=R.fit(M,cube),w=R.bind(M,cube,j);ok(V.check(M,cube,R.deformSolid(M,cube,j,w)).ok);const root=cube.v.map(()=>[{i:0,w:1}]);ok(V.check(M,cube,R.deformSolid(M,cube,j,root,{pelvis:[0,0,30]})).ok);
const invert={v:cube.v.map(([x,y,z])=>[-x,y,z]),f:cube.f};ok(!V.check(M,cube,invert).ok);
let rejected=false;try{V.check(M,cube,plane)}catch(e){rejected=true;}ok(rejected);const blended=cube.v.map(()=>[{i:0,w:.5},{i:2,w:.5}]),pose={chest:[0,0,120]},raw=R.deform(cube,j,blended,pose);ok(M.inspect(raw).ok);ok(!V.check(M,cube,raw).ok);let block=false;try{R.deformSolid(M,cube,j,blended,pose);}catch(e){block=e.message.includes('Bloqueio volumétrico');}ok(block);console.log(n+' verificações volumétricas aprovadas');
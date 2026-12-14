'use strict';
const F=require('../web/materiais_faces.js'),M=require('../web/malhas_core.js'),T=require('../web/texturas_core.js'),assert=require('node:assert/strict');let n=0;const ok=x=>{assert.ok(x);n++;};
for(const kind of ['plane','cube','sphere']){const m=M.primitive(kind),s=F.state(m.f.length),r=F.assign(s,[0],{kind:'brick'},T.normalize);ok(s.faces.every(v=>v===-1));ok(r.faces[0]===0&&r.faces.slice(1).every(v=>v===-1));ok(r.recipes.length===1);
const all=F.assign(r,m.f.map((_,i)=>i),{kind:'wood'},T.normalize);ok(all.recipes.length===1&&all.faces.every(v=>v===0));ok(all.recipes[0].kind==='wood');ok(F.assign(r,[0],null,T.normalize).recipes.length===0);
const sub=M.subdivide(m,kind==='sphere'),a=F.remap(r,m,sub,'subdivide');ok(a.faces.length===sub.f.length);ok(a.faces.slice(0,4).every(v=>v===0));ok(a.faces.slice(4).every(v=>v===-1));
for(const op of ['extrude','inset']){const next=op==='extrude'?M.extrude(m,0,.1):M.insetFace(m,0);const b=F.remap(r,m,next,op,0);ok(b.faces[0]===0);ok(b.faces.slice(-6).every(v=>v===0));ok(b.faces.length===next.f.length);}
const e=M.edgeList(m)[0],split=M.splitEdge(m,e.a,e.b),q=F.remap(r,m,split,'split',[e.a,e.b]);ok(q.faces.length===split.f.length);ok(q.faces.filter(v=>v===0).length===(e.faces.includes(0)?2:1));
ok(JSON.stringify(F.remap(r,m,M.move(m,0,[.01,0,0])))===JSON.stringify(r));ok(F.remap(r,m,M.primitive('cube'),'reset').recipes.length===0);
ok(F.colorFor(r.recipes[0],m.f[0],m.v,T.sample).every(x=>x>=0&&x<=1));ok(JSON.stringify(F.state(m.f.length,JSON.parse(JSON.stringify(r)),T.normalize))===JSON.stringify(r));}
let rejected=false;try{const m=M.primitive('cube');F.remap(F.state(m.f.length),m,M.subdivide(m));}catch(e){rejected=true}ok(rejected);
const m=M.subdivide(M.primitive('cube'));let tried=0;for(const e of M.edgeList(m)){let next;try{next=M.collapseEdge(m,e.a,e.b);}catch(e){continue;}const s=F.assign(F.state(m.f.length),m.f.map((_,i)=>i),{kind:'metal'},T.normalize),a=F.remap(s,m,next,'collapse',[e.a,e.b]);ok(a.faces.length===next.f.length&&a.faces.every(v=>v===0));tried++;}ok(tried>0);
console.log(n+' verificações de materiais por face aprovadas');
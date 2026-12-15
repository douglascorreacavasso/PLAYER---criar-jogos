'use strict';
const W=require('../web/engines/swept_surface.js'),S=require('../web/engines/solid_guard.js'),M=require('../web/malhas_core.js'),assert=require('node:assert/strict');let n=0;const ok=x=>{assert.ok(x);n++;};
const merge=(a,b)=>({v:[...a.v,...b.v],f:[...a.f,...b.f.map(f=>f.map(i=>i+a.v.length))]}),shift=(m,d)=>({v:m.v.map(v=>v.map((x,k)=>x+d[k])),f:m.f});
const wall={v:[[0,0,0],[2,0,0],[0,2,0]],f:[[0,1,2]]};
for(let i=1;i<=20;i++){const z=-i*.001,a={v:[[.2,.2,z],[.8,.2,z],[.2,.8,z]],f:[[0,1,2]]},before=merge(wall,a),after=merge(wall,shift(a,[0,0,.1]));ok(S.inspect(before).ok);ok(S.inspect(after).ok);ok(!W.inspect(before,after).ok);let blocked=false;try{S.transition(before,after);}catch(e){blocked=e.message.includes('solidez contínua');}ok(blocked);ok(W.inspect(before,merge(wall,shift(a,[0,0,-.1]))).ok);}
const a=merge(wall,shift(wall,[3,0,0])),b=shift(a,[50,20,-3]);ok(W.inspect(a,b).ok);
ok(W.inspect(a,merge(wall,shift(wall,[4,1,0]))).ok);
const left=merge(wall,shift(wall,[-3,0,0])),right=merge(wall,shift(wall,[3,0,0]));ok(!W.inspect(left,right).ok);
ok(!W.inspect(left,right,{budget:1}).ok);
const cube=M.primitive('cube');ok(W.inspect(cube,cube).ok);ok(S.inspect(M.move(cube,0,[.01,0,0])).ok);

// Both endpoint triangles are valid, yet the moving vertex crosses the base.
for(let i=1;i<=20;i++){const a={v:[[0,0,0],[1,0,0],[.4,-i*.001,0]],f:[[0,1,2]]},b={v:[[0,0,0],[1,0,0],[.4,.1,0]],f:[[0,1,2]]};ok(S.inspect(a).ok);ok(S.inspect(b).ok);const r=W.inspect(a,b);ok(!r.ok&&r.reason.includes('colapsar'));let blocked=false;try{S.transition(a,b);}catch(e){blocked=e.message.includes('solidez contínua')||e.message.includes('movimento grande demais');}ok(blocked);}
const rotated={v:[[0,0,0],[0,1,0],[-1,0,0]],f:[[0,1,2]]},rest={v:[[0,0,0],[1,0,0],[0,1,0]],f:[[0,1,2]]};ok(W.inspect(rest,rotated).ok);ok(W.inspect(rest,shift(rest,[10,20,30])).ok);
console.log(n+' verificações de varredura contínua aprovadas');
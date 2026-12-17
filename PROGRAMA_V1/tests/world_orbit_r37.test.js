'use strict';
const assert=require('node:assert/strict'),W=require('../web/engines/world3d_core.js');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const obj=W.object('cubo',[3,2,-4]),b=W.box(obj),original=JSON.stringify(obj),seen=new Set();let count=0;
for(let a=0;a<360;a+=7)for(const e of [-89,-45,0,30,89]){
 const q=W.orbit({azimuth:a,elevation:e}),c=W.camera(q),p=[3,7,-11],r=c.inverse(c.transform(p));r.forEach((v,i)=>near(v,p[i]));near(Math.hypot(...c.view),1);
 const faces=W.visibleFaces(b,obj,q);assert.ok(faces.length>=1&&faces.length<=3);
 for(const f of faces){seen.add(f.side);assert.ok(dot(f.normal,c.view)>0);assert.ok(Number.isFinite(f.depth));near(f.depth,f.ps.reduce((s,p)=>s+dot(p,c.view),0)/4);}
 for(const f of W.FACE_KEYS)assert.ok(W.camera(W.cameraForFace(f,q)).visible.includes(f));count++;
}
assert.equal(seen.size,6);assert.equal(JSON.stringify(obj),original);
const base=W.orbit({azimuth:20,elevation:40,zoom:2,pan:[.1,.2],target:[1,2,3]}),m=W.orbitMove(base,{dx:10,dy:-10});near(m.azimuth,24);near(m.elevation,36);assert.deepEqual(m.target,base.target);assert.deepEqual(m.pan,base.pan);
const pan=W.orbitMove(base,{dx:80,dy:45,pan:true});near(pan.pan[0],.2);near(pan.pan[1],.3);near(pan.azimuth,20);
assert.equal(W.orbit({zoom:100}).zoom,8);assert.equal(W.orbit({zoom:0}).zoom,.15);assert.equal(W.orbit({elevation:-100}).elevation,-89);assert.equal(W.orbit({azimuth:-1}).azimuth,359);
assert.deepEqual(W.camera({yaw:0}).visible,['front','right','top']);assert.deepEqual(W.camera({yaw:3,below:true}).visible,['left','front','bottom']);
for(let yaw=0;yaw<4;yaw++)for(const below of [false,true]){const c=W.camera({yaw,below}),o=W.camera(W.orbitFrom({yaw,below})),n=Math.hypot(...c.view);o.view.forEach((x,i)=>near(x,c.view[i]/n));}
console.log('R37: '+count+' orientações, foco, pan, zoom, inversão, visibilidade, 6 faces e legado.');

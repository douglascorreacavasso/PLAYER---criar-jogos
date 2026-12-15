'use strict';
(function(G){
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-12?a.map(v=>v/n):null;},tr=a=>a[0].map((_,i)=>a.map(r=>r[i])),mul=(a,b)=>a.map(r=>tr(b).map(c=>dot(r,c))),clamp=x=>Math.max(-1,Math.min(1,x)),I=[[1,0,0],[0,1,0],[0,0,1]];
const chains={handL:['upperArmL','forearmL'],handR:['upperArmR','forearmR'],footL:['thighL','shinL'],footR:['thighR','shinR']};
function euler(r){const y=Math.asin(clamp(-r[2][0]));let x,z;if(Math.abs(Math.cos(y))>1e-8){x=Math.atan2(r[2][1],r[2][2]);z=Math.atan2(r[1][0],r[0][0]);}else{x=0;z=Math.atan2(-r[0][1],r[1][1]);}return [x,y,z].map(v=>v*180/Math.PI);}
function turn(u,v){const c=clamp(dot(u,v)),axis=cross(u,v);let s=Math.hypot(...axis);if(s<1e-10&&c>0)return I;let n=unit(axis);if(!n){n=unit(cross(u,Math.abs(u[0])<.8?[1,0,0]:[0,1,0]));s=0;}const [x,y,z]=n,t=1-c;return [[c+x*x*t,x*y*t-z*s,x*z*t+y*s],[y*x*t+z*s,c+y*y*t,y*z*t-x*s],[z*x*t-y*s,z*y*t+x*s,c+z*z*t]];}
function solve(R,joints,angles,endpoint,target,{iterations=48,tolerance=.001,limit=null}={}){
 R.validate(joints);if(!Object.prototype.hasOwnProperty.call(chains,endpoint)||!Array.isArray(target)||target.length!==3||!target.every(Number.isFinite)||!Number.isInteger(iterations)||iterations<1||iterations>96||!Number.isFinite(tolerance)||tolerance<=0)throw Error('Alvo IK inválido');
 const ids=joints.map(j=>j.id),end=ids.indexOf(endpoint),chain=chains[endpoint].map(id=>ids.indexOf(id)),out=JSON.parse(JSON.stringify(angles||{}));if(limit){for(const id of Object.keys(out))out[id]=limit(id,out[id]);}let fk=R.forward(joints,out),initialError=Math.hypot(...sub(fk[end].p,target)),best=JSON.parse(JSON.stringify(out)),bestError=initialError,used=0;
 for(;used<iterations&&bestError>tolerance;used++){for(const i of [...chain].reverse()){fk=R.forward(joints,out);const a=unit(sub(fk[end].p,fk[i].p)),b=unit(sub(target,fk[i].p));if(!a||!b)continue;const parent=joints[i].parent,global=mul(turn(a,b),fk[i].r),local=mul(parent<0?I:tr(fk[parent].r),global);out[joints[i].id]=limit?limit(joints[i].id,euler(local)):euler(local);fk=R.forward(joints,out);const error=Math.hypot(...sub(fk[end].p,target));if(error<bestError){bestError=error;best=JSON.parse(JSON.stringify(out));}}}
 return {angles:best,initialError,error:bestError,reached:bestError<=tolerance,iterations:used,position:R.forward(joints,best)[end].p};
}
const api={chains,solve};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerIKEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

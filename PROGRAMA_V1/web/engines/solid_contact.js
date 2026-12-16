'use strict';
(function(G){
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6),eps=1e-9;
function validate(a){if(!a||!vec(a.min)||!vec(a.max)||a.min.some((v,k)=>a.max[k]-v<=eps))throw Error('Colisor sólido inválido');return a;}
function translated(a,d){return {min:a.min.map((v,k)=>v+d[k]),max:a.max.map((v,k)=>v+d[k])};}
function penetration(a,b){return a.min.every((v,k)=>Math.min(a.max[k],b.max[k])-Math.max(v,b.min[k])>eps);}
function contact(a,b,delta){
 validate(a);validate(b);if(!vec(delta))throw Error('Vetor de movimento inválido');
 if(penetration(a,b))throw Error('Posição inicial interpenetrada');
 let enter=-Infinity,exit=Infinity,axes=[];
 for(let k=0;k<3;k++){
  const d=delta[k];if(Math.abs(d)<=eps){if(a.max[k]<=b.min[k]+eps||a.min[k]>=b.max[k]-eps)return null;continue;}
  const t1=(b.min[k]-a.max[k])/d,t2=(b.max[k]-a.min[k])/d,lo=Math.min(t1,t2),hi=Math.max(t1,t2);
  if(lo>enter){axes=lo-enter<=eps?[...axes,k]:[k];enter=lo;}else if(Math.abs(lo-enter)<=eps)axes.push(k);exit=Math.min(exit,hi);
 }
 if(enter>=exit||exit<=0||enter< -eps||enter>1||!axes.length)return null;
 const normals=axes.map(k=>[0,1,2].map(j=>j===k?-Math.sign(delta[k]):0));
 return {time:Math.max(0,Math.min(1,enter)),axes,normals};
}
// Sensor crossing on a resolved path segment. Touching without entering is not a trigger.
function sweepOverlap(a,b,delta){
 validate(a);validate(b);if(!vec(delta))throw Error('Vetor de movimento inválido');
 if(penetration(a,b))return 0;
 const hit=contact(a,b,delta);
 return hit&&hit.time<1?hit.time:null;
}
function move(a,obstacles,delta){
 validate(a);if(!Array.isArray(obstacles)||obstacles.length>256||!vec(delta))throw Error('Movimento ou obstáculos inválidos');obstacles.forEach(validate);
 if(obstacles.some(b=>penetration(a,b)))throw Error('Posição inicial interpenetrada');
 let body=translated(a,[0,0,0]),remaining=delta.slice(),actual=[0,0,0],contacts=[],path=[];
 function advance(d){if(d.some(v=>Math.abs(v)>eps))path.push({body:translated(body,[0,0,0]),delta:d.slice()});body=translated(body,d);}
 for(let step=0;step<4&&remaining.some(v=>Math.abs(v)>eps);step++){
  const hits=obstacles.map((b,i)=>({i,hit:contact(body,b,remaining)})).filter(x=>x.hit).sort((a,b)=>a.hit.time-b.hit.time||a.i-b.i);
  if(!hits.length){advance(remaining);actual=actual.map((v,k)=>v+remaining[k]);remaining=[0,0,0];break;}
  const t=hits[0].hit.time,travel=remaining.map(v=>v*t);advance(travel);actual=actual.map((v,k)=>v+travel[k]);const axes=new Set();
  for(const h of hits){if(Math.abs(h.hit.time-t)>eps)break;for(const k of h.hit.axes)axes.add(k);contacts.push({obstacle:h.i,time:t,normals:h.hit.normals});}
  remaining=remaining.map((v,k)=>axes.has(k)?0:v*(1-t));
 }
 validate(body);if(obstacles.some(b=>penetration(body,b)))throw Error('Contato não resolvido; movimento rejeitado');
 return {body,actual,remaining,contacts,path,blocked:delta.some((v,k)=>Math.abs(v-actual[k])>1e-8),scope:'caixas AABB rígidas, obstáculos estáticos, sem rotação ou resposta de massa'};
}
const api={validate,penetration,contact,sweepOverlap,move};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSolidContact=api;
})(typeof globalThis!=='undefined'?globalThis:this);

'use strict';
(function(G){

const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clamp=t=>Math.max(0,Math.min(1,t)),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
function validate(c){if(!c||!vec(c.a)||!vec(c.b)||!Number.isFinite(c.r)||c.r<=0)throw Error('Cápsula inválida');return c;}
function distance(a,b){validate(a);validate(b);const u=sub(a.b,a.a),v=sub(b.b,b.a),w=sub(a.a,b.a),A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w),candidates=[[0,C?clamp(E/C):0],[1,C?clamp((E+B)/C):0],[A?clamp(-D/A):0,0],[A?clamp((B-D)/A):0,1]],den=A*C-B*B;
if(den>1e-14*A*C){const s=(B*E-C*D)/den,t=(A*E-B*D)/den;if(s>=0&&s<=1&&t>=0&&t<=1)candidates.push([s,t]);}
let best=null;for(const [s,t] of candidates){const p=mix(a.a,a.b,s),q=mix(b.a,b.b,t),d=Math.hypot(...sub(p,q));if(!best||d<best.distance)best={distance:d,p,q};}const gap=best.distance-a.r-b.r;return {...best,gap,penetration:Math.max(0,-gap),contact:Math.abs(gap)<=1e-9,overlap:gap< -1e-9};}
function fromRig(R,j,angles={},factor=.15){if(!Number.isFinite(factor)||factor<.02||factor>.4)throw Error('Raio proporcional inválido');const fk=R.forward(j,angles);return j.flatMap((b,i)=>{if(b.parent<0)return [];const a=fk[b.parent].p,c=fk[i].p,r=Math.hypot(...sub(b.p,j[b.parent].p))*factor;if(r<=1e-10)throw Error('Osso sem comprimento');return [{id:b.id,parent:b.parent,index:i,a,b:c,r}];});}
function report(R,j,angles={},factor=.15){const colliders=fromRig(R,j,angles,factor),hits=[];let checked=0;for(let i=0;i<colliders.length;i++)for(let k=i+1;k<colliders.length;k++){const a=colliders[i],b=colliders[k];if(a.parent===b.parent||a.parent===b.index||b.parent===a.index)continue;checked++;const d=distance(a,b);if(d.overlap)hits.push({a:a.id,b:b.id,penetration:d.penetration});}return {colliders,hits,checked,scope:'aproximação por cápsulas; juntas adjacentes excluídas; não substitui malha real'};}

const api={distance,fromRig,report};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerCapsuleCollision=api;
})(typeof globalThis!=='undefined'?globalThis:this);

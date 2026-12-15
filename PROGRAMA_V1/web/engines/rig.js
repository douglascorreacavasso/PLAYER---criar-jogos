'use strict';
(function(G){

const DQ=typeof module==='object'&&module.exports?require('./dual_quaternion.js'):G.PlayerDualQuaternion;
const Volume=typeof module==='object'&&module.exports?require('./volume_guard.js'):G.PlayerVolumeGuard;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),mul=(a,b)=>a.map(r=>b[0].map((_,i)=>r.reduce((s,x,j)=>s+x*b[j][i],0))),mv=(a,b)=>a.map(r=>dot(r,b)),I=[[1,0,0],[0,1,0],[0,0,1]];
const template=[
['pelvis',-1,0,.51,0],['spine',0,0,.65,0],['chest',1,0,.76,0],['neck',2,0,.86,0],['head',3,0,.95,0],
['clavicleL',2,-.12,.79,0],['upperArmL',5,-.23,.77,0],['forearmL',6,-.36,.64,0],['handL',7,-.47,.52,0],
['clavicleR',2,.12,.79,0],['upperArmR',9,.23,.77,0],['forearmR',10,.36,.64,0],['handR',11,.47,.52,0],
['thighL',0,-.11,.47,0],['shinL',13,-.12,.24,0],['footL',14,-.12,.04,.04],['toeL',15,-.12,.015,.12],
['thighR',0,.11,.47,0],['shinR',17,.12,.24,0],['footR',18,.12,.04,.04],['toeR',19,.12,.015,.12]];
function fit(M,m){if(!M.inspect(m).ok)throw Error('Malha inválida');const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const v of m.v)for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k]);}const w=max[0]-min[0],h=max[1]-min[1],d=max[2]-min[2];if(h<1e-6||w<1e-6)throw Error('Use um corpo orientado em Y vertical');return template.map(([id,parent,x,y,z])=>({id,parent,p:[(min[0]+max[0])/2+x*w,min[1]+y*h,(min[2]+max[2])/2+z*d]}));}
function validate(j){if(!Array.isArray(j)||j.length!==template.length||j.some((b,i)=>b.id!==template[i][0]||b.parent!==template[i][1]||!Array.isArray(b.p)||b.p.length!==3||!b.p.every(Number.isFinite)))throw Error('Esqueleto inválido');}
function rotation(a){if(!Array.isArray(a)||a.length!==3||!a.every(v=>Number.isFinite(v)&&Math.abs(v)<=360))throw Error('Rotação inválida');const [x,y,z]=a.map(v=>v*Math.PI/180),c=Math.cos,s=Math.sin;return mul(mul([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]],[[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]]),[[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]);}
function forward(j,angles={}){validate(j);const out=[];for(const b of j){const local=rotation(angles[b.id]||[0,0,0]);if(b.parent<0){out.push({p:[...b.p],r:local});continue;}const parent=out[b.parent],offset=sub(b.p,j[b.parent].p);out.push({p:add(parent.p,mv(parent.r,offset)),r:mul(parent.r,local)});}return out;}
function bind(M,m,j){validate(j);if(!M.inspect(m).ok||m.v.length>60000)throw Error('Malha inválida');return m.v.map(v=>{const rank=j.map((b,i)=>{if(b.parent<0)return {i,d:Math.hypot(...sub(v,b.p))};const a=j[b.parent].p,u=sub(b.p,a),t=Math.max(0,Math.min(1,dot(sub(v,a),u)/Math.max(1e-12,dot(u,u))));return {i:b.parent,d:Math.hypot(...sub(v,add(a,u.map(x=>x*t))))};}).sort((a,b)=>a.d-b.d||a.i-b.i);const unique=[];for(const q of rank)if(!unique.some(t=>t.i===q.i)){unique.push(q);if(unique.length===3)break;}const weights=unique.map(q=>1/Math.max(1e-8,q.d*q.d)),total=weights.reduce((a,b)=>a+b,0);return unique.map((q,i)=>({i:q.i,w:weights[i]/total}));});}
function deform(m,j,weights,angles={}){const f=forward(j,angles);if(weights.length!==m.v.length)throw Error('Pesos incompatíveis');return {v:m.v.map((v,k)=>{const p=[0,0,0];let sum=0;for(const q of weights[k]){if(!f[q.i]||!Number.isFinite(q.w)||q.w<0)throw Error('Peso inválido');const a=add(f[q.i].p,mv(f[q.i].r,sub(v,j[q.i].p)));for(let i=0;i<3;i++)p[i]+=a[i]*q.w;sum+=q.w;}if(Math.abs(sum-1)>1e-5)throw Error('Pesos não normalizados');return p;}),f:m.f.map(f=>[...f])};}

function deformSolid(M,m,j,weights,angles={},previous=null,{mode='linear'}={}){if(!['linear','dual'].includes(mode))throw Error('Método de deformação inválido');const next=mode==='dual'?DQ.deform({forward},m,j,weights,angles):deform(m,j,weights,angles);M.assertSolid(next);const report=Volume.check(M,m,next,{previous});if(!report.ok){const bad=report.components.find(c=>!c.ok);throw Error('Bloqueio volumétrico: '+bad.reason+' (face '+bad.firstFace+', volume final '+(bad.ratio*100).toFixed(1)+'% do original)');}if(previous)M.transitionSolid(previous,next);return next;}
const api={deformSolid,template,fit,validate,forward,bind,deform};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerRigEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

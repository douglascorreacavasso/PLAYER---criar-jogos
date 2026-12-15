'use strict';
(function(G){

function validate(weights,n,bones){if(!Array.isArray(weights)||weights.length!==n||weights.some(a=>!Array.isArray(a)||!a.length||a.length>4||new Set(a.map(q=>q?.i)).size!==a.length||a.some(q=>!q||!Number.isInteger(q.i)||q.i<0||q.i>=bones||!Number.isFinite(q.w)||q.w<=0)||Math.abs(a.reduce((s,q)=>s+q.w,0)-1)>1e-5))throw Error('Pesos inválidos');return weights;}
function paint(mesh,weights,bones,{vertex,bone,radius=.2,strength=.5}={}){
 validate(weights,mesh.v.length,bones);if(!Number.isInteger(vertex)||vertex<0||vertex>=mesh.v.length||!Number.isInteger(bone)||bone<0||bone>=bones||!Number.isFinite(radius)||radius<=0||!Number.isFinite(strength)||strength<=0||strength>1)throw Error('Pincel de pesos inválido');
 const center=mesh.v[vertex];let affected=0;const next=weights.map((a,i)=>{const d=Math.hypot(...mesh.v[i].map((v,k)=>v-center[k]));if(d>=radius)return a.map(q=>({...q}));const t=(1-d/radius)*strength,old=a.find(q=>q.i===bone)?.w||0,w=old+(1-old)*t;if(w-old<1e-9)return a.map(q=>({...q}));const rest=a.filter(q=>q.i!==bone).sort((a,b)=>b.w-a.w||a.i-b.i).slice(0,3),sum=rest.reduce((s,q)=>s+q.w,0);affected++;if(!sum||w>=1-1e-9)return [{i:bone,w:1}];return [{i:bone,w},...rest.map(q=>({i:q.i,w:q.w/sum*(1-w)}))];});validate(next,mesh.v.length,bones);return {weights:next,affected};
}

const api={validate,paint};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSkinWeights=api;
})(typeof globalThis!=='undefined'?globalThis:this);

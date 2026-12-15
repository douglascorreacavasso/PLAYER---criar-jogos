'use strict';
(function(G){
const Contact=typeof module==='object'&&module.exports?require('./solid_contact.js'):G.PlayerSolidContact;
const TYPES=['chao','cubo','moeda','inicio','chegada','inimigo'],solid=o=>o.t==='chao'||o.t==='cubo',copy=o=>JSON.parse(JSON.stringify(o)),finite=v=>Number.isFinite(v)&&Math.abs(v)<=1000;
const sizes={chao:[6,1,6],cubo:[2,1,2],moeda:[.35,.35,.35],inicio:[.7,1,.7],chegada:[.8,1,.8],inimigo:[.7,1,.7]},colors={chao:'#7a9a62',cubo:'#b48e72',moeda:'#f5d05e',inicio:'#6ae2d5',chegada:'#73e18c',inimigo:'#ed897a'};
function box(o){const p=[o.x,o.y,o.z],s=[o.w,o.h,o.d];return {min:p.map((v,k)=>v-s[k]/2),max:p.map((v,k)=>v+s[k]/2)};}
function object(t,p=[0,0,0]){if(!TYPES.includes(t))throw Error('Tipo inválido');const [w,h,d]=sizes[t];return {t,x:p[0],y:p[1],z:p[2],w,h,d,cor:colors[t]};}
function audit(input){
 const errors=[];if(!input||!Array.isArray(input.objetos)||input.objetos.length<2||input.objetos.length>256)return {ok:false,errors:['Mundo requer 2–256 objetos.'],world:null};
 const objects=[];for(let i=0;i<input.objetos.length;i++){const o=input.objetos[i];if(!o||!TYPES.includes(o.t)||![o.x,o.y,o.z].every(finite)){errors.push('Objeto '+i+': tipo ou posição inválida');continue;}
 const n={...object(o.t,[o.x,o.y,o.z]),...copy(o)};if(![n.w,n.h,n.d].every(v=>finite(v)&&v>=.01&&v<=200)){errors.push('Objeto '+i+': dimensão inválida');continue;}
 if(n.t==='inicio'){[n.w,n.h,n.d]=sizes.inicio;}if(!/^#[0-9a-f]{6}$/i.test(n.cor||''))n.cor=colors[n.t];objects.push({...n,index:i});}
 if(errors.length)return {ok:false,errors,world:null};
 const starts=objects.filter(o=>o.t==='inicio'),ends=objects.filter(o=>o.t==='chegada'),walls=objects.filter(solid);
 if(starts.length!==1)errors.push('Exatamente um início necessário');if(ends.length!==1)errors.push('Exatamente uma chegada necessária');if(!walls.length)errors.push('Pelo menos um sólido necessário');
 for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++)if(Contact.penetration(box(walls[i]),box(walls[j])))errors.push('Sólidos '+walls[i].index+' e '+walls[j].index+' interpenetrados');
 for(const o of [...starts,...ends])for(const w of walls)if(Contact.penetration(box(o),box(w)))errors.push(o.t+' '+o.index+' dentro do sólido '+w.index);
 const world={...copy(input),objetos:objects.map(({index,...o})=>o),ceu:/^#[0-9a-f]{6}$/i.test(input.ceu||'')?input.ceu:'#2a3350'};
 return {ok:!errors.length,errors,world};
}
function create(project){const r=audit(project?.mundo3d);if(!r.ok)throw Error(r.errors.join('; '));const world=r.world,objects=world.objetos,obstacles=objects.filter(solid).map(box),start=objects.find(o=>o.t==='inicio'),initial=box(start),coins=objects.map((o,i)=>o.t==='moeda'?i:-1).filter(i=>i>=0),goal=box(objects.find(o=>o.t==='chegada')),hazards=objects.filter(o=>o.t==='inimigo').map(box),lives=project.regras?.vidas,limit=project.regras?.tempo,meta=project.regras?.meta;
 const state={body:copy(initial),vy:0,grounded:false,paused:false,pausa:false,t:0,vidas:Number.isInteger(lives)&&lives>0?Math.min(99,lives):3,moedas:0,pontos:0,removed:[],fim:null},collected=new Set(),fall=Math.min(...obstacles.map(b=>b.min[1]))-6;
 const end=(venceu,motivo)=>{state.fim={venceu,motivo,pontos:state.pontos,t:state.t,vidas:state.vidas,moedas:state.moedas};};
 function damage(){state.vidas--;if(state.vidas<=0){end(false,'vidas');return;}state.body=copy(initial);state.vy=0;state.grounded=false;}
 function step(input={}){
  if(state.fim||state.pausa||state.paused)return state;const dt=1/60;state.t+=dt;
  const x=Number(!!input.dir)-Number(!!input.esq),z=Number(!!input.baixo)-Number(!!input.cima),l=Math.max(1,Math.hypot(x,z)),speed=4.8;
  const ground=Contact.move(state.body,obstacles,[0,-.015,0]);state.grounded=ground.blocked;
  if(input.pulo&&state.grounded)state.vy=7.2;
  state.body=Contact.move(state.body,obstacles,[x/l*speed*dt,0,z/l*speed*dt]).body;
  state.vy=Math.max(-30,state.vy-18*dt);const vertical=Contact.move(state.body,obstacles,[0,state.vy*dt,0]);state.body=vertical.body;if(vertical.blocked){state.grounded=state.vy<0;state.vy=0;}else state.grounded=false;
  for(const i of coins)if(!collected.has(i)&&Contact.penetration(state.body,box(objects[i]))){collected.add(i);state.removed.push(i);state.moedas++;state.pontos+=10;}
  if(state.body.min[1]<fall||hazards.some(h=>Contact.penetration(state.body,h))){damage();return state;}
  const need=meta?.tipo==='moedas'?Math.max(0,Number(meta.n)||0):0;
  if(Contact.penetration(state.body,goal)&&state.moedas>=need)end(true,'chegada');
  else if(Number.isFinite(limit)&&limit>0&&state.t>=limit)end(false,'tempo');
  return state;
 }
 return {world,state,step};
}
const api={TYPES,object,box,solid,audit,create};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerWorld3D=api;
})(typeof globalThis!=='undefined'?globalThis:this);

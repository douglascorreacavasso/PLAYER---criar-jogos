'use strict';
(function(G){
const W=typeof module==='object'&&module.exports?require('./world3d_core.js'):G.PlayerWorld3D;
const C=typeof module==='object'&&module.exports?require('./canonical_project.js'):G.PlayerCanonicalProject;
const schema='player.studio.blocks/1',copy=x=>JSON.parse(JSON.stringify(x)),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),hex=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
const error=m=>{throw Error(m);};
// Studio uses Y-up. A positive quarter turn maps +Z onto +X.
const ring=['front','right','back','left'];
function turnFaces(obj,turns){
 if(!obj.faceMaterials||!turns)return obj;
 const out={};
 for(const [key,value] of Object.entries(obj.faceMaterials)){
  const i=ring.indexOf(key);
  const face=i<0?key:ring[((i+turns)%4+4)%4];
  Object.defineProperty(out,face,{value,enumerable:true,configurable:true,writable:true});
 }
 obj.faceMaterials=out;return obj;
}
function fromStudio(raw,{floor=true}={}){
 const canonical=C.migrate(raw).project;
 if(!['studio.games/1','studio.games.workspace/1'].includes(raw.schema))error('Formato Studio não suportado');
 if(canonical.scenes.length!==1||raw.transitions?.length)error('Mundo nativo PLAYER aceita uma cena; use a ponte isolada para múltiplos níveis.');
 const scene=raw.schema==='studio.games.workspace/1'?raw.levels[0].scene:raw;
 if(!scene.environment||!['flat','desert','snow'].includes(scene.environment.biome)||!Number.isFinite(scene.area)||scene.area<2||scene.area>200)error('Terreno/área não suportado pelo editor de blocos');
 if(scene.clips?.length||!Array.isArray(scene.actors)||scene.actors.length!==1||scene.actors[0].kind!=='player')error('Requer exatamente um jogador e sem NPC/clipes. Use execução isolada para outros casos.');
 if(scene.challenge?.mode!=='exit'||scene.challenge.targets?.length!==1)error('Requer desafio Studio do tipo saída (exit), com um alvo.');
 const entry=scene.actors[0].id,exit=scene.challenge.targets[0],ids=new Set(scene.entities.map(e=>e.id));
 if(!ids.has(entry)||!ids.has(exit)||entry===exit)error('Início/saída inválidos');
 const diagnostics=['Física, tempo, regras e materiais Studio não são equivalentes; metadados são preservados.'];
 const origin=scene.playerBlockBridge?.schema===schema?scene.playerBlockBridge:null;
 const objects=scene.entities.map(e=>{
  if(!vec(e.position)||!vec(e.size)||e.size.some(n=>n<.02||n>200)||!Number.isFinite(e.rotationY)||e.rotationY%90!==0||Math.abs(e.rotationY)>36000||e.rig||e.mesh)error('Entidade não conversível: '+e.id+' (rotação, malha ou rig)');
  let type=e.id===entry?'inicio':e.id===exit?'chegada':null;
  if(!type){if(!['box','slab'].includes(e.shape)||e.body!=='static'||e.collision==='decoration'||e.role==='environment'&&e.collision!=='solid')error('Entidade não é bloco sólido estático: '+e.id);type=e.playerObject?.t==='chao'||e.shape==='slab'?'chao':'cubo';}
  else if(type==='inicio'&&e.body!=='kinematic')error('Jogador Studio precisa ser cinemático');
  const turns=e.rotationY/90;
  if(type==='inicio'&&turns%4!==0)error('Orientação de jogador exige execução Studio.');
  let [w,h,d]=type==='inicio'?[.7,1,.7]:e.size;if(turns%2)[w,d]=[d,w];if(type==='inicio'&&e.size.some((v,i)=>v!==[w,h,d][i]))diagnostics.push('Avatar redimensionado ao colisor PLAYER .7 × 1 × .7.');
  if(type==='chegada'&&!['box','slab'].includes(e.shape))diagnostics.push('Saída '+e.id+' convertida em sensor retangular.');
  const previous=origin&&e.playerObject&&e.playerObject.t===type?copy(e.playerObject):{};
  const o={...previous,t:type,x:e.position[0],y:e.position[1]+h/2,z:e.position[2],w,h,d,cor:hex(e.color)?e.color:W.object(type).cor,studioId:e.id};
  o.studioYaw=e.rotationY;
  turnFaces(o,turns);
  if(e.surface)diagnostics.push('Material Studio '+e.id+' preservado como metadado, não convertido em receita.');
  o.studioSurface=e.surface?copy(e.surface):null;return o;
 });
 if(floor&&!origin){objects.push({...W.object('chao',[0,-.5,0]),w:scene.area,h:1,d:scene.area,cor:hex(scene.environment.ground)?scene.environment.ground:'#7a9a62',studioId:'implicit-floor'});diagnostics.push('Piso implícito Studio convertido em bloco explícito de 1 m.');}
 const world={...(origin?.worldMetadata||{}),objetos:objects,ceu:hex(scene.environment.sky)?scene.environment.sky:'#2a3350',studioBridge:{schema,source:copy(scene),diagnostics}};
 const r=W.audit(world);if(!r.ok)error('Mundo recusado: '+r.errors.join('; '));return {world:r.world,diagnostics};
}
function toStudio(world,name='Mundo PLAYER'){
 const r=W.audit(world);if(!r.ok)error(r.errors.join('; '));const src=r.world;
 if(src.objetos.some(o=>!['chao','cubo','inicio','chegada'].includes(o.t)))error('Moedas/inimigos não são equivalentes ao Studio; exporte pela ponte de projeto ou remova no rascunho.');
 const extent=Math.max(2,...src.objetos.map(o=>2*Math.max(Math.abs(o.x)+o.w/2,Math.abs(o.z)+o.d/2)));
 if(extent>200||src.objetos.some(o=>Math.min(o.w,o.h,o.d)<.02))error('Mundo fora do subconjunto Studio: área ≤ 200 e tamanho ≥ .02');
 const {objetos,studioBridge,...worldMetadata}=src;
 const ids=new Set();
 const entities=objetos.map((o,i)=>{
  const yaw=o.studioYaw??0;
  if(!Number.isFinite(yaw)||yaw%90!==0||Math.abs(yaw)>36000||o.t==='inicio'&&yaw%360!==0)error('Rotação Studio inválida');
  const turns=yaw/90,local=turnFaces(copy(o),-turns);
  let id=typeof o.studioId==='string'&&o.studioId.trim()&&o.studioId.length<=100?o.studioId:'player-block-'+i;
  if(ids.has(id)){id='player-block-'+i;while(ids.has(id))id+='-';}
  ids.add(id);
  const role=o.t==='inicio'?'character':o.t==='chegada'?'environment':'component';return {id,name:o.t,shape:o.t==='chao'?'slab':'box',role,position:[o.x,o.y-o.h/2,o.z],size:turns%2?[o.d,o.h,o.w]:[o.w,o.h,o.d],rotationY:yaw,color:o.cor,mass:1,friction:.5,restitution:.2,body:o.t==='inicio'?'kinematic':'static',group:'',collision:o.t==='chegada'?'decoration':'solid',playerObject:local};});
 const start=entities[objetos.findIndex(o=>o.t==='inicio')],goal=entities[objetos.findIndex(o=>o.t==='chegada')];
 return {schema:'studio.games/1',name:String(name).slice(0,100)||'Mundo PLAYER',area:Math.max(2,extent),genre:'aventura',camera:'orbit',gravity:[0,-9.81,0],environment:{biome:'flat',sky:src.ceu,ground:'#597958',light:1,fog:.15},entities,actors:[{id:start.id,kind:'player',speed:4.8,initial:'idle',home:start.position.slice(),route:[start.position.slice()],rules:[]}],clips:[],source:null,challenge:{id:2,mode:'exit',targets:[goal.id],seconds:90,description:'Alcance a saída (física Studio).'},playerBlockBridge:{schema,worldMetadata:copy(worldMetadata),notice:'Geometria estática; materiais PLAYER permanecem nos metadados playerObject. Física do Studio não é equivalente.'}};
}
const api={schema,fromStudio,toStudio};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerStudioWorldBridge=api;
})(typeof globalThis!=='undefined'?globalThis:this);

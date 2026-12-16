'use strict';
// Canonical authoring pilot; no runtime execution or silent backend conversion.
(function(G){
const SCHEMA='player.project/2', LIMIT=10000000, HISTORY=40;
const fail=m=>{throw new Error(m);}, obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),
 id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(v),
 label=v=>typeof v==='string'&&v.trim().length>0&&v.length<=200,
 num=v=>Number.isFinite(v)&&Math.abs(v)<=1000000,
 vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(num);
function copy(v){
 let count=0;
 function check(x,depth){
  if(++count>500000||depth>80)fail('Limite estrutural JSON');
  if(x===null||typeof x==='string'||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x)))return;
  if(!x||typeof x!=='object'||(!Array.isArray(x)&&Object.getPrototypeOf(x)!==Object.prototype))fail('Valor não JSON');
  for(const k of Object.keys(x)){if(['__proto__','constructor','prototype'].includes(k))fail('Chave reservada');check(x[k],depth+1);}
 }
 check(v,0);const s=JSON.stringify(v);if(s.length>LIMIT)fail('Limite de tamanho JSON');return JSON.parse(s);
}
function transform(t){
 if(!obj(t)||!vec(t.position,3)||!vec(t.rotation,4)||!vec(t.size,3)||t.size.some(x=>x<=0)||Math.abs(Math.hypot(...t.rotation)-1)>1e-6||!['center','base'].includes(t.pivot))fail('Transform inválido');
}
function validate(p){
 if(!obj(p)||p.schema!==SCHEMA||!id(p.id)||!label(p.name)||!Number.isSafeInteger(p.revision)||p.revision<0||!Array.isArray(p.scenes)||!p.scenes.length||p.scenes.length>64||!Array.isArray(p.assets)||p.assets.length>10000)fail('Projeto inválido');
 const assets=new Set();
 for(const a of p.assets){if(!obj(a)||!id(a.id)||assets.has(a.id)||!(/^[a-f0-9]{64}$/).test(a.sha256)||!label(a.license))fail('Recurso inválido');assets.add(a.id);}
 const scenes=new Set();
 for(const s of p.scenes){
  if(!obj(s)||!id(s.id)||scenes.has(s.id)||!label(s.name)||!['1D','2D','2.5D','3D'].includes(s.dimension)||!Number.isInteger(s.tickHz)||s.tickHz<1||s.tickHz>240||!Array.isArray(s.entities)||s.entities.length>2000)fail('Cena inválida');
  if(s.units!==(s.dimension==='3D'?'meter':s.dimension==='1D'?'scalar':'pixel')||s.axis!=='Y-up')fail('Unidades inválidas');
  scenes.add(s.id);const entities=new Map();
  for(const e of s.entities){if(!obj(e)||!id(e.id)||entities.has(e.id)||!label(e.name)||!obj(e.components)||!Array.isArray(e.assetRefs)||e.assetRefs.some(a=>!assets.has(a))||!(e.parent===null||id(e.parent)))fail('Entidade ou referência inválida');transform(e.transform);entities.set(e.id,e);}
  for(const e of entities.values()){let parent=e.parent,seen=new Set([e.id]);while(parent!==null){if(!entities.has(parent)||seen.has(parent))fail('Hierarquia inválida');seen.add(parent);parent=entities.get(parent).parent;}}
 }
 if(!scenes.has(p.entryScene)||!scenes.has(p.activeScene))fail('Cena inicial/ativa inexistente');
 return p;
}
function blank(name='Novo projeto',projectId='project-1'){return validate({schema:SCHEMA,id:projectId,name,revision:0,entryScene:'scene-1',activeScene:'scene-1',assets:[],scenes:[{id:'scene-1',name:'Cena 1',dimension:'3D',units:'meter',axis:'Y-up',tickHz:60,entities:[]}],extensions:{}});}
const yaw=d=>[0,Math.sin(d*Math.PI/360),0,Math.cos(d*Math.PI/360)];
function entity(i,name,position,size,rotation,pivot,components,original){
 return {id:'entity-'+(i+1),name,parent:null,transform:{position,rotation,size,pivot},components,assetRefs:[],extensions:{original:copy(original)}};
}
function migrate(raw){
 const source=copy(raw);
 if(source.schema===SCHEMA)return {project:validate(source),diagnostics:[]};
 const studio=source.schema==='studio.games/1'||source.schema==='studio.games.workspace/1';
 if(!studio&&!Array.isArray(source.mundo3d?.objetos))fail('Formato não suportado neste piloto');
 const workspace=source.schema==='studio.games.workspace/1';
 const levels=workspace?source.levels: [{id:'scene-1',scene:source}];
 if(!Array.isArray(levels)||!levels.length||levels.length>64)fail('Níveis inválidos');
 const p=blank(label(source.name)?source.name:label(source.nome)?source.nome:'Projeto importado');
 const diagnostics=[{code:'SOURCE_PRESERVED',severity:'info',message:'Original integral preservado; nenhuma garantia de equivalência de runtime.'}];
 const warn=(code,scene,detail)=>diagnostics.push({code,scene,severity:'warning',message:detail});
 p.scenes=levels.map((l,i)=>{
  if(!obj(l)||!obj(l.scene)||(workspace&&!id(l.id)))fail('Nível inválido');
  const s=l.scene,sid=workspace?l.id:'scene-'+(i+1),objects=studio?s.entities:s.mundo3d?.objetos;
  if(!Array.isArray(objects)||objects.length>2000)fail('Objetos inválidos');
  if(studio&&s.schema!=='studio.games/1')fail('Cena Studio inválida');
  warn('UNIT_ASSUMPTION',sid,'Escala original assumida em metros para autoria; validar antes de exportar.');
  warn('RUNTIME_NOT_MAPPED',sid,'Regras, atores, clipes, prefabs, materiais avançados e ambiente ficam no original; não compilados.');
  const seen=new Set();
  const entities=objects.map((o,j)=>{
   if(!obj(o))fail('Objeto inválido');
   if(studio){
    if(typeof o.id!=='string'||seen.has(o.id)||!vec(o.position,3)||!vec(o.size,3)||!num(o.rotationY)||typeof o.shape!=='string')fail('Entidade Studio inválida');
    seen.add(o.id);
    const center=o.shape==='box'&&!o.mesh&&!o.rig;
    const pos=o.position.slice();if(center)pos[1]+=o.size[1]/2;
    if(!center)warn('BASE_PIVOT',sid,'Pivô de base preservado: '+o.id);
    return entity(j,label(o.name)?o.name:'Entidade '+(j+1),pos,o.size.slice(),yaw(o.rotationY),center?'center':'base',{geometry:{shape:o.shape},appearance:{color:o.color??null},sourceId:o.id},o);
   }
   if(!['chao','cubo','moeda','inicio','chegada','inimigo'].includes(o.t))fail('Tipo PLAYER desconhecido');
   const defaults={chao:[6,1,6],cubo:[2,1,2],moeda:[.35,.35,.35],inicio:[.7,1,.7],chegada:[.8,1,.8],inimigo:[.7,1,.7]}[o.t];
   return entity(j,o.t,[o.x,o.y,o.z],[o.w??defaults[0],o.h??defaults[1],o.d??defaults[2]],[0,0,0,1],'center',{geometry:{shape:'box'},appearance:{color:o.cor??null},legacyType:o.t},o);
  });
  return {id:sid,name:label(s.name)?s.name:'Cena '+(i+1),dimension:'3D',units:'meter',axis:'Y-up',tickHz:studio?120:60,entities};
 });
 p.entryScene=workspace?source.entry:p.scenes[0].id;p.activeScene=workspace?source.active:p.entryScene;
 if(workspace&&source.transitions?.length)warn('TRANSITIONS_NOT_MAPPED',p.entryScene,'Transições originais preservadas, mas não compiladas.');
 p.extensions={sourceFormat:studio?source.schema:'player.legacy3d',original:source,diagnostics};
 return {project:validate(copy(p)),diagnostics:copy(diagnostics)};
}
function store(initial){
 let p=validate(copy(initial)),undo=[],redo=[];
 const get=()=>copy(p);
 function advance(next,history){next.revision=p.revision+1;validate(copy(next));history.push(p);if(history.length>HISTORY)history.shift();p=next;return get();}
 function check(revision){if(revision!==p.revision)fail('Conflito de revisão');}
 function apply(command){
  const c=copy(command);check(c.expectedRevision);
  const n=get();const scene=n.scenes.find(s=>s.id===c.sceneId);
  switch(c.kind){
   case 'project.rename':n.name=c.name;break;
   case 'scene.add':{
    if(!id(c.id)||!label(c.name)||!['1D','2D','2.5D','3D'].includes(c.dimension))fail('Nova cena inválida');
    n.scenes.push({id:c.id,name:c.name,dimension:c.dimension,units:c.dimension==='3D'?'meter':c.dimension==='1D'?'scalar':'pixel',axis:'Y-up',tickHz:60,entities:[]});n.activeScene=c.id;break;
   }
   case 'entity.add':if(!scene)fail('Cena inexistente');scene.entities.push(copy(c.entity));break;
   case 'entity.remove':{
    if(!scene||!scene.entities.some(e=>e.id===c.entityId))fail('Entidade inexistente');
    if(scene.entities.some(e=>e.parent===c.entityId))fail('Remova ou mova os filhos primeiro');
    scene.entities=scene.entities.filter(e=>e.id!==c.entityId);break;
   }
   case 'scene.select':if(!scene)fail('Cena inexistente');n.activeScene=scene.id;break;
   case 'entity.edit':{
    const e=scene?.entities.find(x=>x.id===c.entityId);if(!e)fail('Entidade inexistente');
    e.name=c.name;e.transform=copy(c.transform);break;
   }
   case 'entity.transform':case 'entity.rename':case 'entity.reparent':{
    const e=scene?.entities.find(x=>x.id===c.entityId);if(!e)fail('Entidade inexistente');
    if(c.kind==='entity.transform')e.transform=copy(c.transform);
    else if(c.kind==='entity.rename')e.name=c.name;
    else e.parent=c.parent;
    break;
   }
   default:fail('Comando não registrado');
  }
  const result=advance(n,undo);redo=[];return result;
 }
 function travel(from,to,revision){check(revision);if(!from.length)return get();const target=copy(from[from.length-1]);const result=advance(target,to);from.pop();return result;}
 return {get,apply,undo:rev=>travel(undo,redo,rev),redo:rev=>travel(redo,undo,rev),serialize:()=>JSON.stringify(get()),runtimeSnapshot:get};
}
const api={SCHEMA,blank,validate:p=>validate(copy(p)),migrate,store};
if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerCanonicalProject=api;
})(typeof globalThis!=='undefined'?globalThis:this);

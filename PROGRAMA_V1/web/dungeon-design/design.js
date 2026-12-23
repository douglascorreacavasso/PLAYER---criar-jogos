'use strict';
(function(G){
const clone=x=>JSON.parse(JSON.stringify(x)),need=(v,m)=>{if(!v)throw Error(m)},int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const forms={
920100:{slug:'guardiao-prisma',kind:'monster',name:'Guardião Prisma',level:8,hpMultiplier:1.5,attack:5,mechanic:'alternate',pattern:['strike','guard','strike'],cooldown:12,window:8,maxGold:12,buff:'focus',pct:12,seconds:20,description:'Alternar ataque, defesa e ataque quebra o prisma; repetir não rende ouro. Defesa temporária via interface nativa, não invulnerabilidade.'},
920101:{slug:'tesoureiro-de-pedra',kind:'monster',name:'Tesoureiro de Pedra',level:7,hpMultiplier:1.7,attack:3,mechanic:'sequence',pattern:['left','right','guard'],cooldown:18,window:8,maxGold:18,buff:'none',pct:0,seconds:0,description:'Tesoureiro anuncia três símbolos. Resolvê-los rende ouro; não há recompensa automática ao matar.'},
920102:{slug:'relogio-vivo',kind:'monster',name:'Relógio Vivo',level:10,hpMultiplier:1.4,attack:7,mechanic:'timed',pattern:['dodge'],cooldown:14,window:5,maxGold:16,buff:'speed',pct:15,seconds:15,description:'Relógio avisa antes do golpe. Esquiva entre o segundo 2 e 3 rende ouro e velocidade. Ataque real depende de alvo/alcance nativo.'},
920103:{slug:'eco-orbe',kind:'monster',name:'Eco-Orbe',level:9,hpMultiplier:1.2,attack:4,mechanic:'sequence',pattern:['right','left','right'],cooldown:16,window:8,maxGold:14,buff:'focus',pct:20,seconds:12,description:'Eco de direções: recordar o caminho vale ouro e concentração; sem teleporte ou captura.'},
930100:{slug:'cofre-revezamento',kind:'machine',name:'Cofre de Revezamento',level:1,hpMultiplier:0,attack:0,mechanic:'sequence',pattern:['guard','left','right'],cooldown:25,window:10,maxGold:20,buff:'none',pct:0,seconds:0,description:'Três etapas de desafio; ouro autorizado uma única vez por rodada.'},
930101:{slug:'fonte-agilidade',kind:'machine',name:'Fonte de Agilidade',level:1,hpMultiplier:0,attack:0,mechanic:'sequence',pattern:['left','right'],cooldown:20,window:6,maxGold:3,buff:'speed',pct:25,seconds:18,description:'Frequência e duração limitadas; efeito não cumulativo.'},
930102:{slug:'biblioteca-runas',kind:'machine',name:'Biblioteca de Runas',level:1,hpMultiplier:0,attack:0,mechanic:'sequence',pattern:['guard','strike','guard'],cooldown:22,window:8,maxGold:6,buff:'focus',pct:25,seconds:20,description:'Memorizar runas concede foco; se o jogo não tiver atributo equivalente, omite buff.'},
930103:{slug:'alambique-arcano',kind:'machine',name:'Alambique Arcano',level:1,hpMultiplier:0,attack:0,mechanic:'alchemy',pattern:['right','guard'],cooldown:24,window:8,maxGold:8,buff:'choice',pct:15,seconds:16,description:'Escolher receita individual: esquerda velocidade ou direita foco, depois confirmar com defesa. Sem duplo produto.'}
};
for(const f of Object.values(forms))Object.freeze(f.pattern),Object.freeze(f);Object.freeze(forms);
const ids=Object.freeze(Object.keys(forms).map(Number)),monsterIds=Object.freeze(ids.filter(k=>forms[k].kind==='monster'));
const limits=Object.freeze({heroGold:60,instanceGold:60,dayGold:240,maxBuffPct:25,maxBuffSeconds:20,events:4096,instances:40,heroes:30});
const mkCatalog=()=>ids.map(id=>({id,...clone(forms[id]),population:forms[id].kind==='monster'?'review-custom-coringa':'not-monster',authority:'native-review-only'}));
const capDelta=(id,kind,approvedIds)=>kind==='monster'&&monsterIds.includes(id)&&Array.isArray(approvedIds)&&approvedIds.includes(id)?0:kind==='monster'?1:0;
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const str=(v)=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(v);
function newSession(hostInstances,heroIds){
 need(Array.isArray(hostInstances)&&hostInstances.length>0&&hostInstances.length<=limits.instances,'Limite de instâncias da fixture (não é cap nativo)');
 need(Array.isArray(heroIds)&&heroIds.length&&heroIds.length<=limits.heroes&&heroIds.every(str)&&new Set(heroIds).size===heroIds.length,'Heróis inválidos');
 const instances={}; for(const o of hostInstances){need(keys(o,['key','id'])&&str(o.key)&&ids.includes(o.id)&&!Object.hasOwn(instances,o.key)&&!['__proto__','constructor','prototype'].includes(o.key),'Instância inválida');instances[o.key]={id:o.id,remaining:limits.instanceGold,nextAt:0,active:null};}
 const heroes={};for(const hero of heroIds){need(!['__proto__','constructor','prototype'].includes(hero),'ID reservado');heroes[hero]={remaining:limits.heroGold,speedUntil:0,focusUntil:0,speedPct:0,focusPct:0};}
 return {schema:'player-dungeon-sim-state/1',tick:0,seen:{},events:0,remaining:limits.dayGold,instances,heroes};
}
function applyEvent(old,e){
 need(old?.schema==='player-dungeon-sim-state/1','Estado inválido');
 need(keys(e,['key','at','type','hero','instance','action'])&&str(e.key)&&str(e.hero)&&str(e.instance)&&!['__proto__','constructor','prototype'].includes(e.key)&&int(e.at,0,86400)&&['begin','act','timeout'].includes(e.type)&&['','strike','guard','dodge','left','right'].includes(e.action),'Evento inválido');
 if(Object.hasOwn(old.seen,e.key)){need(old.seen[e.key]===JSON.stringify(e),'Reuso de chave com evento divergente');return {state:old,effects:[],status:'duplicate'};}
 need(e.at>=old.tick&&Object.hasOwn(old.heroes,e.hero)&&Object.hasOwn(old.instances,e.instance)&&old.events<limits.events,'Evento fora de ordem/escopo');
 need((e.type==='act')===(e.action!==''),'Ação/evento divergente');
 const state=clone(old),s=state.instances[e.instance],hero=state.heroes[e.hero],f=forms[s.id],effects=[];
 state.tick=e.at;state.events++;state.seen[e.key]=JSON.stringify(e);
 let status='ignored';
 for(const h of Object.values(state.heroes))for(const b of ['speed','focus'])if(e.at>=h[b+'Until'])h[b+'Pct']=0;
 const emit=(kind,value,extra={})=>effects.push({key:e.key+'-'+effects.length,eventKey:e.key,id:s.id,hero:e.hero,instance:e.instance,kind,value,...extra,authority:'proposal-only'});
 const cooldown=()=>{s.active=null;s.nextAt=e.at+f.cooldown;};
 const success=(selected=f.buff)=>{
   const gold=Math.min(f.maxGold,hero.remaining,s.remaining,state.remaining);hero.remaining-=gold;s.remaining-=gold;state.remaining-=gold;
   if(gold)emit('gold',gold);
   if(selected==='speed'||selected==='focus'){
    // Never extend or stack an active buff even if another item is used.
    if(e.at>=hero[selected+'Until']){hero[selected+'Until']=e.at+f.seconds; hero[selected+'Pct']=f.pct;emit(selected,f.pct,{seconds:f.seconds});}
   }
   cooldown();status='success';
 };
 const expire=()=>{
   if(s.active&&e.at>s.active.until){if(f.mechanic==='timed'&&s.active.hero===e.hero)emit('timed-hazard',f.attack,{requiresNativeRangeLos:true});cooldown();status='expired';return true;}return false;
 };
 if(s.active&&s.active.hero!==e.hero){
   // Another hero cannot clear or steal the current challenge. Host must use timeout event for actual active hero.
   return {state,effects,status:'occupied'};
 }
 if(expire())return {state,effects,status};
 if(e.type==='begin'){
  if(!s.active&&e.at>=s.nextAt){s.active={hero:e.hero,since:e.at,until:e.at+f.window,progress:0,choice:null};status='started';}
  else status='cooldown';
 }else if(s.active){
  const a=s.active;
  if(e.type==='timeout')status='waiting';
  else if(f.mechanic==='timed'){
   const elapsed=e.at-a.since;
   if(e.action==='dodge'&&elapsed>=2&&elapsed<=3)success();else status='miss';
  }else if(f.mechanic==='alchemy'){
   if(a.progress===0&&(e.action==='left'||e.action==='right')){a.choice=e.action==='left'?'speed':'focus';a.progress=1;status='progress';}
   else if(a.progress===1&&e.action==='guard')success(a.choice);
   else {a.progress=0;a.choice=null;status='reset';}
  }else if(e.action===f.pattern[a.progress]){
    a.progress++;status='progress';if(a.progress===f.pattern.length)success();
  }else {a.progress=0;status='reset';}
 }
 need(state.remaining>=0&&hero.remaining>=0&&s.remaining>=0,'Budget negativo');
 return {state,effects,status};
}
const MeshV=[-.5,-.5,-.5,.5,-.5,-.5,.5,.5,-.5,-.5,.5,-.5,-.5,-.5,.5,.5,-.5,.5,.5,.5,.5,-.5,.5,.5],MeshI=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,7,6,3,6,2,0,4,7,0,7,3,1,2,6,1,6,5];
const shape={
920100:{colors:[[.12,.25,.45,1],[.24,.9,.83,1]],parts:[['torax',[0,.82,0],[.7,.9,.6]],['pedestal',[0,.15,0],[.8,.3,.68]],['gema',[0,1.47,0],[.38,.38,.38]],['braco-e',[-.54,.83,0],[.24,.65,.25]],['braco-d',[.54,.83,0],[.24,.65,.25]]]},
920101:{colors:[[.38,.32,.24,1],[.95,.72,.13,1]],parts:[['base',[0,.18,0],[.88,.36,.78]],['cofre',[0,.7,0],[.83,.65,.7]],['tampa',[0,1.08,0],[.94,.12,.77]],['fecho',[0,.8,.37],[.15,.18,.08]]]},
920102:{colors:[[.25,.19,.4,1],[.98,.62,.22,1]],parts:[['chassi',[0,.8,0],[.68,.85,.4]],['relogio',[0,1.26,.15],[.62,.62,.33]],['ponteiro',[0,1.3,.36],[.09,.38,.06]],['pe-e',[-.24,.15,0],[.23,.3,.35]],['pe-d',[.24,.15,0],[.23,.3,.35]]]},
920103:{colors:[[.16,.27,.52,1],[.8,.33,.99,1]],parts:[['orbe',[0,1,0],[.54,.54,.54]],['anel-e',[-.5,1,0],[.12,.68,.16]],['anel-d',[.5,1,0],[.12,.68,.16]],['foco',[0,1,.32],[.18,.18,.1]]]},
930100:{colors:[[.28,.19,.11,1],[.96,.76,.22,1]],parts:[['cofre',[0,.38,0],[.95,.76,.69]],['tampa',[0,.8,0],[.99,.15,.74]],['placa',[0,.48,.4],[.36,.25,.09]]]},
930101:{colors:[[.16,.34,.36,1],[.1,.8,.98,1]],parts:[['bacia',[0,.18,0],[1.1,.36,1.1]],['coluna',[0,.65,0],[.35,.85,.35]],['agua',[0,1.13,0],[.52,.25,.52]]]},
930102:{colors:[[.4,.22,.12,1],[.6,.4,.95,1]],parts:[['mesa',[0,.38,0],[.88,.76,.7]],['livro',[0,.82,0],[.6,.12,.45]],['runa',[0,1,.02],[.16,.3,.1]],['apoio',[0,.16,0],[.96,.1,.72]]]},
930103:{colors:[[.25,.43,.25,1],[.92,.42,.78,1]],parts:[['fornalha',[0,.25,0],[.85,.5,.75]],['frasco-esq',[-.26,.76,0],[.22,.42,.24]],['frasco-dir',[.26,.76,0],[.22,.42,.24]],['tubo',[0,1.05,0],[.12,.45,.13]]]}
};
function model(id,bridge){
 need(ids.includes(id)&&bridge,'ID/ponte inválidos');const s=shape[id],moving=[4,2,2,2,1,2,1,3][ids.indexOf(id)],part=s.parts[moving],pivot=[part[1][0],part[1][1]+part[2][1]*.5,part[1][2]];
 const ns=[{nome:'raiz',pai:-1,malha:-1,t:[0,0,0],r:[0,0,0,1],s:[1,1,1]},{nome:'articulacao',pai:0,malha:-1,t:pivot,r:[0,0,0,1],s:[1,1,1]}];
 const order=s.parts.map((_,i)=>i).filter(i=>i!==moving).concat(moving);
 for(const i of order){const [nome,t,scale]=s.parts[i];ns.push({nome,pai:i===moving?1:0,malha:i%2,t:i===moving?t.map((x,k)=>x-pivot[k]):t.slice(),r:[0,0,0,1],s:scale.slice()});}
 const m={formato:'rip-modelo/1',nome:'player-autoral-'+forms[id].slug,pixel:true,origem:'PLAYER procedural fixture original',raizes:[0],nos:ns,malhas:s.colors.map((_,mat)=>[{v:MeshV.slice(),i:MeshI.slice(),n:[],uv:[],mat}]),mats:s.colors.map((cor,i)=>({nome:'material-'+i,tex:null,cor:cor.slice(),emissao:[0,0,0],corte:null,transp:false,duplo:false})),anims:[]};
 bridge.validateModel(m);m.anims.push(bridge.procedural(m,1,18,2));return bridge.validateModel(m);
}
async function createPackage(bridge){
 const assets=[];for(const id of ids){const m=model(id,bridge);assets.push({id,rmodelo:m,sha256:await bridge.digest(JSON.stringify(m))});}
 return {schema:'player-rip-dungeon-catalog/1',version:1,target:'native-review-only',revision:'qa18-design-r1',catalog:mkCatalog(),assets,limits:clone(limits),compatibility:{runtime:'pending-native-integration',noDirectGameplayAuthority:true,authorialProcedural:true}};
}
async function validatePackage(p,b){
 need(p&&keys(p,['schema','version','target','revision','catalog','assets','limits','compatibility']),'Campos pacote');
 const exact=await createPackage(b);need(JSON.stringify(p)===JSON.stringify(exact),'Pacote modificado/IDs/modelos ou regras divergentes');return {ok:true,assets:exact.assets.length,authority:'native-review-only'};
}
async function importText(text,b){need(typeof text==='string'&&text.length<=2*1024*1024,'Tamanho/encoding inválido');const obj=JSON.parse(text);need(text===JSON.stringify(obj),'Texto não canônico/possível chave duplicada');return validatePackage(obj,b);}
const api={forms,ids,monsterIds,limits,mkCatalog,capDelta,newSession,applyEvent,model,createPackage,validatePackage,importText};
if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerDungeonDesign=api;
})(typeof globalThis==='undefined'?this:globalThis);

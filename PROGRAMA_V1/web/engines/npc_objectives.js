'use strict';
(function(G){
const copy=o=>JSON.parse(JSON.stringify(o)),point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y),same=(a,b)=>a.x===b.x&&a.y===b.y;
function descriptor(o){
 if(!o||!['go','pickup','patrol','challenge'].includes(o.type))throw Error('Objetivo inválido');
 const points=o.type==='patrol'?o.points:[o.target];if(!Array.isArray(points)||!points.length||points.length>128||!points.every(point))throw Error('Destino inválido');
 if(o.id!==undefined&&(typeof o.id!=='string'||!o.id||o.id.length>100))throw Error('ID de objetivo inválido');
 const limit=o.maxTicks??600,cooldown=o.cooldownTicks??4;
 if(!Number.isInteger(limit)||limit<1||limit>100000||!Number.isInteger(cooldown)||cooldown<1||cooldown>600)throw Error('Limites do objetivo inválidos');
 return {key:JSON.stringify([o.id??null,o.type,points.map(p=>[p.x,p.y])]),points,limit,cooldown};
}
function step(nav,grid,state,objective){
 const d=descriptor(objective),s=copy(state);s.event=null;
 if(!point(s)||!Number.isFinite(s.hp))throw Error('Estado NPC inválido');
 if(s.hp<=0){s.pose='defeat';s.status='encerrado';return s;}
 if(s.task?.key!==d.key){s.task={key:d.key,ticks:0,done:false,cooldown:0};s.waypoint=0;}
 const t=s.task;
 if(t.done){s.pose=objective.type==='pickup'?'pickup':'idle';s.status='concluído';return s;}
 if(t.ticks>=d.limit){s.pose='idle';s.status='tempo esgotado';return s;}
 t.ticks++;t.cooldown=Math.max(0,t.cooldown-1);
 const target=d.points[objective.type==='patrol'?s.waypoint:0];
 if(!target)throw Error('Índice de patrulha inválido');
 if(same(s,target)){
  if(!nav.path(grid,s,target)){s.pose='idle';s.status='bloqueado';return s;}
  if(objective.type==='pickup'){s.pose='pickup';s.event='pickup';s.status='concluído';t.done=true;}
  else if(objective.type==='patrol'){s.waypoint=(s.waypoint+1)%d.points.length;s.pose='idle';s.status='patrulha';}
  else if(objective.type==='challenge'){s.pose='aim';s.status='requisito: equipamento';if(objective.equipped){s.status='ação de jogo';if(!t.cooldown){s.pose='fire';s.event='game_attack';t.cooldown=d.cooldown;}}}
  else{s.pose='idle';s.status='concluído';t.done=true;}
  return s;
 }
 const p=nav.path(grid,s,target);if(!p||p.length<2){s.pose='idle';s.status='bloqueado';return s;}
 s.x=p[1].x;s.y=p[1].y;s.pose=objective.run?'run':'walk';s.status='navegando';return s;
}
function reset(state){const s=copy(state);delete s.task;s.waypoint=0;s.event=null;return s;}
// Inventário da sessão: a ativação de tarefa não cria novamente um item consumido.
function stepRuntime(nav,grid,runtime,objective){
 if(!runtime||!Array.isArray(runtime.collected)||runtime.collected.length>16384||
    runtime.collected.some(k=>typeof k!=='string'||!k||k.length>160)||
    new Set(runtime.collected).size!==runtime.collected.length)throw Error('Inventário da sessão inválido');
 const d=descriptor(objective),collected=runtime.collected.slice(),npc=step(nav,grid,runtime.npc,objective);
 if(objective.type==='pickup'&&npc.hp>0&&npc.task?.key===d.key&&npc.task.done){
  const key=objective.id===undefined?'cell:'+objective.target.x+','+objective.target.y:'item:'+objective.id;
  if(npc.event==='pickup'){
   if(collected.includes(key)){npc.event=null;npc.task.pickupResult='already';}
   else{if(collected.length>=16384)throw Error('Inventário cheio');collected.push(key);npc.task.pickupResult='new';}
  }
  npc.status=npc.task.pickupResult==='already'?'item já coletado':npc.task.pickupResult==='new'?'item coletado':npc.status;
 }
 return {npc,collected};
}
// Coordenador de prévia: ocupação exclusiva por célula, inventário comum e prioridade rotativa.
function stepTeam(nav,grid,team,objectives){
 if(!team||!Array.isArray(team.actors)||!team.actors.length||team.actors.length>32||
    !Number.isSafeInteger(team.tick)||team.tick<0||team.tick>=Number.MAX_SAFE_INTEGER||
    !Array.isArray(objectives)||objectives.length!==team.actors.length)throw Error('Equipe inválida');
 const actors=copy(team.actors),ids=new Set(),cells=new Set(),key=p=>p.x+','+p.y;
 for(const a of actors){
  if(!a||typeof a.id!=='string'||!a.id||a.id.length>100||ids.has(a.id)||!point(a)||!Number.isFinite(a.hp)||
     cells.has(key(a))||!nav.path(grid,a,a))throw Error('NPC ou ocupação inválida');
  ids.add(a.id);cells.add(key(a));
 }
 let collected=team.collected,events=[];
 // O primeiro ator muda a cada tick; os demais veem as posições já confirmadas.
 const order=actors.map((_,i)=>(i+team.tick%actors.length)%actors.length);
 for(const i of order){
  const a=actors[i],occupied=new Set(actors.filter((_,j)=>j!==i).map(key));
  const blockedGrid=grid.map((row,y)=>Array.from(row,(c,x)=>occupied.has(x+','+y)?'#':c).join(''));
  const next=stepRuntime(nav,blockedGrid,{npc:a,collected},objectives[i]);
  actors[i]=next.npc;collected=next.collected;
  if(next.npc.event)events.push({actorId:a.id,type:next.npc.event});
 }
 return {tick:team.tick+1,actors,collected,events};
}
// Definição autoral versionada, independente do progresso da sessão.
function validateMission(nav,grid,definition){
 if(!definition||definition.schema!=='player.npc.mission/1'||typeof definition.name!=='string'||!definition.name.trim()||definition.name.length>100||
 !Array.isArray(definition.items)||!definition.items.length||definition.items.length>128)throw Error('Definição de missão inválida');
 const ids=new Set(),positions=new Set();
 const items=definition.items.map(item=>{
  if(!item||typeof item.id!=='string'||!/^mission-[1-9][0-9]{0,5}$/.test(item.id)||ids.has(item.id)||!point(item.target)||!nav.path(grid,item.target,item.target))throw Error('Item de missão inválido');
  const k=item.target.x+','+item.target.y;if(positions.has(k))throw Error('Célula já possui item');
  ids.add(item.id);positions.add(k);return {id:item.id,target:{x:item.target.x,y:item.target.y}};
 });
 return {schema:definition.schema,name:definition.name.trim(),items};
}
function editMission(nav,grid,definition,command){
 const d=validateMission(nav,grid,definition);
 if(!command)throw Error('Comando de missão inválido');
 if(command.type==='rename')d.name=command.name;
 else if(command.type==='add'){
  let i=1;const ids=new Set(d.items.map(x=>x.id));while(ids.has('mission-'+i))i++;
  if(!point(command.target))throw Error('Destino inválido');
  d.items.push({id:'mission-'+i,target:{x:command.target.x,y:command.target.y}});
 }else if(command.type==='remove'){
  if(!d.items.some(x=>x.id===command.id))throw Error('Item inexistente');
  d.items=d.items.filter(x=>x.id!==command.id);
 }else throw Error('Comando de missão desconhecido');
 return validateMission(nav,grid,d);
}
function resetMissionInventory(collected){
 if(!Array.isArray(collected))throw Error('Inventário inválido');
 return collected.filter(k=>typeof k!=='string'||!/^item:mission-[1-9][0-9]{0,5}$/.test(k));
}
// Missão de coleta cooperativa: reserva única, seleção por distância real na grade e progresso derivado do inventário.
function planMission(nav,grid,team,items){
 if(!team||!Array.isArray(team.actors)||!team.actors.length||team.actors.length>32||
 !Array.isArray(team.collected)||!Array.isArray(items)||!items.length||items.length>128)throw Error('Missão inválida');
 const ids=new Set(),positions=new Set(),key=p=>p.x+','+p.y;
 for(const item of items){
  if(!item||typeof item.id!=='string'||!item.id||item.id.length>100||ids.has(item.id)||!point(item.target)||positions.has(key(item.target))||!nav.path(grid,item.target,item.target))throw Error('Item de missão inválido');
  ids.add(item.id);positions.add(key(item.target));
 }
 const complete=items.filter(item=>team.collected.includes('item:'+item.id)).length;
 const pending=items.filter(item=>!team.collected.includes('item:'+item.id));
 const candidates=[],assigned=new Set(),reserved=new Set(),goals=team.actors.map(a=>({type:'go',target:{x:a.x,y:a.y}})),reservations=[];
 // Rotas estáticas determinam a atribuição; stepTeam trata ocupação dinâmica.
 for(const [i,a] of team.actors.entries()){
  if(a.hp<=0)continue;
  for(const item of pending){
   const route=nav.path(grid,a,item.target);if(!route)continue;
   const goal={type:'pickup',id:item.id,target:{x:item.target.x,y:item.target.y},run:true};
   const retained=a.task?.key===descriptor(goal).key&&a.task.ticks<600&&!a.task.done;
   candidates.push({i,item,goal,cost:route.length-1,retained});
  }
 }
 candidates.sort((a,b)=>Number(b.retained)-Number(a.retained)||a.cost-b.cost||a.i-b.i||(a.item.id<b.item.id?-1:a.item.id>b.item.id?1:0));
 for(const c of candidates){
  if(assigned.has(c.i)||reserved.has(c.item.id))continue;
  assigned.add(c.i);reserved.add(c.item.id);goals[c.i]=c.goal;
  reservations.push({actorId:team.actors[c.i].id,itemId:c.item.id,distance:c.cost});
 }
 return {goals,reservations,complete,total:items.length,finished:complete===items.length,unassigned:pending.filter(x=>!reserved.has(x.id)).map(x=>x.id)};
}
const api={step,reset,stepRuntime,stepTeam,planMission,validateMission,editMission,resetMissionInventory};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerNPCObjectives=api;
})(typeof globalThis!=='undefined'?globalThis:this);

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
const api={step,reset};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerNPCObjectives=api;
})(typeof globalThis!=='undefined'?globalThis:this);

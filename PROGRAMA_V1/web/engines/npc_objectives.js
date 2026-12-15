'use strict';
(function(G){

const copy=o=>JSON.parse(JSON.stringify(o));
function step(nav,grid,state,objective){const s=copy(state);if(s.hp<=0){s.pose='defeat';s.status='encerrado';return s;}if(!['go','pickup','patrol','challenge'].includes(objective.type))throw Error('Objetivo inválido');const target=objective.type==='patrol'?objective.points?.[s.waypoint||0]:objective.target;if(!target)throw Error('Destino ausente');if(s.x===target.x&&s.y===target.y){if(objective.type==='pickup'){s.pose='pickup';s.event='pickup';s.status='concluído';}else if(objective.type==='patrol'){s.waypoint=((s.waypoint||0)+1)%objective.points.length;s.pose='idle';s.status='patrulha';}else if(objective.type==='challenge'){s.pose=objective.equipped?'fire':'aim';s.event=objective.equipped?'game_attack':null;s.status=objective.equipped?'ação de jogo':'requisito: equipamento';}else{s.pose='idle';s.status='concluído';}return s;}const p=nav.path(grid,s,target);s.event=null;if(!p||p.length<2){s.pose='idle';s.status='bloqueado';return s;}s.x=p[1].x;s.y=p[1].y;s.pose=objective.run?'run':'walk';s.status='navegando';return s;}

const api={step};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerNPCObjectives=api;
})(typeof globalThis!=='undefined'?globalThis:this);

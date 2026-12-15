'use strict';
(function(G){

function run(Motor,audit,project,index=project.faseAtual||0,{steps=900}={}){
 if(!Number.isInteger(steps)||steps<60||steps>1800)throw Error('Limite de 60 a 1800 passos por tentativa');
 const report=audit.inspect(project,index);if(!report.ok)return {audit:report,runs:[],status:'bloqueado por validação estrutural'};
 const top=['aventura','labirinto'].includes(report.genre),route=report.route,policies=top?(route?['rota','direita']:['direita','baixo']):['direita','saltos periódicos','saltos frequentes'],runs=[];
 for(const policy of policies){const p=JSON.parse(JSON.stringify(project));p.faseAtual=index;p.blocos=[];let next=1;const neutral={esq:false,dir:false,cima:false,baixo:false,pulo:false,acao:false};
 const robo=(time,st,api)=>{const input={...neutral};if(policy==='rota'){const j=st.j,T=api.tile;while(next<route.length){const q=route[next],dx=(q.x+.5)*T-(j.x+j.w/2),dy=(q.y+.5)*T-(j.y+j.h/2);if(Math.abs(dx)<3&&Math.abs(dy)<3){next++;continue;}if(Math.abs(dx)>=Math.abs(dy)){input.dir=dx>0;input.esq=dx<0;}else{input.baixo=dy>0;input.cima=dy<0;}break;}}else{input.dir=policy!=='baixo';input.baixo=policy==='baixo';if(policy==='saltos periódicos')input.pulo=time%1.1<.55;if(policy==='saltos frequentes')input.pulo=time%.65<.32;if(report.genre==='nave')input.acao=true;}return input;};
 const game=Motor.criar(null,p,{headless:true,semSom:true,robo});let executed=0,invalid=false;for(;executed<steps&&!game.estado.fim;executed++){game.passo();const j=game.estado.j;if(![j.x,j.y,j.vx,j.vy,game.estado.vidas].every(Number.isFinite)){invalid=true;break;}}
 const s=game.estado;runs.push({policy,steps:executed,time:s.t,status:invalid?'estado numérico inválido':s.fim?.venceu?'vitória observada':s.fim?'derrota observada':'inconclusivo no limite',reason:s.fim?.motivo||null,lives:s.vidas,coins:s.moedas,position:[s.j.x,s.j.y],events:s.registro.slice(-30)});
 }
 return {audit:report,runs,status:runs.some(r=>r.status==='vitória observada')?'vitória observada em teste isolado':'nenhuma vitória nas tentativas limitadas',scope:'motor 2D real em modo headless, políticas simples, sem scripts personalizados; ausência de vitória não prova impossibilidade'};
}

const api={run};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerGameplaySmoke=api;
})(typeof globalThis!=='undefined'?globalThis:this);

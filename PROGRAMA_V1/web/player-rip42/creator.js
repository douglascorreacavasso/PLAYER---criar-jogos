'use strict';
(function(G){
const clone=x=>JSON.parse(JSON.stringify(x)), W=24,H=6;
function scene(start=1,finish=20,coins=[5],allowed=[8,12,16],count=3){
 const row=Array(W).fill('.');row[start]='P';row[finish]='F';for(const x of coins)row[x]='o';
 return {schema:'player.creator-coins/1',permission:'autoral',grid:[...Array.from({length:4},()=>'.'.repeat(W)),row.join(''),'#'.repeat(W)],event:'moedas',goal:count,slots:allowed.map(x=>({x,y:4}))};
}
function validate(spec){
 if(!spec||spec.schema!=='player.creator-coins/1'||spec.permission!=='autoral'||Object.keys(spec).some(k=>!['schema','permission','grid','event','goal','slots'].includes(k))||spec.event!=='moedas'||!Number.isInteger(spec.goal)||spec.goal<1||spec.goal>12||!Array.isArray(spec.slots)||spec.slots.length>12)throw Error('Contrato restrito a meta inteira de moedas em cenário autoral.');
 const a=G.PlayerDesignCore.grid(spec.grid);
 if(a.join('').match(/P/g)?.length!==1||a.join('').match(/F/g)?.length!==1)throw Error('Início e chegada únicos.');
 const slots=spec.slots.map(s=>{if(!s||Object.keys(s).some(k=>!['x','y'].includes(k))||!Number.isInteger(s.x)||!Number.isInteger(s.y)||s.x<0||s.x>=W||s.y<0||s.y>=H)throw Error('Posição inválida');return {x:s.x,y:s.y}});
 if(new Set(slots.map(s=>s.x+','+s.y)).size!==slots.length)throw Error('Posição repetida');
 return {...clone(spec),grid:a,slots};
}
function project(s,grid=s.grid){return {nome:'Percurso autoral de moedas',dimensao:'2d',genero:'plataforma',tile:32,faseAtual:0,fases:[{nome:'Desafio dos cristais',mapa:grid.slice()}],regras:{vidas:3,tempo:0,meta:{tipo:'moedas',n:s.goal}}}}
function qa(p){const a=G.PlayerGameplayAudit.inspect(p),s=G.PlayerGameplaySmoke.run(G.Motor,G.PlayerGameplayAudit,p,0,{steps:900});return {audit:a,runs:s.runs.map(({policy,status,steps,coins})=>({policy,status,steps,coins})),win:s.runs.some(v=>v.status==='vitória observada')}}
function attempt(raw,repair=false){
 const s=validate(raw),p=project(s),baseline=qa(p),missing=s.goal-(baseline.audit.counts.o||0);
 const out={schema:'player.creator-receipt/1',baseline,goal:s.goal,decision:'sem alteração',status:baseline.win?'baseline venceu':'baseline sem vitória',candidate:null,changes:[],project:null};
 if(!repair||baseline.win)return out;
 if(!baseline.audit.ok||missing<=0||missing>6){out.status='abstenção: falha não explicada exclusivamente por falta de moedas';return out}
 // No heuristic path repair: only explicitly authorised empty slots; the native smoke must observe victory.
 const slots=s.slots.filter(q=>s.grid[q.y][q.x]==='.'&&s.grid[q.y+1]?.[q.x]==='#');
 if(slots.length<missing){out.status='abstenção: posições autorizadas livres insuficientes';return out}
 const recipe={schema:'player.design.recipe/1',permission:'autoral',title:'Completar prefab de moedas',prefab:{w:1,h:1,tiles:['o']},instances:slots.slice(0,missing),rule:{event:'moedas',count:s.goal,lives:3,time:0}};
 const plan=G.PlayerDesignCore.apply(s.grid,recipe),candidate=project(s,plan.grid),test=qa(candidate);
 out.candidate=test;out.changes=plan.changes;out.decision='Mantida a meta de '+s.goal+'; adição de '+missing+' moedas nos espaços autorizados, sem tocar início, chegada ou terreno.';
 if(!test.audit.ok||!test.win){out.status='abstenção: nova tentativa sem vitória observada';return out}
 out.project=candidate;out.status='candidata testada — não aplicada';return out;
}
G.PlayerCreator={scene,validate,attempt};
})(globalThis);


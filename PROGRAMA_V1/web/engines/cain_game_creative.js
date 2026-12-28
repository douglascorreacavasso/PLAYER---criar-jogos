/* PLAYER + CAIN Studio R19. Local, deterministic domain adapter; no graph or ML access. */
'use strict';
(function(G){
const VERSION='player-cain-game/1',MAX=4,copy=x=>JSON.parse(JSON.stringify(x));
const stable=x=>JSON.stringify(x),coords=p=>p.join(',');
const BASES=['aventura','labirinto'];
const idFor=c=>{let s=stable(c),h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16).padStart(8,'0');};
function request(comp,options={}){
 if(!BASES.includes(comp?.base))throw Error('CAIN R19 nesta rodada gera apenas labirinto e aventura 2D; outras bases continuam no fluxo original.');
 const title=String(options.title||'').trim();if(!title||title.length>100)throw Error('Dê um nome ao pedido (1–100 caracteres).');
 const goal=options.goal||'chegada';if(!['chegada','moedas'].includes(goal))throw Error('Objetivo não suportado.');
 const seed=Number(options.seed??2026);if(!Number.isSafeInteger(seed)||seed<1||seed>999999999)throw Error('Semente inválida.');
 const budget=Number(options.budget??24);if(!Number.isInteger(budget)||budget<12||budget>60)throw Error('Orçamento de 12–60 alternativas.');
 const a=comp.axes,w=12+Math.round(a.exploracao/15),h=10+Math.round(a.progressao/18),walls=Math.round((w-2)*(h-2)*(.14+a.desafio*.002));
 return {schema:VERSION,title,goal,seed,budget,brief:{domain:'level',title,w,h,walls,minDistance:w+h-6},composition:copy(comp),history:String(options.history||'').slice(0,5000)};
}
function decorate(c,req,eng){
 const g=c.grid.map(r=>r.map(v=>v===1?'#':'.')),s={x:c.start[0],y:c.start[1]},f={x:c.goal[0],y:c.goal[1]},A=eng.PlayerGameplayAudit;
 const path=A.path(g,s,f,{doors:true,hazards:true});if(!path||path.length<7)throw Error('CAIN não entregou um percurso válido.');
 const mark=(p,ch)=>{g[p.y][p.x]=ch;};
 mark(s,'P');mark(f,'F');
 const n=req.goal==='moedas'?Math.max(2,Math.min(6,Math.round(req.composition.axes.exploracao/18))):2;
 // Put coins on the verified route; each advances the actual PLAYER runtime.
 const reserved=new Set([s.x+','+s.y,f.x+','+f.y]);
 const slots=path.slice(1,-1);
 function slot(fraction){let i=Math.min(slots.length-1,Math.max(0,Math.round((slots.length-1)*fraction)));while(i<slots.length&&reserved.has(slots[i].x+','+slots[i].y))i++;if(i===slots.length){i=slots.findIndex(p=>!reserved.has(p.x+','+p.y));}if(i<0)throw Error('Sem posições distintas.');const p=slots[i];reserved.add(p.x+','+p.y);return p;}
 for(let i=0;i<n;i++)mark(slot((i+1)/(n+1)),'o');
 const mechanics=req.composition.mecanicas,applied=['moedas coletáveis','objetivo '+req.goal],deferred=[];
 if(mechanics.chaves===true){let key=slot(.05),door=slot(.75);if(path.indexOf(key)>=path.indexOf(door))throw Error('Ordem chave/porta inválida.');mark(key,'C');mark(door,'D');applied.push('chave e porta na rota (chave antes da porta)');}
 const routeCells=new Set(path.map(p=>p.x+','+p.y));
 for(const [k,symbol,label] of [['armadilhas','^','obstáculo opcional'],['agua','W','água fora da rota']]){
  if(mechanics[k]===true){let done=false;for(let y=1;y<g.length-1&&!done;y++)for(let x=1;x<g[0].length-1&&!done;x++)if(g[y][x]==='.'&&!routeCells.has(x+','+y)){g[y][x]=symbol;done=true;applied.push(label);}if(!done)deferred.push(k+': sem posição fora da rota');}
 }
 if(mechanics.inimigos===true)deferred.push('Inimigos móveis: não homologados neste adaptador, não inseridos.');
 return {map:g.map(r=>r.join('')),route:path,coins:n,applied,deferred};
}
// Use exact profile constructor and real gameplay audit, then replace only scenario with CAIN grid.
function materialize(req,row,eng){
 const C=eng.PlayerGameProfiles,A=eng.PlayerGameplayAudit,comp=req.composition;
 const p=C.createProject(comp,eng,{nome:req.title,historia:req.history,semente:req.seed});
 const d=decorate(row.candidate,req,eng);
 const originalPhases=p.fases.length;
 const phase={...p.fases[0],nome:'Fase CAIN R19',mapa:d.map};
 p.fases=[phase];p.faseAtual=0;
 p.regras.meta={tipo:req.goal,n:req.goal==='moedas'?d.coins:0};
 // Disable sound in these generated scenarios; no music or borrowed assets.
 p.sons={...p.sons,ligado:false,musica:false};
 if(p.perfisJogo){p.perfisJogo.efeitos.aplicado.fases=1;p.perfisJogo.efeitos.naoAplicado.push('CAIN R19: cenário de uma fase validada; '+originalPhases+' fase(s) previstas pelo perfil não foram geradas neste adaptador.',...d.deferred);p.perfisJogo.snapshotRuntime={regras:copy(p.regras),fisica:copy(p.fisica),fases:1,dimensao:p.dimensao};}
 p.origem='PLAYER + CAIN R19: criatividade estrutural';
 const audit=A.inspect(p,0);if(!audit.ok)throw Error(audit.errors.join('; '));
 return {p,d,audit};
}
function simulate(Motor,p,route){
 if(!Motor?.criar)throw Error('Motor real não disponível.');
 let i=1;
 const robo=(time,s,api)=>{const j=s.j,T=api.tile,input={dir:false,esq:false,cima:false,baixo:false,pulo:false,acao:false};while(i<route.length){
  let q=route[i],dx=(q.x+.5)*T-(j.x+j.w/2),dy=(q.y+.5)*T-(j.y+j.h/2);
  if(Math.abs(dx)<3&&Math.abs(dy)<3){i++;continue;}
  if(Math.abs(dx)>=Math.abs(dy)){input.dir=dx>0;input.esq=dx<0;}else{input.baixo=dy>0;input.cima=dy<0;}break;
 }return input;};
 const game=Motor.criar(null,copy(p),{headless:true,semSom:true,robo});
 let count=0;for(;count<1800&&!game.estado.fim;count++){game.passo();const j=game.estado.j;if(![j.x,j.y,j.vx,j.vy,game.estado.vidas].every(Number.isFinite))throw Error('Estado numérico inválido.');}
 return {won:!!game.estado.fim?.venceu,reason:game.estado.fim?.motivo||'limite',steps:count,coins:game.estado.moedas,lives:game.estado.vidas,time:game.estado.t,events:game.estado.registro.slice(-20)};
}
function run(comp,options,eng,feedback=[]){
 const req=request(comp,options);const ca=eng.CAIN_CREATIVE;
 if(!ca?.solve)throw Error('CAIN R19 ausente.');
 // One real CAIN call, both selections derived from the SAME evaluated candidate pool.
 const receipt=ca.solve(req.brief,req.seed,req.budget,null,false);
 let evaluated=new Map();
 function process(row){
  let id=idFor(row.candidate.grid),sig=stable(row.candidate.grid),r=evaluated.get(id);
  if(r){if(r.signature!==sig)throw Error('Colisão de identificador; execução abstida.');return r;}
  try{let {p,d,audit}=materialize(req,row,eng),test=simulate(eng.Motor,p,d.route);
   r={id,score:row.assessment.score,descriptor:copy(row.assessment.descriptor),strategy:row.candidate.strategy,trial:row.trial,project:p,route:d.route,applied:d.applied,deferred:d.deferred,test,audit:{ok:audit.ok,counts:audit.counts,warnings:audit.warnings}};
  }catch(e){r={id,error:String(e.message||e),test:{won:false}};}r.signature=sig;evaluated.set(id,r);return r;
 }
 const baseline=receipt.baseline.map(process),portfolio=receipt.portfolio.map(process);
 const rejected=new Set(feedback.filter(x=>x?.scope===scope(req)&&x.verdict==='reject').map(x=>x.id));
 const accepted=new Set(feedback.filter(x=>x?.scope===scope(req)&&x.verdict==='accept').map(x=>x.id));
 const candidates=portfolio.filter(r=>r.test.won&&!rejected.has(r.id)).sort((a,b)=>Number(accepted.has(b.id))-Number(accepted.has(a.id)));
 return {schema:VERSION,request:req,engine:'CAIN Studio R19 creative_briefs.js',oracleCalls:receipt.metrics.oracleCalls,metrics:copy(receipt.metrics),baseline,portfolio,candidates,scope:scope(req),feedbackApplied:feedback.filter(x=>x.scope===scope(req)).map(copy),abstained:!candidates.length,limitations:['Aventura e labirinto 2D, uma fase.','Novidade geométrica relativa à mesma busca, não comprova inédita no mundo.','Teste do motor com rota automática e sem scripts; não substitui playtest humano.','O placar de CAIN mede utilidade de domínio, não gosto humano.','Nenhum grafo ou modelo ML alterado.']};
}
function scope(req){return stable([req.title,req.history,req.goal,req.seed,req.brief,req.composition]);}
function feedback(run,id,verdict,reason=''){
 if(!run||run.schema!==VERSION||!['accept','reject'].includes(verdict)||!run.portfolio.some(x=>x.id===id)||typeof reason!=='string'||reason.length>300)throw Error('Feedback inválido.');
 return {schema:VERSION,scope:run.scope,id,verdict,reason};
}
function select(run,id,feedbackRows=[]){
 const item=run.candidates.find(c=>c.id===id&&c.test.won);if(!item)throw Error('Candidato não aprovado pelo teste ou rejeitado.');
 if(feedbackRows.some(f=>f.scope===run.scope&&f.id===id&&f.verdict==='reject'))throw Error('Candidato rejeitado.');
 const p=copy(item.project);
 p.creativeRecipe={schema:VERSION,engine:run.engine,request:copy(run.request),selected:id,oracleCalls:run.oracleCalls,metrics:copy(run.metrics),baseline:run.baseline.map(summarize),portfolio:run.portfolio.map(summarize),evidence:summarize(item),feedback:feedbackRows.filter(x=>x.scope===run.scope).map(copy),limitations:run.limitations,...(run.r24?{r24:run.r24,validatedRecipe:item.r24}:{})};
 return p;
}
function summarize(r){return {id:r.id,score:r.score,strategy:r.strategy,trial:r.trial,descriptor:r.descriptor,applied:r.applied,deferred:r.deferred,test:r.test,audit:r.audit,error:r.error};}
const api={VERSION,BASES,request,run,feedback,select,simulate};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerCainCreative=api;
})(typeof globalThis!=='undefined'?globalThis:this);


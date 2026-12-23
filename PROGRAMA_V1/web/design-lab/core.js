'use strict';
(function(G){
 const W=24,H=6,CODES='.#oPF^',STAMP='.#o^',clone=x=>JSON.parse(JSON.stringify(x));
 const SOURCE=new Set(['autoral','licenca-permite']);
 const FIELD=['event','count','lives','time'];
 function fail(msg){throw Error(msg);}
 function grid(input){
  if(!Array.isArray(input)||input.length!==H||input.some(s=>typeof s!=='string'||s.length!==W||[...s].some(c=>!CODES.includes(c)))) fail('Grade esperada: 24 × 6, códigos . # o P F ^.');
  return input.slice();
 }
 function id(v){if(typeof v!=='string'||!v.trim()||v.length>100)fail('Nome inválido (limite de 100 caracteres).');return v.trim();}
 function reference(r){
  if(!r||r.schema!=='player.design.reference/1'||!SOURCE.has(r.permission))fail('Referência sem autorização explícita.');
  return {schema:r.schema,title:id(r.title),permission:r.permission,grid:grid(r.grid)};
 }
 function int(x,lo,hi,label){if(!Number.isInteger(x)||x<lo||x>hi)fail(label+' fora de faixa.');return x;}
 function crop(r,x,y,w,h){
  r=reference(r);int(x,0,W-1,'X');int(y,0,H-1,'Y');int(w,1,W-x,'Largura');int(h,1,H-y,'Altura');
  const tiles=r.grid.slice(y,y+h).map(s=>s.slice(x,x+w));
  if(tiles.some(s=>/[PF]/.test(s)))fail('Início/chegada são únicos; não entram no prefab.');
  if(tiles.every(s=>/^\.+$/.test(s)))fail('Selecione pelo menos um componente.');
  return {w,h,tiles};
 }
 function template(p){
  if(!p||!Number.isInteger(p.w)||!Number.isInteger(p.h)||p.w<1||p.w>W||p.h<1||p.h>H||!Array.isArray(p.tiles)||p.tiles.length!==p.h||p.tiles.some(s=>typeof s!=='string'||s.length!==p.w||[...s].some(c=>!STAMP.includes(c)))||p.tiles.every(s=>/^\.+$/.test(s)))fail('Prefab inválido.');
  return {w:p.w,h:p.h,tiles:p.tiles.slice()};
 }
 function rules(r,g){
  if(!r||Object.keys(r).some(k=>!FIELD.includes(k)))fail('Regra desconhecida.');
  const event=r.event,lives=int(r.lives,1,20,'Vidas'),time=int(r.time,0,600,'Tempo');
  if(!['chegada','moedas','tempo'].includes(event))fail('Evento desconhecido.');
  const count=int(r.count,0,W*H,'Quantidade');
  if(event==='moedas'&&(count<1||count>grid(g).join('').split('o').length-1))fail('Meta de moedas excede o mapa ou é zero.');
  if(event==='tempo'&&time<1)fail('Sobrevivência exige tempo positivo.');
  if(event!=='moedas'&&count!==0)fail('Quantidade só se aplica a moedas.');
  return {vidas:lives,meta:{tipo:event,n:count},tempo:time};
 }
 function inputRules(native,g){
  if(!native||typeof native!=='object'||Object.keys(native).some(k=>!['vidas','meta','tempo'].includes(k))||!native.meta||Object.keys(native.meta).some(k=>!['tipo','n'].includes(k)))fail('Regra salva inválida.');
  return rules({event:native.meta.tipo,count:native.meta.n,lives:native.vidas,time:native.tempo},g);
 }
 function recipe(r){
  if(!r||r.schema!=='player.design.recipe/1'||!SOURCE.has(r.permission)||!Array.isArray(r.instances)||!r.instances.length||r.instances.length>24)fail('Receita inválida ou sem proveniência.');
  const p=template(r.prefab),instances=r.instances.map(i=>({x:int(i?.x,0,W-p.w,'X da instância'),y:int(i?.y,0,H-p.h,'Y da instância')}));
  if(!r.rule||Object.keys(r.rule).some(k=>!FIELD.includes(k)))fail('Regra desconhecida.');
  return {schema:r.schema,title:id(r.title),permission:r.permission,prefab:p,instances,rule:clone(r.rule)};
 }
 function apply(base,r){
  const b=grid(base),rr=recipe(r),m=b.map(s=>s.split('')),changes=[];
  for(const i of rr.instances)for(let j=0;j<rr.prefab.h;j++)for(let k=0;k<rr.prefab.w;k++){
   const c=rr.prefab.tiles[j][k],x=i.x+k,y=i.y+j;if(c==='.')continue;
   const old=m[y][x];if(old!=='.'&&old!==c)fail('Conflito em '+x+','+y+'; nada foi alterado.');
   if(old!==c){m[y][x]=c;changes.push({x,y,from:old,to:c});}
  }
  const result=m.map(a=>a.join(''));
  if(result.join('').split('P').length!==2||result.join('').split('F').length!==2)fail('Início e chegada únicos exigidos.');
  return {grid:result,rules:rules(rr.rule,result),changes};
 }
 function compare(ref,target){
  const a=reference(ref).grid,b=grid(target);let exact=0,nonempty=0,hit=0,extra=0,miss=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(a[y][x]===b[y][x])exact++;if(a[y][x]!=='.'){nonempty++;if(a[y][x]===b[y][x])hit++;else miss++;}if(b[y][x]!=='.'&&a[y][x]!==b[y][x])extra++;}
  return {cells:W*H,exact,match:exact/(W*H),nonempty,hit,miss,extra,scope:'rótulos manuais em grade, não similaridade fotográfica'};
 }
 function proof(base,r,target,deps){
  const plan=apply(base,r),repeat=apply(base,r),a=apply(plan.grid,r);
  if(JSON.stringify(plan)!==JSON.stringify(repeat)||a.changes.length)fail('Reprodução ou idempotência falhou.');
  if(!deps?.motor||!deps?.audit||!deps?.smoke)fail('Motores oficiais do PLAYER não disponíveis.');
  const p={nome:'Design - '+recipe(r).title,dimensao:'2d',genero:'plataforma',tile:32,faseAtual:0,fases:[{nome:'Design',mapa:plan.grid}],regras:plan.rules};
  const q=clone(p);q.fases[0].mapa=grid(base);q.regras={vidas:3,meta:{tipo:'chegada',n:0},tempo:0};
  const before=deps.audit.inspect(q),after=deps.audit.inspect(p);
  if(!before.ok||!after.ok)fail('Auditoria estrutural: '+[...before.errors,...after.errors].join('; '));
  const baseline=deps.smoke.run(deps.motor,deps.audit,q,0,{steps:900}),candidate=deps.smoke.run(deps.motor,deps.audit,p,0,{steps:900});
  const win=candidate.runs.some(v=>v.status==='vitória observada');
  const metrics={before:compare(target,base),after:compare(target,plan.grid)};
  const learned=win&&plan.changes.length>0&&metrics.after.match>metrics.before.match;
  return {schema:'player.design.receipt/1',recipe:recipe(r),baseline:{runs:baseline.runs.map(({policy,status,steps,reason,coins})=>({policy,status,steps,reason,coins}))},candidate:{runs:candidate.runs.map(({policy,status,steps,reason,coins})=>({policy,status,steps,reason,coins}))},metrics,changes:plan.changes.length,deterministic:true,idempotent:true,learned,scope:'teste headless nativo com políticas limitadas; aprendizado = receita determinística verificada, sem treino neural',project:p};
 }
 function fixture(){
  const base=Array.from({length:4},()=>'.'.repeat(W));base.push('.P........o.......F.....','#'.repeat(W));
  const target=base.slice();target[4]=target[4].split('').map((c,i)=>[4,9,14].includes(i)?'o':c).join('');
  return {base,reference:{schema:'player.design.reference/1',title:'Exemplo autoral de percurso',permission:'autoral',grid:target},recipe:{schema:'player.design.recipe/1',title:'Três colecionáveis',permission:'autoral',prefab:{w:1,h:1,tiles:['o']},instances:[{x:4,y:4},{x:9,y:4},{x:14,y:4}],rule:{event:'moedas',count:4,lives:3,time:0}}};
 }
 const api={grid,reference,crop,template,recipe,apply,compare,rules,inputRules,proof,fixture};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerDesignCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

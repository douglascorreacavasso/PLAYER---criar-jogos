'use strict';
(function (G) {
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const freeze=o=>Object.freeze(o);
const catalog=freeze({
 'WEB-014':freeze({genre:'Gestão de cidades',names:['Bairro das Águas','Cidade de Pontes','Orçamento Vivo'],requirements:['rua conectada','moradia','emprego','água e energia','receita e manutenção'],rules:['Só lotes junto à rede viária ativa operam.','Moradias crescem de acordo com empregos e serviço disponível.','Água e energia compartilham a capacidade de cada estação.','O caixa paga a manutenção; expansão sem equilíbrio pode quebrar.','Alcance população, atividade e saldo por dois turnos.']}),
 'WEB-016':freeze({genre:'Automação',names:['Linha de Oficina','Fluxo sem Gargalo','Rede de Duas Oficinas'],requirements:['origem','estoques finitos','transformação','vias direcionais','destino'],rules:['Cada ligação transporta no máximo sua capacidade por turno.','O material não atravessa duas ligações no mesmo turno.','Duas unidades brutas rendem uma peça; sem matéria ou espaço a oficina não produz.','Um destino congestionado devolve pressão à cadeia.','Conserve o inventário e alcance a meta no prazo.']}),
 'WEB-028':freeze({genre:'Ritmo visual',names:['Pulso de Luz','Contratempo','Arcos Sustentados'],requirements:['quatro vias','relógio monotônico','janela temporal','acordes e notas sustentadas','pontuação e combo'],rules:['Julgue a entrada pelo erro de tempo, não pelo frame desenhado.','Cada nota só pode ser julgada uma vez; repetir tecla não soma pontos.','Teclas simultâneas em vias distintas são independentes.','Notas sustentadas exigem manter a tecla até a cauda.','O resultado é definido pela precisão acumulada; exercício visual sem áudio.']})
});
function variant(id,v){if(!own(catalog,id)||!int(v,0,2))throw Error('Ficha ou variante inválida');return catalog[id];}
function overlayAtlas(input){
 const out={...input};
 for(const [id,c] of Object.entries(catalog)){
  const old=input[id];
  if(!old||!Array.isArray(old.prototipos)||old.prototipos.length||old.aprovados?.length)continue;
  out[id]={...old,prototipos:[...c.names],regrasR1:true};
 }
 return out;
}
function ownsAtlas(id,v,index){return !!(own(catalog,id)&&int(v,0,2)&&index?.[id]?.regrasR1===true&&index[id].prototipos?.[v]===catalog[id].names[v]);}
const CITY=freeze([
 {money:100,people:10,jobs:8,days:14,reserve:8,label:'Bairro'},
 {money:88,people:18,jobs:18,days:17,reserve:10,label:'Serviços'},
 {money:78,people:14,jobs:14,days:20,reserve:36,label:'Equilíbrio'}
]);
const W=6,H=5, ENTRY=12, cost={road:2,home:6,work:8,service:12}, upkeep={road:0,home:1,work:1,service:2}, cap={home:6,work:6,service:12};
const neighbors=i=>[i%W>0?i-1:-1,i%W<W-1?i+1:-1,i>=W?i-W:-1,i<W*(H-1)?i+W:-1].filter(x=>x>=0);
function urban(v){
 const cfg=CITY[v], cells=Array.from({length:W*H},()=>({type:'empty',people:0})); cells[ENTRY].type='road';
 let s={genre:'WEB-014',variant:v,day:0,cash:cfg.money,cells,status:'running',stable:0,last:{tax:0,upkeep:0,delta:0}};
 function report(){
  const roads=new Set([ENTRY]),q=[ENTRY];
  for(let i=0;i<q.length;i++)for(const n of neighbors(q[i]))if(cells[n].type==='road'&&!roads.has(n)){roads.add(n);q.push(n)}
  const connected=cells.map((c,i)=>c.type==='road'?roads.has(i):c.type!=='empty'&&neighbors(i).some(n=>roads.has(n)));
  let residents=0,activeHomes=0,jobCapacity=0,serviceCapacity=0,activation=0,maintenance=0;
  for(let i=0;i<cells.length;i++){const c=cells[i];residents+=c.people;maintenance+=upkeep[c.type]||0;
   if(!connected[i])continue;
   if(c.type==='home')activeHomes+=cap.home;
   if(c.type==='work')jobCapacity+=cap.work;
   if(c.type==='service')serviceCapacity+=cap.service;
  }
  const activeResidents=cells.reduce((n,c,i)=>n+(connected[i]?c.people:0),0);
  activation=Math.min(activeResidents,jobCapacity,serviceCapacity);
  return {connected,roads:[...roads],residents,activeResidents,homeCapacity:activeHomes,jobCapacity,serviceCapacity,employed:activation,maintenance,serviceShortage:Math.max(0,activeResidents-serviceCapacity),jobShortage:Math.max(0,activeResidents-jobCapacity)};
 }
 function view(){return clone({...s,cells,rule:cfg,report:report(),cost});}
 function reject(reason){return {ok:false,reason,state:view()};}
 function act(a){if(s.status!=='running')return reject('Sessão encerrada');
  if(!a||typeof a!=='object')return reject('Ação inválida');
  if(a.type==='build'){
   if(!int(a.index,0,cells.length-1)||!own(cost,a.building)||cells[a.index].type!=='empty')return reject('Lote ou construção inválidos');
   if(s.cash<cost[a.building])return reject('Caixa insuficiente');
   cells[a.index].type=a.building;s.cash-=cost[a.building];
  } else if(a.type==='remove'){
   if(!int(a.index,0,cells.length-1)||a.index===ENTRY||cells[a.index].type==='empty'||cells[a.index].people>0)return reject('Não pode remover lote ocupado ou entrada');
   cells[a.index].type='empty';
  } else if(a.type==='turn'){
   const r=report();
   let allowed=Math.min(r.homeCapacity,r.jobCapacity,r.serviceCapacity);
   // First evacuate unsupported dwellings, then refill only connected capacity.
   for(let i=0;i<cells.length;i++)if(cells[i].type==='home'){
    if(!r.connected[i])cells[i].people=Math.max(0,cells[i].people-2);
    else {const retained=Math.min(cells[i].people,allowed);cells[i].people=retained;allowed-=retained}
   }
   for(let i=0;i<cells.length;i++)if(cells[i].type==='home'&&r.connected[i]){
    const add=Math.min(2,cap.home-cells[i].people,allowed);cells[i].people+=add;allowed-=add;
   }
   const n=report(),tax=n.employed*2, upkeepNow=n.maintenance;s.cash+=tax-upkeepNow;s.day++;
   s.last={tax,upkeep:upkeepNow,delta:tax-upkeepNow};
   const ok=n.activeResidents>=cfg.people&&n.employed>=cfg.jobs&&s.cash>=cfg.reserve&&n.serviceShortage===0&&n.jobShortage===0;
   s.stable=ok?s.stable+1:0;
   if(s.cash<0)s.status='lost';else if(s.stable>=2)s.status='won';else if(s.day>=cfg.days)s.status='lost';
  } else return reject('Ação desconhecida');
  return {ok:true,state:view()};
 }
 return {view,act};
}
const AUTO=freeze([
 {budget:12,target:8,limit:18,sourceRate:4,processorRate:[2,0],processorCap:[4,4],sinkRate:3},
 {budget:18,target:12,limit:18,sourceRate:6,processorRate:[2,2],processorCap:[6,6],sinkRate:3},
 {budget:28,target:18,limit:20,sourceRate:7,processorRate:[2,2],processorCap:[6,6],sinkRate:4}
]);
function factory(v){
 const cfg=AUTO[v], ids=['source','p1','p2','target'];
 const nodes={source:{type:'source',raw:0,out:0,cap:12},p1:{type:'process',raw:0,out:0,cap:cfg.processorCap[0]},p2:{type:'process',raw:0,out:0,cap:cfg.processorCap[1]},target:{type:'sink',raw:0,out:0,cap:8}};
 let s={genre:'WEB-016',variant:v,tick:0,budget:cfg.budget,status:'running',delivered:0,generated:0,converted:0,links:[],last:{flows:[],blocked:[],made:0,delivered:0}};
 const edges=[['source','p1'],['source','p2'],['p1','target'],['p2','target']];
 function view(){return clone({...s,nodes,goals:cfg,edges})}
 function reject(reason){return {ok:false,reason,state:view()}}
 function invariant(){const raw=nodes.source.raw+nodes.p1.raw+nodes.p2.raw;const products=nodes.p1.out+nodes.p2.out+nodes.target.out+s.delivered;
  return raw+2*products===s.generated&&products===s.converted&&ids.every(k=>nodes[k].raw>=0&&nodes[k].out>=0&&nodes[k].raw<=nodes[k].cap&&nodes[k].out<=nodes[k].cap)}
 function act(a){if(s.status!=='running')return reject('Sessão encerrada');if(!a||typeof a!=='object')return reject('Ação inválida');
  if(a.type==='link'||a.type==='upgrade'||a.type==='unlink'){
   if(!edges.some(([from,to])=>a.from===from&&a.to===to))return reject('Ligação incompatível');
   if((a.from==='p2'||a.to==='p2')&&!cfg.processorRate[1])return reject('Segunda oficina indisponível nesta variante');
   const i=s.links.findIndex(e=>e.from===a.from&&e.to===a.to);
   if(a.type==='link'){if(i>=0||s.budget<2)return reject('Ligação existe ou orçamento insuficiente');s.links.push({from:a.from,to:a.to,capacity:2});s.budget-=2}
   else if(a.type==='upgrade'){if(i<0||s.links[i].capacity>=6||s.budget<2)return reject('Melhoria indisponível');s.links[i].capacity+=2;s.budget-=2}
   else {if(i<0)return reject('Ligação inexistente');s.links.splice(i,1);}
  }else if(a.type==='turn'){
   s.tick++;let made=0,deltaDelivery=0;
   const src=nodes.source, generated=Math.min(cfg.sourceRate,src.cap-src.raw);src.raw+=generated;s.generated+=generated;
   // Only material already in workshop at turn start can be processed.
   ['p1','p2'].forEach((id,i)=>{const n=nodes[id],amount=Math.min(cfg.processorRate[i],Math.floor(n.raw/2),n.cap-n.out);n.raw-=amount*2;n.out+=amount;made+=amount;s.converted+=amount});
   deltaDelivery=Math.min(cfg.sinkRate,nodes.target.out);nodes.target.out-=deltaDelivery;s.delivered+=deltaDelivery;
   const start=clone(nodes),flows=[],blocked=[];
   let links=s.links.slice().sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
   if(s.tick%2===0)links.reverse(); // deterministic round-robin arbitration for competing edges
   for(const e of links){const k=e.from==='source'?'raw':'out',from=nodes[e.from],to=nodes[e.to];
    const available=Math.min(start[e.from][k],from[k]),free=to.cap-to[k];
    const n=Math.min(e.capacity,available,free);
    from[k]-=n;to[k]+=n;flows.push({...e,flow:n});
    if(available>0&&n<Math.min(e.capacity,available))blocked.push({from:e.from,to:e.to,cause:'destino cheio'});
    else if(available>e.capacity)blocked.push({from:e.from,to:e.to,cause:'capacidade da passagem'});
   }
   s.last={flows,blocked,made,delivered:deltaDelivery};
   if(!invariant())throw Error('Invariante de conservação violada');
   if(s.delivered>=cfg.target)s.status='won';else if(s.tick>=cfg.limit)s.status='lost';
  } else return reject('Ação desconhecida');
  return {ok:true,state:view()};
 }
 return {view,act};
}
const RHY=freeze([{step:700,window:180,precise:65,target:75,len:12},{step:505,window:140,precise:50,target:80,len:16},{step:560,window:155,precise:55,target:82,len:16}]);
function rhythm(v){
 const cfg=RHY[v],notes=[];
 let uid=0;
 for(let i=0;i<cfg.len;i++){
   const lane=(i*3+Math.floor(i/3))%4;
   const at=1200+i*cfg.step+(v===1&&i%3===1?120:0);
   const held=v===2&&i%5===2;
   notes.push({id:uid++,lane,at,end:held?at+360:null,status:'pending',score:0,delta:null});
   if(v===2&&i%4===1)notes.push({id:uid++,lane:(lane+2)%4,at,end:null,status:'pending',score:0,delta:null});
 }
 let s={genre:'WEB-028',variant:v,time:0,status:'running',score:0,combo:0,best:0,misses:0,hits:0,keys:[false,false,false,false]};
 const tail=Math.max(...notes.map(n=>n.end||n.at));
 function settle(n,status,points){if(!['pending','held'].includes(n.status))return; n.status=status;n.score=points;s.score+=points;if(points===0){s.combo=0;s.misses++}else{s.combo++;s.hits++;s.best=Math.max(s.best,s.combo)}}
 function update(t){if(!Number.isFinite(t)||t<s.time||t<0||t>300000)return false;
   s.time=t;
   for(const n of notes){
     if(n.status==='pending'&&t>n.at+cfg.window)settle(n,'miss',0);
     else if(n.status==='held'&&t>=n.end){if(s.keys[n.lane])settle(n,'hit',n.headScore);else settle(n,'miss',0)}
   }
   if(t>tail+cfg.window&&notes.every(n=>!['pending','held'].includes(n.status))){s.status=(s.score/notes.length>=cfg.target?'won':'lost')}
   return true;
 }
 function view(){return clone({...s,notes,rule:cfg,accuracy:Math.round(s.score/notes.length),duration:tail+cfg.window+1})}
 function reject(reason){return {ok:false,reason,state:view()}}
 function act(a){if(!a||typeof a!=='object'||!['time','down','up','blur'].includes(a.type))return reject('Ação inválida');
  if(s.status!=='running')return reject('Sessão encerrada');
  if((a.type==='down'||a.type==='up')&&!int(a.lane,0,3))return reject('Via inválida');
  if(!update(a.t))return reject('Relógio não monotônico');
  if(s.status!=='running')return {ok:true,state:view()};
  if(a.type==='blur'){for(let i=0;i<4;i++)s.keys[i]=false;for(const n of notes)if(n.status==='held')settle(n,'miss',0)}
  else if(a.type==='down'){
   if(s.keys[a.lane])return {ok:false,reason:'Tecla já pressionada',state:view()};
   s.keys[a.lane]=true;
   const candid=notes.filter(n=>n.status==='pending'&&n.lane===a.lane&&Math.abs(a.t-n.at)<=cfg.window).sort((x,y)=>Math.abs(a.t-x.at)-Math.abs(a.t-y.at)||x.id-y.id);
   if(candid.length){const n=candid[0];n.delta=Math.round(a.t-n.at);const score=Math.abs(n.delta)<=cfg.precise?100:65;
    if(n.end!==null){n.status='held';n.headScore=score}else settle(n,'hit',score);
   } else {s.combo=0;}
  } else if(a.type==='up'){
   s.keys[a.lane]=false;for(const n of notes)if(n.lane===a.lane&&n.status==='held')settle(n,'miss',0);
  }
  return {ok:true,state:view()};
 }
 return {view,act};
}
function create(id,v=0){variant(id,v);return id==='WEB-014'?urban(v):id==='WEB-016'?factory(v):rhythm(v)}
const api={catalog,overlayAtlas,ownsAtlas,create,version:'PLAYER-ATLAS-REGRAS-R1'};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
G.PlayerGenreRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);


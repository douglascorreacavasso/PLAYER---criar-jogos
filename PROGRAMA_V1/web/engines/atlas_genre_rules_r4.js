/* PLAYER Atlas Regras R4 — três simulações originais, sem dependências. */
(function(G){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const catalog={
 'WEB-011':{genre:'4X',names:['Carta da primeira ilha','Aliança das margens','Horizonte compartilhado'],purpose:'Explorar território, estabelecer postos, pesquisar e negociar antes do rival.',rules:['A neblina só se abre em células vizinhas de terreno conhecido; expansão exige conexão de território.','Terreno gera recursos por turno, melhoria aumenta rendimento; pesquisa tem pré-requisitos e custo.','Comunidades neutras podem participar de acordos; rival ocupa fronteira livre. Objetivos de território, ciência e pactos se combinam.']},
 'WEB-012':{genre:'Tower defense',names:['Guardião do jardim','Corredor de névoa','Farol das partículas'],purpose:'Posicionar filtros fictícios para dispersar partículas antes do jardim.',rules:['Partículas chegam por ondas finitas e percorrem um caminho; filtros agem apenas na cobertura do suporte.','Filtros têm cobertura, intervalo e efeitos distintos; partículas rápidas avançam dois passos, densas reduzem efeito do Pulso. Prepare antes da onda.','Cada partícula dispersada ou que passa pelo fim é contabilizada; preservar a integridade até a última onda.']},
 'WEB-030':{genre:'Deck-building',names:['Travessia de lanternas','Rota das nuvens','Arquivo de montanha'],purpose:'Planejar uma expedição com cartas, energia, previsão e escolhas de baralho.',rules:['Compra limitada de cartas, energia por turno, cartas jogadas e descartadas em pilhas separadas.','O clima previsto reduz suprimentos se o abrigo for insuficiente. Progresso permite avançar etapa.','Recompensa entre etapas acrescenta uma carta ou recupera suprimentos; baralho conserva identidades.']}
};
function overlayAtlas(input){const out={...input};for(const[id,c]of Object.entries(catalog)){const o=input[id];if(o&&Array.isArray(o.prototipos)&&!o.prototipos.length&&!o.aprovados?.length)out[id]={...o,prototipos:[...c.names],regrasR4:true}}return out}
function ownsAtlas(id,v,index){return own(catalog,id)&&int(v,0,2)&&index?.[id]?.regrasR4===true&&index[id].prototipos?.[v]===catalog[id].names[v]}
const W=5,H=5,N=W*H;
function near(i){const a=[];if(i%W>0)a.push(i-1);if(i%W<W-1)a.push(i+1);if(i>=W)a.push(i-W);if(i<N-W)a.push(i+W);return a}
const TERRAIN={plain:{name:'Várzea',yield:[2,0,0]},wood:{name:'Bosque',yield:[1,2,0]},ore:{name:'Colina',yield:[0,2,1]},ruin:{name:'Marco',yield:[0,0,2]},water:{name:'Lago',yield:[1,0,1]}};
const TECH={survey:{name:'Cartografia',cost:3,requires:null},irrigation:{name:'Cultivo',cost:5,requires:'survey'},navigation:{name:'Navegação',cost:6,requires:'survey'},diplomacy:{name:'Conselho',cost:5,requires:'survey'}};
const MAPS=[
 ['plain','wood','ore','water','wood','ruin','wood','plain','ore','plain','ore','wood','plain','plain','water','plain','ruin','wood','ore','plain','wood','water','plain','ore','wood'],
 ['wood','ore','water','plain','ore','plain','ruin','wood','plain','water','ore','plain','plain','wood','ruin','water','wood','ore','plain','wood','plain','ore','water','ruin','plain'],
 ['plain','wood','water','ore','ruin','ore','water','plain','wood','plain','wood','ruin','plain','ore','water','plain','wood','ore','water','ruin','wood','plain','ore','wood','plain']
];
const CIV=[
 {food:9,material:10,science:0,actions:3,turns:12,reveal:8,owned:5,tech:2,pacts:0,reserve:7,communities:[0,24]},
 {food:10,material:10,science:0,actions:3,turns:15,reveal:11,owned:6,tech:3,pacts:1,reserve:10,communities:[0,24]},
 {food:10,material:11,science:0,actions:3,turns:18,reveal:15,owned:7,tech:4,pacts:2,reserve:12,communities:[0,24]}
];
function civ(v){
 const c=CIV[v],terrain=MAPS[v],enemy=new Set([4]),communities=new Set(c.communities),seen=new Set([12,...near(12)]),ours=new Set([12]),improvements=new Set(),research=new Set(),pacts=new Set();
 const s={genre:'WEB-011',variant:v,status:'running',width:W,height:H,turn:1,actions:c.actions,food:c.food,material:c.material,science:c.science,tiles:[],research:[],pacts:[],rival:0,rivalScore:1,goal:{turns:c.turns,reveal:c.reveal,owned:c.owned,tech:c.tech,pacts:c.pacts,reserve:c.reserve},techs:copy(TECH),terrain:copy(TERRAIN),last:'Explore as fronteiras conhecidas; a capital já produz.'};
 const sync=()=>{s.tiles=terrain.map((t,i)=>({i,visible:seen.has(i),terrain:seen.has(i)?t:null,owner:ours.has(i)?'home':seen.has(i)&&enemy.has(i)?'rival':seen.has(i)&&communities.has(i)?'community':null,improved:improvements.has(i),capital:i===12,pact:pacts.has(i)}));s.research=[...research];s.pacts=[...pacts];s.rival=[...enemy].filter(i=>seen.has(i)).length;s.rivalScore=enemy.size};
 const check=()=>{if(seen.size>=c.reveal&&ours.size>=c.owned&&research.size>=c.tech&&pacts.size>=c.pacts&&s.material>=c.reserve){s.status='won';s.last='Horizonte e recursos assegurados!'}};
 const spend=(f,m,k=0)=>{if(s.food<f||s.material<m||s.science<k)return false;s.food-=f;s.material-=m;s.science-=k;return true};
 const connected=i=>near(i).some(j=>ours.has(j));
 function act(a){if(!a||s.status!=='running')return 'Rodada encerrada ou ação inválida';
 if(a.type==='turn'){
  if(s.turn>=c.turns){s.status='lost';s.last='Prazo territorial encerrado.';return null}
  let f=0,m=0,k=0;
  for(const i of ours){const y=TERRAIN[terrain[i]].yield;f+=y[0];m+=y[1];k+=y[2];
   if(improvements.has(i)){if(terrain[i]==='plain'||terrain[i]==='water')f++;else if(terrain[i]==='ruin')k++;else m++}if(research.has('irrigation')&&terrain[i]==='plain')f++;}
  f+=1;m+=1;k+=2;
  if(pacts.size){m+=2*pacts.size;k+=pacts.size}
  s.food+=f-Math.ceil(ours.size/2);s.material+=m;s.science+=k;
  if(s.food<0){s.food=0;s.status='lost';s.last='Abastecimento insuficiente.';sync();return null}
  s.turn++;s.actions=c.actions;
  if(s.turn%3===0){const candidates=[...enemy].flatMap(near).filter(i=>!enemy.has(i)&&!ours.has(i)&&!communities.has(i)&&terrain[i]!=='water').sort((a,b)=>a-b);if(candidates.length)enemy.add(candidates[0])}
  s.last='Turno '+s.turn+' · produção +'+f+' alimentos, +'+m+' materiais, +'+k+' ciência.';
 }else{
  if(!s.actions)return 'Ações do turno esgotadas';
  if(a.type==='explore'){if(!int(a.i,0,N-1)||seen.has(a.i)||!near(a.i).some(j=>seen.has(j)))return 'Explore uma célula vizinha já acessível';seen.add(a.i);s.last='Terreno revelado.';}
  else if(a.type==='claim'){if(!int(a.i,0,N-1)||!seen.has(a.i)||ours.has(a.i)||enemy.has(a.i)||communities.has(a.i)||!connected(a.i)||(terrain[a.i]==='water'&&!research.has('navigation')))return 'Posto exige terreno livre, revelado, conectado e tecnologia adequada';if(!spend(2,3))return 'Recursos insuficientes';ours.add(a.i);s.last='Posto estabelecido.';}
  else if(a.type==='improve'){if(!int(a.i,0,N-1)||!ours.has(a.i)||improvements.has(a.i))return 'Melhoria requer posto próprio ainda não melhorado';if(!spend(0,3))return 'Material insuficiente';improvements.add(a.i);s.last='Posto melhorado.';}
  else if(a.type==='research'){if(!own(TECH,a.tech)||research.has(a.tech)||(TECH[a.tech].requires&&!research.has(TECH[a.tech].requires)))return 'Pesquisa indisponível ou já concluída';if(!spend(0,0,TECH[a.tech].cost))return 'Ciência insuficiente';research.add(a.tech);s.last='Tecnologia: '+TECH[a.tech].name;}
  else if(a.type==='treaty'){if(!int(a.i,0,N-1)||!seen.has(a.i)||!communities.has(a.i)||pacts.has(a.i)||!research.has('diplomacy'))return 'Acordo exige comunidade revelada e Conselho';if(!spend(2,0))return 'Alimento insuficiente';pacts.add(a.i);s.last='Acordo firmado.';}
  else return 'Ação desconhecida';
  s.actions--;
 }
 sync();check();return null;
 }
 sync();return {state:s,act}
}
const FILTERS={pulse:{name:'Pulso',cost:5,damage:3,interval:1},moss:{name:'Musgo',cost:6,damage:1,interval:2,slow:2},ring:{name:'Anel',cost:8,damage:2,interval:2,multi:true}};
const SLOTS=[{id:0,from:0,to:2},{id:1,from:2,to:5},{id:2,from:4,to:7},{id:3,from:6,to:9}];
const DEF=[
 {energy:12,integrity:5,waves:[[3,3,4],[4,5,4,5],[6,6,5,7]]},
 {energy:14,integrity:4,waves:[[4,4,5],[6,5,6,6],[7,8,7,8],[8,9,8,9,10]]},
 {energy:16,integrity:4,waves:[[4,5,6],[6,7,7,8],[8,9,8,10],[9,10,11,10,11],[11,12,12,13,12]]}
];
function defense(v){
 const c=DEF[v],slots=SLOTS.map(q=>({...q,filter:null,level:0,cooldown:0})),s={genre:'WEB-012',variant:v,status:'running',phase:'prep',wave:0,totalWaves:c.waves.length,energy:c.energy,integrity:c.integrity,slots,filters:copy(FILTERS),particles:[],spawned:0,dispersed:0,escaped:0,tick:0,remaining:0,waves:c.waves.map((w,wi)=>w.map((hp,i)=>({hp,kind:v===2&&i%3===1?'dense':v>=1&&i%3===2?'swift':'normal',speed:v>=1&&i%3===2?2:1}))),last:'Prepare os filtros antes de liberar a onda.'};let queue=[],serial=0;
 const finish=()=>{if(!queue.length&&!s.particles.length){s.phase='prep';s.energy+=2;if(s.wave>=s.totalWaves){s.status='won';s.last='Jardim preservado!'}else s.last='Onda resolvida; prepare a seguinte.'}}
 function update(){
  if(s.phase!=='wave'||s.status!=='running')return;
  s.tick++;
  if(queue.length){const p=queue.shift();s.particles.push({id:++serial,pos:0,hp:p.hp,max:p.hp,kind:p.kind,speed:p.speed,slow:0});s.spawned++}s.remaining=queue.length;
  for(const slot of slots){if(!slot.filter)continue;slot.cooldown=Math.max(0,slot.cooldown-1);if(slot.cooldown)continue;const f=FILTERS[slot.filter],targets=s.particles.filter(p=>p.pos>=slot.from&&p.pos<=slot.to).sort((a,b)=>b.pos-a.pos||a.id-b.id);if(!targets.length)continue;
   for(const p of (f.multi?targets:targets.slice(0,1))){p.hp-=Math.max(1,f.damage+slot.level-1-(p.kind==='dense'&&slot.filter==='pulse'?2:0));if(f.slow)p.slow=Math.max(p.slow,f.slow)}
   slot.cooldown=f.interval;
   for(let i=s.particles.length-1;i>=0;i--)if(s.particles[i].hp<=0){s.energy+=2;s.dispersed++;s.particles.splice(i,1)}
  }
  for(let i=s.particles.length-1;i>=0;i--){const p=s.particles[i];if(p.slow)p.slow--;else p.pos+=p.speed;if(p.pos>=10){s.particles.splice(i,1);s.escaped++;s.integrity=Math.max(0,s.integrity-1)}}
  if(!s.integrity){s.status='lost';s.last='O jardim perdeu a integridade.';return}
  s.last='Passo '+s.tick+' · partículas em caminho '+s.particles.length;finish();
 }
 const act=a=>{
  if(!a||s.status!=='running')return 'Rodada encerrada ou ação inválida';
  if(a.type==='build'||a.type==='upgrade'){
   if(s.phase!=='prep'||!int(a.slot,0,slots.length-1))return 'Preparação e suporte válido necessários';
   const q=slots[a.slot];if(a.type==='build'){if(q.filter||!own(FILTERS,a.filter)||s.energy<FILTERS[a.filter].cost)return 'Suporte ocupado, filtro ou energia inválida';s.energy-=FILTERS[a.filter].cost;q.filter=a.filter;q.level=1;q.cooldown=0;s.last='Filtro instalado.'}
   else{const cost=q.filter?FILTERS[q.filter].cost+1:999;if(!q.filter||q.level>=2||s.energy<cost)return 'Melhoria indisponível';s.energy-=cost;q.level++;s.last='Filtro aprimorado.'}
  }else if(a.type==='start'){
   if(s.phase!=='prep'||s.wave>=s.totalWaves)return 'Onda indisponível';
   s.wave++;queue=copy(s.waves[s.wave-1]);s.remaining=queue.length;s.phase='wave';s.tick=0;slots.forEach(q=>q.cooldown=0);s.last='Onda '+s.wave+' iniciada.';
  }else if(a.type==='step'||a.type==='run'){
   if(s.phase!=='wave')return 'Inicie uma onda primeiro';
   if(a.type==='step')update();else{for(let i=0;i<250&&s.phase==='wave'&&s.status==='running';i++)update();if(s.phase==='wave'&&s.status==='running'){s.status='lost';s.last='Limite de simulação da onda excedido.'}}
  }else return 'Ação desconhecida';return null
 };
 return {state:s,act}
}
const CARDS={orient:{name:'Traçar rota',cost:1,progress:3,cover:0,heal:0,draw:0},shelter:{name:'Armar abrigo',cost:1,progress:0,cover:4,heal:0,draw:0},collect:{name:'Repor água',cost:1,progress:0,cover:0,heal:3,draw:0},survey:{name:'Rota longa',cost:2,progress:7,cover:0,heal:0,draw:0},focus:{name:'Revisar caderno',cost:1,progress:0,cover:1,heal:0,draw:2},relay:{name:'Ponte portátil',cost:1,progress:5,cover:1,heal:0,draw:0},camp:{name:'Estação de repouso',cost:1,progress:0,cover:2,heal:5,draw:0},filter:{name:'Trocar plano',cost:0,progress:1,cover:1,heal:0,draw:1}};
const DECK=[
 {supply:16,seed:301,targets:[12,16],weather:[[3,4,3],[4,4,5]],turns:18,min:1,rewards:[['relay','camp','filter']]},
 {supply:17,seed:402,targets:[14,15,20],weather:[[3,4,4],[5,3,5],[5,6,4]],turns:23,min:2,rewards:[['relay','camp','filter'],['relay','camp','filter']]},
 {supply:18,seed:507,targets:[16,18,22],weather:[[4,5,4],[5,5,6],[6,5,7]],turns:26,min:2,rewards:[['relay','camp','filter'],['relay','camp','filter']]}
];
function deck(v){
 const c=DECK[v];let seed=c.seed>>>0,serial=0;const make=name=>({id:++serial,name});
 function rnd(n){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n}
 function shuffle(a){for(let i=a.length-1;i>0;i--){let j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 const s={genre:'WEB-030',variant:v,status:'running',phase:'play',supply:c.supply,maxSupply:c.supply,turn:1,stage:0,stageTurn:0,energy:3,cover:0,progress:0,targets:[...c.targets],weather:copy(c.weather),hazard:c.weather[0][0],draw:shuffle(['orient','shelter','orient','collect','shelter','orient','survey','focus'].map(make)),hand:[],played:[],discard:[],acquired:0,created:8,cards:copy(CARDS),offered:[],goal:{turns:c.turns,min:c.min},last:'Escolha cartas de progresso e prepare abrigo.'};
 function draw(n){for(let i=0;i<n&&s.hand.length<7;i++){if(!s.draw.length&&s.discard.length){s.draw=shuffle(s.discard);s.discard=[]}if(!s.draw.length)break;s.hand.push(s.draw.shift())}}
 function clean(){s.discard.push(...s.hand,...s.played);s.hand=[];s.played=[]}
 function next(){s.energy=3;s.cover=0;s.hazard=c.weather[s.stage][s.stageTurn%c.weather[s.stage].length];draw(4)}
 function stageDone(){if(s.progress<c.targets[s.stage])return;
  if(s.stage===c.targets.length-1){s.status=s.acquired>=c.min?'won':'lost';s.last=s.status==='won'?'Expedição concluída!':'Etapas concluídas sem o mínimo de novas cartas.';return}
  s.phase='reward';s.offered=[...c.rewards[s.stage]];s.last='Etapa concluída. Escolha uma carta ou repouso.';
 }
 function act(a){if(!a||s.status!=='running')return 'Expedição encerrada ou ação inválida';
  if(a.type==='play'){
   if(s.phase!=='play'||!Number.isInteger(a.id))return 'Carta indisponível';
   const idx=s.hand.findIndex(x=>x.id===a.id);if(idx<0)return 'Carta não está na mão';
   const card=s.hand[idx],d=CARDS[card.name];if(s.energy<d.cost)return 'Energia insuficiente';
   s.energy-=d.cost;s.hand.splice(idx,1);s.played.push(card);s.progress=Math.min(c.targets[s.stage],s.progress+d.progress);s.cover+=d.cover;s.supply=Math.min(s.maxSupply,s.supply+d.heal);draw(d.draw);s.last='Carta jogada: '+d.name;stageDone();
  }else if(a.type==='end'){
   if(s.phase!=='play')return 'Escolha a recompensa da etapa';
   const loss=Math.max(0,s.hazard-s.cover);s.supply=Math.max(0,s.supply-loss);clean();
   if(!s.supply||s.turn>=c.turns){s.status='lost';s.last=!s.supply?'Suprimentos esgotados.':'Prazo da expedição encerrado.';return null}
   s.turn++;s.stageTurn++;next();s.last='Novo turno · clima consumiu '+loss+' suprimento(s).';
  }else if(a.type==='choose'){
   if(s.phase!=='reward'||(a.card!=='rest'&&!s.offered.includes(a.card)))return 'Recompensa indisponível';
   clean();if(a.card==='rest')s.supply=Math.min(s.maxSupply,s.supply+5);else{s.discard.push(make(a.card));s.acquired++;s.created++}
   if(s.turn>=c.turns){s.status='lost';s.last='Prazo da expedição encerrado.';return null}
   s.turn++;s.stage++;s.stageTurn=0;s.progress=0;s.offered=[];s.phase='play';next();s.last='Etapa '+(s.stage+1)+' iniciada.';
  }else return 'Ação desconhecida';
  return null
 }
 draw(4);return {state:s,act}
}
function create(id,v){if(!own(catalog,id)||!int(v,0,2))throw Error('Ficha ou variante R4 inválida');const m=id==='WEB-011'?civ(v):id==='WEB-012'?defense(v):deck(v);return Object.freeze({view:()=>copy(m.state),act:a=>{const reason=m.act(a);return {ok:!reason,reason:reason||null,state:copy(m.state)}}})}
const api={catalog:copy(catalog),overlayAtlas,ownsAtlas,create,version:'PLAYER-ATLAS-REGRAS-R4'};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
G.PlayerGenreRulesR4=api;
})(typeof globalThis!=='undefined'?globalThis:this);
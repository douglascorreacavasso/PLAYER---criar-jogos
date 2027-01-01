/* PLAYER Atlas Regras R2 — motores originais, sem dependências externas. */
(function(G){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)), own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const catalog={
 'WEB-015':{genre:'Fazenda',names:['Canteiros da manhã','Horta das duas estações','Colheita de reserva'],purpose:'Gerenciar energia, sazonalidade, insumos e venda.',rules:['Plantar consome caixa e energia; regar ou chuva permite um estágio por dia.','Cultura madura é colhida uma única vez. Incompatível com a estação, murcha.','Vendas retiram estoque; metas de caixa, unidades e diversidade são independentes.']},
 'WEB-048':{genre:'Tycoon / transporte',names:['Cartas para a vila','Entreposto costeiro','Rede de abastecimento'],purpose:'Operar frota, rotas, prazo e demanda.',rules:['Veículos têm capacidade, duração de ida e retorno e custo por turno.','Produção em estoque finito, mercadoria em trânsito e perdas por idade/lotação.','Transferir não dá receita. Só entrega no destino correto, com desconto pela idade.']},
 'WEB-045':{genre:'Jogos de programação',names:['Mensageiro solar','A volta do pátio','Desvio inteligente'],purpose:'Programar um robô que coleta uma amostra e entrega em uma estação.',rules:['Comandos visuais, sequências, repetições e condições verificadas sem executar código livre.','Parede, direção, amostra e destino são estados explícitos. Cada instrução tem custo.','A solução final precisa vencer todos os mapas da variante com o mesmo programa.']}
};
function overlayAtlas(input){
 const out={...input};for(const[id,c] of Object.entries(catalog)){const old=input[id];
 if(old&&Array.isArray(old.prototipos)&&!old.prototipos.length&&!old.aprovados?.length)out[id]={...old,prototipos:[...c.names],regrasR2:true};
 }return out;
}
function ownsAtlas(id,v,index){return own(catalog,id)&&int(v,0,2)&&index?.[id]?.regrasR2===true&&index[id].prototipos?.[v]===catalog[id].names[v]}
const FARM_CROPS={folha:{name:'Folha',cost:2,grow:2,yield:1,price:5,seasons:[0,1]},raiz:{name:'Raiz',cost:4,grow:3,yield:2,price:5,seasons:[0]},fruto:{name:'Fruto',cost:5,grow:3,yield:2,price:6,seasons:[1]}};
const FARM=[
 {money:18,energy:7,days:8,seasonDays:5,rain:[3,7],target:4,distinct:1,reserve:23,plots:5},
 {money:23,energy:8,days:12,seasonDays:6,rain:[2,8],target:8,distinct:2,reserve:37,plots:6},
 {money:17,energy:6,days:14,seasonDays:7,rain:[3,6,10,12],target:8,distinct:3,reserve:38,plots:6}
];
const blank=()=>({crop:null,stage:0,wet:false});
function farm(v){
 const cfg=FARM[v],s={genre:'WEB-015',variant:v,status:'running',day:1,season:0,energy:cfg.energy,money:cfg.money,plots:Array.from({length:cfg.plots},blank),stock:{folha:0,raiz:0,fruto:0},sold:{folha:0,raiz:0,fruto:0},harvested:{folha:0,raiz:0,fruto:0},dead:0,last:'Prepare o primeiro dia.',goal:{units:cfg.target,distinct:cfg.distinct,cash:cfg.reserve,days:cfg.days},crops:copy(FARM_CROPS),rainDays:[...cfg.rain]};
 const check=()=>{const n=Object.values(s.sold).reduce((a,b)=>a+b,0);if(n>=cfg.target&&Object.values(s.sold).filter(x=>x>0).length>=cfg.distinct&&s.money>=cfg.reserve){s.status='won';s.last='Meta de colheita e venda atingida!'}};
 const act=a=>{
 if(!a||s.status!=='running')return 'Jogo encerrado ou ação inválida';
 const k=a.type,p=int(a.plot,0,s.plots.length-1)?s.plots[a.plot]:null;
 if(k==='plant'){
  if(!p||p.crop||!own(FARM_CROPS,a.crop))return 'Lote ou semente inválida';
  const c=FARM_CROPS[a.crop];if(!c.seasons.includes(s.season)||s.money<c.cost||!s.energy)return 'Estação, caixa ou energia insuficiente';
  s.money-=c.cost;s.energy--;p.crop=a.crop;p.stage=0;p.wet=false;s.last='Semeado: '+c.name;
 }else if(k==='water'){
  if(!p?.crop||p.wet||p.stage>=FARM_CROPS[p.crop].grow||!s.energy||cfg.rain.includes(s.day))return 'Este lote não precisa ou não pode receber água';
  p.wet=true;s.energy--;s.last='Regado.';
 }else if(k==='harvest'){
  if(!p?.crop||p.stage<FARM_CROPS[p.crop].grow||!s.energy)return 'Colheita ainda indisponível';
  const c=FARM_CROPS[p.crop];s.stock[p.crop]+=c.yield;s.harvested[p.crop]+=c.yield;s.energy--;s.plots[a.plot]=blank();s.last='Colhido: '+c.yield+' '+c.name;
 }else if(k==='sell'){
  if(!own(s.stock,a.crop)||!int(a.qty,1,s.stock[a.crop]))return 'Estoque insuficiente';
  s.stock[a.crop]-=a.qty;s.sold[a.crop]+=a.qty;s.money+=FARM_CROPS[a.crop].price*a.qty;s.last='Venda concluída.';check();
 }else if(k==='day'){
  if(s.day>=cfg.days){s.status='lost';s.last='Prazo encerrado.';return null}
  const rain=cfg.rain.includes(s.day);for(const p of s.plots){if(p.crop&&(p.wet||rain))p.stage=Math.min(p.stage+1,FARM_CROPS[p.crop].grow);p.wet=false}
  s.day++;s.energy=cfg.energy;s.season=Math.floor((s.day-1)/cfg.seasonDays)%2;
  for(let n=0;n<s.plots.length;n++){const p=s.plots[n];if(p.crop&&!FARM_CROPS[p.crop].seasons.includes(s.season)){s.plots[n]=blank();s.dead++}}
  s.last='Dia '+s.day+(cfg.rain.includes(s.day)?' · chuva prevista':' · tempo aberto');
 }else return 'Ação desconhecida';
 return null;
 };return {state:s,act};
}
const ROUTES=[
 {id:'AH',a:'A',b:'H',time:1,cap:3,buy:7,kind:'food'},
 {id:'HC',a:'H',b:'C',time:1,cap:4,buy:8,kind:'food'},
 {id:'BD',a:'B',b:'D',time:2,cap:3,buy:8,kind:'parts'},
 {id:'AC',a:'A',b:'C',time:3,cap:5,buy:13,kind:'food'},
 {id:'BH',a:'B',b:'H',time:1,cap:3,buy:7,kind:'parts'},
 {id:'HD',a:'H',b:'D',time:1,cap:4,buy:8,kind:'parts'}
];
const TRANS=[
 {money:22,food:2,parts:0,turns:14,foodGoal:7,partsGoal:0,reserve:18,routes:['AH','HC','AC'],fleet:3,cap:10},
 {money:33,food:2,parts:2,turns:18,foodGoal:8,partsGoal:7,reserve:30,routes:['AH','HC','BD','AC','BH','HD'],fleet:4,cap:10},
 {money:35,food:3,parts:2,turns:20,foodGoal:14,partsGoal:10,reserve:45,routes:['AH','HC','BD','AC','BH','HD'],fleet:5,cap:12}
];
function transport(v){
 const c=TRANS[v],nodes=Object.fromEntries(['A','B','H','C','D'].map(n=>[n,[]])),s={genre:'WEB-048',variant:v,status:'running',turn:0,money:c.money,generated:0,expired:0,delivered:{food:0,parts:0},nodes,fleet:[],fleetLimit:c.fleet,bufferCap:c.cap,routes:ROUTES.filter(r=>c.routes.includes(r.id)),goal:{food:c.foodGoal,parts:c.partsGoal,cash:c.reserve,turns:c.turns},last:'Compre veículos para uma rota de coleta e entrega.'};
 let serial=0;
 const dest=k=>k==='food'?'C':'D',life=k=>k==='food'?8:12,rate=k=>k==='food'?9:8;
 const enqueue=(n,item)=>{if(nodes[n].length<c.cap)nodes[n].push(item);else s.expired++};
 const deliver=(r,item)=>{if(r.b===dest(item.kind)){s.delivered[item.kind]++;s.money+=Math.max(2,rate(item.kind)-Math.floor(item.age/2));}else enqueue(r.b,item)};
 const advance=()=>{
  s.turn++;let cost=s.fleet.length;
  s.money-=cost;
  for(const queue of Object.values(nodes))for(let i=queue.length-1;i>=0;i--){queue[i].age++;if(queue[i].age>life(queue[i].kind)){queue.splice(i,1);s.expired++}}
  for(const veh of s.fleet){for(let i=veh.cargo.length-1;i>=0;i--){veh.cargo[i].age++;if(veh.cargo[i].age>life(veh.cargo[i].kind)){veh.cargo.splice(i,1);s.expired++}}
   const r=ROUTES.find(x=>x.id===veh.route);
   if(veh.phase!=='idle'){veh.left--;if(!veh.left){if(veh.phase==='out'){for(const item of veh.cargo)deliver(r,item);veh.cargo=[];veh.phase='return';veh.left=r.time}else veh.phase='idle'}}
  }
  for(const [kind,n,num] of [['food','A',c.food],['parts','B',c.parts]])for(let i=0;i<num;i++){s.generated++;enqueue(n,{kind,age:0,id:++serial})}
  for(const veh of s.fleet){if(veh.phase!=='idle')continue;const r=ROUTES.find(x=>x.id===veh.route),q=nodes[r.a];let n=0;for(let i=0;i<q.length&&n<r.cap;){if(q[i].kind===r.kind){veh.cargo.push(q.splice(i,1)[0]);n++}else i++}if(n){veh.phase='out';veh.left=r.time}}
  if(s.money<0){s.status='lost';s.last='Frota sem caixa para manutenção.'}
  else if(s.delivered.food>=c.foodGoal&&s.delivered.parts>=c.partsGoal&&s.money>=c.reserve){s.status='won';s.last='Entregas e caixa atingidos!'}
  else if(s.turn>=c.turns){s.status='lost';s.last='O prazo de operação terminou.'}
  else s.last='Turno '+s.turn+' · frota '+s.fleet.length+' · custo '+cost;
 };
 const act=a=>{
 if(!a||s.status!=='running')return 'Jogo encerrado ou ação inválida';
 if(a.type==='buy'){const r=s.routes.find(x=>x.id===a.route);if(!r||s.money<r.buy||s.fleet.length>=c.fleet||s.fleet.some(v=>v.route===r.id))return 'Rota, caixa ou limite da frota inválido';s.money-=r.buy;s.fleet.push({route:r.id,phase:'idle',left:0,cargo:[]});s.last='Veículo adquirido para '+r.a+' → '+r.b;}
 else if(a.type==='turn')advance();
 else return 'Ação desconhecida';
 return null
 };return {state:s,act};
}
const MAPS=[
 [{w:5,h:3,start:[0,1,1],sample:[1,1],dock:[4,1],walls:[[2,0],[2,2]]}],
 [{w:5,h:5,start:[0,1,1],sample:[1,1],dock:[3,3],walls:[[2,1],[0,2],[4,2]]}],
 [{w:5,h:5,start:[0,2,1],sample:[1,2],dock:[3,2],walls:[[2,2],[0,0]]},{w:5,h:5,start:[0,2,1],sample:[1,2],dock:[3,2],walls:[[0,0],[4,4]]}]
];
const LIMITS=[9,16,23],OPS=['STEP','LEFT','RIGHT','PICK','DROP','REP2','REP3','END','IF_WALL','ELSE','FI'];
const D=[[0,-1],[1,0],[0,1],[-1,0]];
function compile(tokens,max){
 if(!Array.isArray(tokens)||tokens.length>max||tokens.some(t=>!OPS.includes(t)))return {error:'Programa ou comando inválido'};
 let pos=0;
 function seq(stops,depth){
  if(depth>4)throw Error('Aninhamento demais');const out=[];
  while(pos<tokens.length&&!stops.includes(tokens[pos])){
   const op=tokens[pos++];
   if(op==='REP2'||op==='REP3'){const body=seq(['END'],depth+1);if(tokens[pos++]!=='END'||!body.length)throw Error('Repetição sem corpo ou END');out.push({op:'repeat',n:Number(op.slice(-1)),body})}
   else if(op==='IF_WALL'){const yes=seq(['ELSE','FI'],depth+1);if(!yes.length)throw Error('Condição sem corpo');let no=[];if(tokens[pos]==='ELSE'){pos++;no=seq(['FI'],depth+1);if(!no.length)throw Error('ELSE sem corpo')}if(tokens[pos++]!=='FI')throw Error('Condição sem FI');out.push({op:'if',yes,no})}
   else if(['END','ELSE','FI'].includes(op))throw Error('Fecho fora do bloco');
   else out.push({op});
  }return out;
 }
 try{const ast=seq([],0);if(!ast.length||pos!==tokens.length)throw Error('Programa vazio ou incompleto');
 const code=[];function emit(list){for(const n of list){if(n.op==='repeat'){for(let i=0;i<n.n;i++)emit(n.body)}
 else if(n.op==='if'){const at=code.push({op:'IF_WALL',to:0})-1;emit(n.yes);const jump=code.push({op:'JUMP',to:0})-1;code[at].to=code.length;emit(n.no);code[jump].to=code.length}
 else code.push({op:n.op});if(code.length>100)throw Error('Programa expandido acima de 100 instruções')}}
 emit(ast);return {code};
 }catch(e){return {error:e.message}}
}
function program(v){
 const layouts=MAPS[v],s={genre:'WEB-045',variant:v,status:'editing',tokens:[],limit:LIMITS[v],map:0,layouts:copy(layouts),robot:null,pc:0,steps:0,passed:0,trace:[],last:'Monte um programa e pressione Executar ou Passo.'};let code=[];
 const resetMap=()=>{const m=layouts[s.map];s.robot={x:m.start[0],y:m.start[1],dir:m.start[2],hold:false,remaining:true,delivered:false};s.pc=0;s.steps=0;};
 resetMap();
 const resetExecution=()=>{s.map=0;s.passed=0;s.trace=[];resetMap();s.status='editing';code=[];};
 const tileWall=(x,y)=>{let m=layouts[s.map];return !int(x,0,m.w-1)||!int(y,0,m.h-1)||m.walls.some(p=>p[0]===x&&p[1]===y)};
 const fail=msg=>{s.status='failed';s.last=msg;};
 const next=()=>{
 if(s.status!=='running')return;
 if(s.pc>=code.length){
  if(!s.robot.delivered){fail('Programa terminou sem entrega.');return}
  s.passed++;if(s.passed===layouts.length){s.status='won';s.last='Todos os mapas passaram!';return}
  s.map++;resetMap();s.trace.push('Novo mapa '+(s.map+1));return
 }
 if(s.steps>=100){fail('Limite de instruções excedido.');return}
 const n=code[s.pc],p=s.robot,m=layouts[s.map],ahead=[p.x+D[p.dir][0],p.y+D[p.dir][1]];s.steps++;
 if(n.op==='STEP'){if(tileWall(...ahead)){fail('O robô colidiu com uma parede.');return}p.x=ahead[0];p.y=ahead[1];s.pc++}
 else if(n.op==='LEFT'){p.dir=(p.dir+3)%4;s.pc++}
 else if(n.op==='RIGHT'){p.dir=(p.dir+1)%4;s.pc++}
 else if(n.op==='PICK'){if(p.hold||!p.remaining||p.x!==m.sample[0]||p.y!==m.sample[1]){fail('Amostra ausente neste ponto.');return}p.hold=true;p.remaining=false;s.pc++}
 else if(n.op==='DROP'){if(!p.hold||p.x!==m.dock[0]||p.y!==m.dock[1]){fail('Entrega sem amostra ou fora da estação.');return}p.hold=false;p.delivered=true;s.pc++}
 else if(n.op==='IF_WALL')s.pc=tileWall(...ahead)?s.pc+1:n.to;
 else if(n.op==='JUMP')s.pc=n.to;
 s.trace.push('Mapa '+(s.map+1)+': '+n.op+' → ('+p.x+','+p.y+')');s.last=s.trace.at(-1);
 };
 const runStart=()=>{const c=compile(s.tokens,s.limit);if(c.error)return c.error;resetExecution();code=c.code;s.status='running';return null};
 const act=a=>{
 if(!a)return 'Ação inválida';
 if(['append','pop','clear'].includes(a.type)){
  if(a.type==='append'&&(!OPS.includes(a.op)||s.tokens.length>=s.limit))return 'Comando ou limite inválido';
  if(a.type==='pop'&&!s.tokens.length)return 'Programa vazio';
  resetExecution();if(a.type==='append')s.tokens.push(a.op);else if(a.type==='pop')s.tokens.pop();else s.tokens=[];s.last='Programa atualizado.';return null;
 }
 if(a.type==='rewind'){resetExecution();s.last='Execução zerada, programa preservado.';return null}
 if(a.type==='run'||a.type==='step'){
  if(s.status!=='running'){const e=runStart();if(e)return e}
  if(a.type==='step')next();else for(let i=0;i<220&&s.status==='running';i++)next();
  if(s.status==='running'&&a.type==='run')fail('Limite total excedido.');return null
 }
 return 'Ação desconhecida';
 };return {state:s,act};
}
function create(id,v){
 if(!own(catalog,id)||!int(v,0,2))throw Error('Ficha ou variante R2 inválida');
 const m=id==='WEB-015'?farm(v):id==='WEB-048'?transport(v):program(v);
 return Object.freeze({view:()=>copy(m.state),act:a=>{const reason=m.act(a);return {ok:!reason,reason:reason||null,state:copy(m.state)}}});
}
const api={catalog:copy(catalog),overlayAtlas,ownsAtlas,create,compile,ops:[...OPS],version:'PLAYER-ATLAS-REGRAS-R2'};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
G.PlayerGenreRulesR2=api;
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLAYER Atlas Regras R3 — três motores originais e determinísticos. */
(function(G){
'use strict';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),copy=x=>JSON.parse(JSON.stringify(x)),int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const catalog={
 'WEB-021':{genre:'Match-3',names:['Oficina de mosaicos','Coleção de prismas','Azulejos do farol'],purpose:'Trocar peças adjacentes, formar linhas e cumprir metas.',rules:['Troca adjacente só vale com linha ou coluna de pelo menos três.','Remoção simultânea de cruzamentos, gravidade, reposição e cascatas determinísticas.','Metas evoluem por pontos, cores e marcas do piso; movimentos sem combinação não contam.']},
 'WEB-035':{genre:'Idle / incremental',names:['Estação de luz','Rede de acumuladores','Reserva autônoma'],purpose:'Acumular energia, reinvestir e atingir produção passiva.',rules:['Pulso manual limitado ou produção por segundo simulado.','Geradores repetíveis com custo crescente; reserva ampliável e melhoria comprada uma vez.','Contabilidade explícita de geração, gasto, estoque e excesso. Sem dinheiro real ou inflação ilimitada.']},
 'WEB-040':{genre:'Detetive / mistério',names:['O catálogo trocado','O registro da cúpula','A trilha das etiquetas'],purpose:'Explorar registros, cruzar evidências e reconstruir associações.',rules:['Pistas podem ser evidências diretas, relações entre itens ou ordem temporal.','Cada local, item e horário aparece exatamente uma vez na hipótese.','Todas as evidências devem ser abertas; relatório incorreto tem retorno por contradições sem entregar a resposta.']}
};
function overlayAtlas(input){const out={...input};for(const[id,c]of Object.entries(catalog)){const o=input[id];if(o&&Array.isArray(o.prototipos)&&!o.prototipos.length&&!o.aprovados?.length)out[id]={...o,prototipos:[...c.names],regrasR3:true}}return out}
function ownsAtlas(id,v,index){return own(catalog,id)&&int(v,0,2)&&index?.[id]?.regrasR3===true&&index[id].prototipos?.[v]===catalog[id].names[v]}
const W=6,H=6,N=W*H,COLORS=['verde','azul','âmbar','roxo','rosa'];
const MATCH=[
 {seed:1729,moves:10,score:42,colors:{},marks:[]},
 {seed:9109,moves:14,score:0,colors:{1:8,2:10},marks:[]},
 {seed:61733,moves:14,score:80,colors:{},marks:[3,7,10,15,18,20,23,26,28,32]}
];
function findMatches(b){
 const hit=new Set();
 for(let y=0;y<H;y++)for(let x=0;x<W;){const i=y*W+x,c=b[i];let z=x+1;while(z<W&&b[y*W+z]===c)z++;if(c>=0&&z-x>=3)for(let k=x;k<z;k++)hit.add(y*W+k);x=z}
 for(let x=0;x<W;x++)for(let y=0;y<H;){const i=y*W+x,c=b[i];let z=y+1;while(z<H&&b[z*W+x]===c)z++;if(c>=0&&z-y>=3)for(let k=y;k<z;k++)hit.add(k*W+x);y=z}
 return [...hit].sort((a,b)=>a-b);
}
function adjacent(i,j){return int(i,0,N-1)&&int(j,0,N-1)&&Math.abs(i%W-j%W)+Math.abs(Math.floor(i/W)-Math.floor(j/W))===1}
const exchange=(b,i,j)=>{[b[i],b[j]]=[b[j],b[i]]};
function movesFor(b){const out=[];for(let i=0;i<N;i++)for(const j of [i+1,i+W])if(adjacent(i,j)&&b[i]!==b[j]){let t=b.slice();exchange(t,i,j);let hits=findMatches(t);if(hits.length)out.push({i,j,hits})}return out}
function match(v){
 const c=MATCH[v];let seed=c.seed>>>0;
 function rand(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%COLORS.length}
 function board(){for(let tries=0;tries<500;tries++){let b=[];for(let i=0;i<N;i++){let x=i%W,y=Math.floor(i/W),q=rand();while((x>=2&&b[i-1]===q&&b[i-2]===q)||(y>=2&&b[i-W]===q&&b[i-2*W]===q))q=rand();b.push(q)}if(movesFor(b).length)return b}throw Error('Tabuleiro sem movimento válido')}
 const s={genre:'WEB-021',variant:v,status:'running',width:W,height:H,board:board(),colors:[...COLORS],remaining:c.moves,score:0,removed:0,collected:[0,0,0,0,0],marks:[...c.marks],goal:{score:c.score,colors:copy(c.colors),marks:c.marks.length,moves:c.moves},cascade:0,reshuffles:0,last:'Escolha duas peças vizinhas para formar um trio.'};
 function fall(){
  for(let x=0;x<W;x++){let keep=[];for(let y=H-1;y>=0;y--){let q=s.board[y*W+x];if(q!==-1)keep.push(q)}
  let i=0;for(let y=H-1;y>=0;y--)s.board[y*W+x]=i<keep.length?keep[i++]:rand()}
 }
 function resolve(){
  s.cascade=0;let hits=findMatches(s.board);
  while(hits.length&&s.cascade<40){s.cascade++;for(const i of hits){s.collected[s.board[i]]++;s.board[i]=-1}const set=new Set(hits);s.marks=s.marks.filter(i=>!set.has(i));s.removed+=hits.length;s.score+=hits.length*s.cascade;fall();hits=findMatches(s.board)}
  if(hits.length||!movesFor(s.board).length){s.board=board();s.reshuffles++}
 }
 const achieved=()=>s.score>=c.score&&Object.entries(c.colors).every(([k,n])=>s.collected[k]>=n)&&s.marks.length===0;
 function act(a){if(!a||s.status!=='running')return 'Ação inválida ou rodada encerrada';
 if(a.type!=='swap'||!adjacent(a.i,a.j)||s.board[a.i]===s.board[a.j])return 'Escolha duas peças diferentes e adjacentes';
 exchange(s.board,a.i,a.j);if(!findMatches(s.board).length){exchange(s.board,a.i,a.j);return 'A troca não forma combinação; movimento preservado'}
 s.remaining--;const old=s.reshuffles;resolve();
 if(achieved()){s.status='won';s.last='Mosaico concluído!'}
 else if(!s.remaining){s.status='lost';s.last='Sem movimentos disponíveis.'}
 else s.last=s.cascade+' cascata(s) resolvida(s)'+(s.reshuffles>old?' · tabuleiro renovado':'');
 return null}
 return {state:s,act}
}
const DEVICES={painel:{name:'Painel',base:6,rate:2,space:0},turbina:{name:'Turbina',base:18,rate:6,space:0},reserva:{name:'Reserva',base:12,rate:0,space:20}};
const IDLE=[
 {start:4,cap:20,seconds:40,clicks:12,generated:40,rate:4,capacity:20,stored:10,upgrade:false},
 {start:5,cap:25,seconds:65,clicks:16,generated:100,rate:8,capacity:45,stored:20,upgrade:true},
 {start:6,cap:30,seconds:90,clicks:18,generated:180,rate:14,capacity:70,stored:40,upgrade:true}
];
function idle(v){
 const c=IDLE[v],s={genre:'WEB-035',variant:v,status:'running',seconds:0,stock:c.start,start:c.start,capacity:c.cap,generated:0,manual:0,passive:0,spent:0,overflow:0,clicks:c.clicks,owned:{painel:0,turbina:0,reserva:0},upgrade:false,rate:0,prices:{painel:6,turbina:18,reserva:12},devices:copy(DEVICES),goal:{seconds:c.seconds,generated:c.generated,rate:c.rate,capacity:c.capacity,stored:c.stored,upgrade:c.upgrade},last:'Use pulsos manuais para financiar os primeiros geradores.'};
 const prices=()=>{for(const k of Object.keys(s.owned))s.prices[k]=Math.ceil(DEVICES[k].base*Math.pow(1.4,s.owned[k]))};
 const sync=()=>{s.rate=s.owned.painel*2+s.owned.turbina*6+(s.upgrade?2:0);s.capacity=c.cap+s.owned.reserva*20;prices()};
 const add=(n,kind)=>{s.generated+=n;s[kind]+=n;const accept=Math.min(n,s.capacity-s.stock);s.stock+=accept;s.overflow+=n-accept};
 const check=()=>{if(s.generated>=c.generated&&s.rate>=c.rate&&s.capacity>=c.capacity&&s.stock>=c.stored&&(!c.upgrade||s.upgrade)){s.status='won';s.last='Meta de autonomia atingida!'}else if(s.seconds>=c.seconds){s.status='lost';s.last='Fim do tempo simulado.'}};
 function act(a){if(!a||s.status!=='running')return 'Ação inválida ou rodada encerrada';
 if(a.type==='pulse'){if(!s.clicks)return 'Pulsos manuais esgotados';s.clicks--;add(2,'manual');s.last='Pulso de energia.'}
 else if(a.type==='buy'){if(!own(DEVICES,a.device)||s.owned[a.device]>=12||s.stock<s.prices[a.device])return 'Dispositivo, preço ou limite inválido';const cost=s.prices[a.device];s.stock-=cost;s.spent+=cost;s.owned[a.device]++;sync();s.last='Instalado '+DEVICES[a.device].name;}
 else if(a.type==='upgrade'){if(s.upgrade||s.stock<25||s.owned.painel+s.owned.turbina<2)return 'Melhoria requer dois geradores e 25 unidades';s.stock-=25;s.spent+=25;s.upgrade=true;sync();s.last='Regulador eficiente instalado.';}
 else if(a.type==='tick'){if(!int(a.seconds,1,20))return 'Avanço deve ser entre 1 e 20 segundos';const n=Math.min(a.seconds,c.seconds-s.seconds);s.seconds+=n;add(n*s.rate,'passive');s.last='Produção automática: '+n+' s.';}
 else return 'Ação desconhecida';
 check();return null}
 return {state:s,act}
}
const CASES=[
 {people:['Lia','Rui','Nara'],options:{room:['Sala','Arquivo','Pátio'],item:['Mapa','Fita','Selo'],time:['09','10','11']},intro:'Três pessoas catalogaram três materiais em espaços e horários distintos. Refaça o registro que foi embaralhado.',clues:[
  {name:'Agenda de Lia',text:'Lia assinou o registro das 10.',type:'eq',person:'Lia',field:'time',value:'10'},
  {name:'Controle do pátio',text:'O Pátio recebeu registro às 09.',type:'link',a:'room',av:'Pátio',b:'time',bv:'09'},
  {name:'Ficha do mapa',text:'O Mapa foi catalogado no Pátio.',type:'link',a:'item',av:'Mapa',b:'room',bv:'Pátio'},
  {name:'Bilhete de Nara',text:'Nara foi a última a assinar, às 11.',type:'eq',person:'Nara',field:'time',value:'11'},
  {name:'Carimbo da caixa',text:'O Selo estava no Arquivo.',type:'link',a:'item',av:'Selo',b:'room',bv:'Arquivo'},
  {name:'Porta lateral',text:'A Sala recebeu a Fita.',type:'link',a:'room',av:'Sala',b:'item',bv:'Fita'},
  {name:'Folha de presença',text:'Lia não trabalhou na Sala.',type:'neq',person:'Lia',field:'room',value:'Sala'}
 ]},
 {people:['Ciro','Bia','Helena','Ivo'],options:{room:['Cúpula','Bancada','Depósito','Jardim'],item:['Lente','Carta','Bússola','Chave'],time:['08','09','10','11']},intro:'Um relatório científico perdeu as ligações entre operadores, locais, objetos e horário. Cruze os registros originais.',clues:[
  {name:'Ordem de trabalho',text:'Ciro assinou antes de Helena.',type:'personBefore',a:'Ciro',b:'Helena'},
  {name:'Recibo de Ivo',text:'Ivo assinou às 09.',type:'eq',person:'Ivo',field:'time',value:'09'},
  {name:'Chamada de Bia',text:'Bia assinou antes de Ivo.',type:'personBefore',a:'Bia',b:'Ivo'},
  {name:'Registro de jardim',text:'O Jardim foi utilizado às 08.',type:'link',a:'room',av:'Jardim',b:'time',bv:'08'},
  {name:'Registro de depósito',text:'O Depósito foi utilizado às 09.',type:'link',a:'room',av:'Depósito',b:'time',bv:'09'},
  {name:'Registro de cúpula',text:'A Cúpula foi utilizada às 10.',type:'link',a:'room',av:'Cúpula',b:'time',bv:'10'},
  {name:'Estojo óptico',text:'A Lente estava na Cúpula.',type:'link',a:'item',av:'Lente',b:'room',bv:'Cúpula'},
  {name:'Chaveiro',text:'A Chave foi usada no Jardim.',type:'link',a:'item',av:'Chave',b:'room',bv:'Jardim'},
  {name:'Envelope',text:'A Carta foi aberta na Bancada.',type:'link',a:'item',av:'Carta',b:'room',bv:'Bancada'}
 ]},
 {people:['Eva','Omar','Sol','Teo'],options:{room:['Estufa','Sala','Varanda','Galpão'],item:['Placa','Amostra','Cordão','Caderno'],time:['13','14','15','16']},intro:'Etiquetas de quatro tarefas de campo se soltaram. Não há horários absolutos nas pistas, apenas ordens e associações.',clues:[
  {name:'Sequência 1',text:'Omar começou antes de Teo.',type:'personBefore',a:'Omar',b:'Teo'},
  {name:'Sequência 2',text:'Teo começou antes de Eva.',type:'personBefore',a:'Teo',b:'Eva'},
  {name:'Sequência 3',text:'Eva começou antes de Sol.',type:'personBefore',a:'Eva',b:'Sol'},
  {name:'Percurso 1',text:'A Estufa foi ocupada antes da Sala.',type:'roomBefore',a:'Estufa',b:'Sala'},
  {name:'Percurso 2',text:'A Sala foi ocupada antes da Varanda.',type:'roomBefore',a:'Sala',b:'Varanda'},
  {name:'Percurso 3',text:'A Varanda foi ocupada antes do Galpão.',type:'roomBefore',a:'Varanda',b:'Galpão'},
  {name:'Etiqueta metálica',text:'A Placa pertence à Estufa.',type:'link',a:'room',av:'Estufa',b:'item',bv:'Placa'},
  {name:'Etiqueta azul',text:'O Cordão pertence à Varanda.',type:'link',a:'room',av:'Varanda',b:'item',bv:'Cordão'},
  {name:'Etiqueta branca',text:'O Caderno pertence ao Galpão.',type:'link',a:'room',av:'Galpão',b:'item',bv:'Caderno'}
 ]}
];
const FIELDS=['room','item','time'];
const emptyHyp=c=>Object.fromEntries(c.people.map(p=>[p,{room:null,item:null,time:null}]));
function satisfies(s,clue){
 const rows=Object.values(s);
 if(clue.type==='eq'||clue.type==='neq')return clue.type==='eq'?s[clue.person][clue.field]===clue.value:s[clue.person][clue.field]!==clue.value;
 if(clue.type==='link')return rows.some(r=>r[clue.a]===clue.av&&r[clue.b]===clue.bv);
 if(clue.type==='personBefore')return Number(s[clue.a].time)<Number(s[clue.b].time);
 if(clue.type==='roomBefore')return Number(rows.find(r=>r.room===clue.a)?.time)<Number(rows.find(r=>r.room===clue.b)?.time);
 return false;
}
function permutations(xs){if(xs.length<2)return [xs.slice()];return xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[x,...p]))}
function solutionCount(v){const c=CASES[v],solutions=[];for(const rooms of permutations(c.options.room))for(const items of permutations(c.options.item))for(const times of permutations(c.options.time)){const h=Object.fromEntries(c.people.map((p,i)=>[p,{room:rooms[i],item:items[i],time:times[i]}]));if(c.clues.every(q=>satisfies(h,q)))solutions.push(h)}return solutions}
function detective(v){
 const c=CASES[v],s={genre:'WEB-040',variant:v,status:'running',intro:c.intro,people:[...c.people],options:copy(c.options),hypothesis:emptyHyp(c),clues:c.clues.map(q=>({name:q.name,text:null,read:false})),attempts:3,contradictions:null,last:'Abra os registros e monte a hipótese.'};
 function act(a){if(!a||s.status!=='running')return 'Ação inválida ou caso encerrado';
 if(a.type==='read'){if(!int(a.index,0,c.clues.length-1)||s.clues[a.index].read)return 'Registro inválido ou já aberto';s.clues[a.index].read=true;s.clues[a.index].text=c.clues[a.index].text;s.last='Registro aberto.'}
 else if(a.type==='assign'){if(!own(s.hypothesis,a.person)||!FIELDS.includes(a.field)||(a.value!==null&&!c.options[a.field].includes(a.value)))return 'Associação inválida';if(a.value!==null&&Object.entries(s.hypothesis).some(([p,r])=>p!==a.person&&r[a.field]===a.value))return 'Esta opção já está associada a outra pessoa';s.hypothesis[a.person][a.field]=a.value;s.contradictions=null;s.last='Hipótese atualizada.'}
 else if(a.type==='clear'){s.hypothesis=emptyHyp(c);s.contradictions=null;s.last='Hipótese limpa; registros mantidos.'}
 else if(a.type==='submit'){if(!s.clues.every(q=>q.read)||!Object.values(s.hypothesis).every(r=>FIELDS.every(f=>r[f]!==null)))return 'Abra todos os registros e complete as associações';const n=c.clues.filter(q=>!satisfies(s.hypothesis,q)).length;s.contradictions=n;if(n===0){s.status='won';s.last='Relatório consistente com todas as evidências!'}else{s.attempts--;s.last=n+' contradição(ões); revise as evidências.';if(!s.attempts)s.status='lost'}}
 else return 'Ação desconhecida';return null
 }
 return {state:s,act}
}
function create(id,v){if(!own(catalog,id)||!int(v,0,2))throw Error('Ficha ou variante R3 inválida');const m=id==='WEB-021'?match(v):id==='WEB-035'?idle(v):detective(v);return Object.freeze({view:()=>copy(m.state),act:a=>{const reason=m.act(a);return {ok:!reason,reason:reason||null,state:copy(m.state)}}})}
const api={catalog:copy(catalog),overlayAtlas,ownsAtlas,create,findMatches,movesFor,version:'PLAYER-ATLAS-REGRAS-R3'};
if(typeof module!=='undefined'&&module.exports){module.exports={...api,solutionCount}}
G.PlayerGenreRulesR3=api;
})(typeof globalThis!=='undefined'?globalThis:this);
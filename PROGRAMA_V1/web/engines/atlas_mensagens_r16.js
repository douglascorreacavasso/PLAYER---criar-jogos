/* Independent classic 16-card draw/play minimal-hand mechanics; original message archive theme.
Based on Z-Man classic 16-card rules, not 2019 21-card edition. No protected expression copied. */
(function(G){"use strict";
const node=typeof module==="object",cp=x=>JSON.parse(JSON.stringify(x)),ids=["mensagens","mosaico"],meta={mensagens:{title:"Mensagens de Âmbar",desc:"Uma carta privada, compre outra, resolva um efeito e sobreviva à rodada; acumule selos."},mosaico:{title:"Mosaico de Selos",desc:"Compre um selo, coloque um dos dois numa grade compartilhada; crie adjacências para pontuar, sem eliminar ninguém."}};
const seedOk=x=>Number.isInteger(x)&&x>0&&x<=0xffffffff;
function rng(seed){let n=seed>>>0;return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}}
function shuffle(a,rnd){for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const ranks=[1,1,1,1,1,2,2,3,3,4,4,5,5,6,7,8],names=["","Observador","Leitor","Espelho","Abrigo","Mensageiro","Troca","Conselheira","Selo-Mestre"];
function classic(seed,n,replay){
 if(!seedOk(seed)||!Number.isInteger(n)||n<2||n>4)throw Error("Versão clássica: 2–4 participantes");const rnd=rng(seed),actions=[],goal={2:7,3:5,4:4}[n],tokens=Array(n).fill(0);
 let deck,burned,open,hands,discards,alive,shield,current=0,viewer=0,phase="turn",status="playing",round=0,winners=[],winner=null,peek=null,log="";
 function start(){deck=shuffle(ranks.map((rank,i)=>({rank,uid:i+1})),rnd);burned=deck.pop();open=n===2?[deck.pop(),deck.pop(),deck.pop()]:[];hands=Array.from({length:n},()=>[deck.pop()]);discards=Array.from({length:n},()=>[]);alive=Array(n).fill(true);shield=Array(n).fill(false);phase="turn";round++;winners=[];peek=null;drawTurn()}
 function live(){return alive.map((x,i)=>x?i:-1).filter(i=>i>=0)}
 function drawTurn(){viewer=current;shield[current]=false;hands[current].push(deck.pop());phase="turn";log="Escolha uma das duas cartas privadas."}
 function eliminate(t){alive[t]=false;shield[t]=false;discards[t].push(...hands[t]);hands[t]=[]}
 function finish(){
  if(live().length>1&&deck.length)return false;
  let a=live();if(a.length===0)a=[current];else if(a.length>1){let hi=Math.max(...a.map(i=>hands[i][0]?.rank||0));a=a.filter(i=>hands[i][0]?.rank===hi);if(a.length>1){let value=i=>discards[i].reduce((sum,c)=>sum+c.rank,0),max=Math.max(...a.map(value));a=a.filter(i=>value(i)===max)}}
  winners=a;for(const i of a)tokens[i]++;winner=a.find(i=>tokens[i]>=goal)??null;status=winner===null?"roundEnd":"won";phase="end";viewer=a[0];log="Rodada "+round+" · selo(s) para "+a.map(i=>i+1).join(", ");return true
 }
 function next(){if(finish())return;for(let j=1;j<=n;j++){let i=(current+j)%n;if(alive[i]){current=i;break}}drawTurn()}
 function candidates(rank){const others=live().filter(i=>i!==current&&!shield[i]);if(rank===5)return [current,...others];if([1,2,3,6].includes(rank))return others;return []}
 function play(a){
  if(!Number.isInteger(a.index)||a.index<0||a.index>=2)return false;
  let hand=hands[current],card=hand[a.index],keep=hand[1-a.index];
  if(hand.some(c=>c.rank===7)&&hand.some(c=>c.rank===5||c.rank===6)&&card.rank!==7)return false;
  let possible=candidates(card.rank),t=a.target;if(possible.length&&!possible.includes(t))return false;if(card.rank===1&&possible.length&&(!Number.isInteger(a.guess)||a.guess<2||a.guess>8))return false;
  hands[current]=[keep];discards[current].push(card);log="Carta utilizada: "+names[card.rank];
  if(card.rank===8){eliminate(current);next()}
  else if(card.rank===7||possible.length===0&&[1,2,3,6].includes(card.rank)){next()}
  else if(card.rank===4){shield[current]=true;next()}
  else if(card.rank===1){if(hands[t][0].rank===a.guess)eliminate(t);next()}
  else if(card.rank===2){peek={viewer:current,target:t,ranks:[hands[t][0].rank],after:"next"};phase="peek";viewer=current;log="Leitura privada."}
  else if(card.rank===3){let p=hands[current][0].rank,q=hands[t][0].rank;if(p<q)eliminate(current);else if(q<p)eliminate(t);peek={viewer:current,target:t,ranks:[p,q],after:"compare",other:t};phase="peek";viewer=current;log="Comparação privada."}
  else if(card.rank===5){let old=hands[t].pop();discards[t].push(old);if(old.rank===8)eliminate(t);else{let v=deck.length?deck.pop():burned;burned=deck.length||v!==burned?burned:null;if(v)hands[t].push(v);else eliminate(t)}next()}
  else if(card.rank===6){[hands[current],hands[t]]=[hands[t],hands[current]];next()}
  return true
 }
 function act(a){
  if(!a||typeof a!=="object"||actions.length>=500)return false;
  if(status==="roundEnd"){if(a.type!=="nextRound")return false;status="playing";current=winners[0];start()}
  else if(status!=="playing")return false;
  else if(phase==="turn"){if(a.type!=="play"||!play(a))return false}
  else if(phase==="peek"){if(a.type!=="ack")return false;if(peek.after==="compare"&&viewer===current){viewer=peek.other;peek.viewer=viewer;peek.ranks=[peek.ranks[1],peek.ranks[0]];peek.after="next";log="Comparação privada para outra pessoa."}else{peek=null;next()}}
  else return false;
  actions.push(cp(a));return true
 }
 start();if(replay!==undefined){if(!replay||replay.id!=="mensagens"||replay.seed!==seed||replay.players!==n||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>500)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 function view(){return {id:"mensagens",players:n,current,viewer,round,goal,tokens:[...tokens],status,phase,winner,winners:[...winners],remaining:deck.length,open:open.map(c=>c.rank),hands:hands.map((h,i)=>i===viewer?h.map(c=>c.rank):Array(h.length).fill(null)),discards:discards.map(h=>h.map(c=>c.rank)),alive:[...alive],shield:[...shield],legal:phase==="turn"?hands[current].map((c,i)=>({index:i,rank:c.rank,targets:candidates(c.rank),forced:!(hands[current].some(x=>x.rank===7)&&hands[current].some(x=>x.rank===5||x.rank===6)&&c.rank!==7)})):[],peek:phase==="peek"&&peek.viewer===viewer?cp(peek.ranks):null,log}}
 const api={act,view,save:()=>({id:"mensagens",seed,players:n,version:1,actions:cp(actions)})};if(node)api.audit=()=>cp({deck,burned,open,hands,discards,alive,shield,current,viewer,phase,status,tokens,round,winner});return Object.freeze(api)
}
function tileGame(seed,replay){
 if(!seedOk(seed))throw Error("Semente inválida");let rnd=rng(seed),deck=shuffle(Array.from({length:12},(_,i)=>({uid:i+1,color:["jade","violet","amber"][i%3],shape:["diamond","ring","triangle","star"][Math.floor(i/3)]})),rnd),hands=[[deck.pop()],[deck.pop()]],grid=Array(9).fill(null),score=[0,0],turn=0,phase="turn",status="playing",winner=null,actions=[],log="Escolha um selo e uma célula da grade.";hands[0].push(deck.pop());
 function act(a){if(status!=="playing"||!a||a.type!=="place"||!Number.isInteger(a.index)||a.index<0||a.index>1||!Number.isInteger(a.cell)||a.cell<0||a.cell>=9||grid[a.cell])return false;
  let h=hands[turn],card=h.splice(a.index,1)[0],i=a.cell,x=i%3,y=Math.floor(i/3),neighbors=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([x,y])=>x>=0&&x<3&&y>=0&&y<3).map(([x,y])=>grid[y*3+x]).filter(Boolean);
  let points=neighbors.reduce((v,n)=>v+(n.color===card.color?1:0)+(n.shape===card.shape?1:0),0);
  grid[i]=card;score[turn]+=points;log="Selo colocado · +"+points+" ponto(s).";actions.push(cp(a));
  if(score[turn]>=5||grid.every(Boolean)||!deck.length){status="finished";winner=score[0]===score[1]?null:score[0]>score[1]?0:1;phase="end"}else{turn=1-turn;hands[turn].push(deck.pop())}
  return true
 }
 if(replay!==undefined){if(!replay||replay.id!=="mosaico"||replay.seed!==seed||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>9)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 return Object.freeze({act,view:()=>({id:"mosaico",turn,viewer:turn,phase,status,winner,score:[...score],grid:cp(grid),own:cp(hands[turn]),opponentCount:hands[1-turn].length,remaining:deck.length,log}),save:()=>({id:"mosaico",seed,version:1,actions:cp(actions)})})
}
function create(id,seed=1,players=2,replay){if(id==="mensagens")return classic(seed,players,replay);if(id==="mosaico")return tileGame(seed,replay);throw Error("ID inválido")}
const api=Object.freeze({create,ids:Object.freeze(ids),meta:cp(meta),names:Object.freeze(names)});if(node)module.exports=api;else G.PlayerMensagensR16=api;
})(globalThis);
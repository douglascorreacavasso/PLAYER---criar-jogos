/* Independent base hidden-influence card rules and new asymmetric market bluff game.
Original fantasy guild theme, no protected text/art/audio/code. Hot-seat, not network. */
(function(G){"use strict";
const node=typeof module==="object",cp=x=>JSON.parse(JSON.stringify(x)),roles=["regente","mensageiro","tesoureiro","viajante","guardiao"],ids=["influencia","mercado"],meta={influencia:{title:"Círculo de Influências",desc:"Conserve influência secreta, declare ações de papéis, conteste e bloqueie para ser a última guilda."},mercado:{title:"Mercado de Rumores",desc:"Venda artefatos de classe oculta, avalie declarações e use auditorias limitadas; reputação vence."}};
const roleFor={tax:"regente",remove:"mensageiro",take:"tesoureiro",exchange:"viajante"},blockFor={aid:["regente"],remove:["guardiao"],take:["tesoureiro","viajante"]},legal=["income","aid","tax","remove","take","exchange","council"];
const seedOk=x=>Number.isInteger(x)&&x>0&&x<=0xffffffff;
function rng(seed){let n=seed>>>0;return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}}
function shuffle(a,rnd){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function influence(seed,n,replay){
 if(!seedOk(seed)||!Number.isInteger(n)||n<2||n>6)throw Error("Configuração inválida");const rnd=rng(seed),deck=shuffle(roles.flatMap((role,i)=>Array.from({length:3},(_,j)=>({uid:i*3+j+1,role}))),rnd),p=Array.from({length:n},(_,id)=>({id,coins:n===2&&id===0?1:2,live:[deck.pop(),deck.pop()],revealed:[]})),actions=[];
 let treasury=50-p.reduce((s,x)=>s+x.coins,0),turn=0,viewer=0,phase="turn",status="playing",winner=null,pending=null,queue=[],loss=null,exchangePool=null,proof=null,lastProof=null,log="Escolha uma ação; as declarações podem ser verdadeiras ou blefes.";
 const alive=i=>p[i]?.live.length>0,other=(id)=>Array.from({length:n-1},(_,j)=>(id+j+1)%n).filter(alive),pay=(who,c)=>{p[who].coins-=c;treasury+=c},credit=(who,c)=>{let v=Math.min(treasury,c);p[who].coins+=v;treasury-=v};
 function finishIf(){let a=p.filter(x=>x.live.length);if(a.length===1){status="won";winner=a[0].id;phase="end";viewer=winner;pending=null;queue=[];loss=null;exchangePool=null;proof=null;log="Última influência ativa: guilda "+(winner+1);return true}return false}
 function nextTurn(){if(finishIf())return;turn=other(turn)[0];viewer=turn;phase="turn";pending=null;queue=[];loss=null;exchangePool=null;proof=null;log="Nova vez da guilda "+(turn+1)}
 function requestLoss(who,after){if(!alive(who)){after();return}loss={who,after};viewer=who;phase="loss";log="Guilda "+(who+1)+": revele uma influência.";}
 function respondBlock(){if(finishIf())return;if(!pending)return;let list=pending.action==="aid"?other(turn):["remove","take"].includes(pending.action)&&alive(pending.target)?[pending.target]:[];
  if(blockFor[pending.action]&&list.length){queue=list;viewer=queue[0];phase="block";log="Responder ou bloquear a ação.";return}resolveAction()}
 function resolveAction(){if(finishIf())return;const a=pending.action,t=pending.target;
  if(a==="income")credit(turn,1);else if(a==="aid")credit(turn,2);else if(a==="tax")credit(turn,3);
  else if(a==="take"&&alive(t)){let k=Math.min(2,p[t].coins);p[t].coins-=k;p[turn].coins+=k}
  else if(a==="remove"||a==="council"){requestLoss(t,nextTurn);return}
  else if(a==="exchange"){if(!alive(turn)){nextTurn();return}exchangePool=[...p[turn].live,deck.pop(),deck.pop()];p[turn].live=[];phase="exchange";viewer=turn;log="Selecione as influências privadas a manter.";return}
  nextTurn()
 }
 function queueChallenge(kind,claimant){queue=other(claimant);if(!queue.length){if(kind==="claim")respondBlock();else nextTurn();return}phase=kind;viewer=queue[0];log=kind==="claim"?"Contestar declaração ou passar.":"Contestar bloqueio ou passar."}
 function challenge(kind){let claimant=kind==="claim"?turn:pending.blocker,required=kind==="claim"?roleFor[pending.action]:pending.blockRole,challenger=viewer;proof={kind,claimant,required,challenger};phase="prove";viewer=claimant;log="A declaração foi contestada. Prove seu papel ou conceda.";}
 function resolveProof(t){const q=proof,c=p[q.claimant].live.find(c=>c.role===q.required);
  if(t==="prove"){if(!c)return false;let idx=p[q.claimant].live.indexOf(c);p[q.claimant].live.splice(idx,1);deck.push(c);shuffle(deck,rnd);p[q.claimant].live.splice(idx,0,deck.pop());lastProof={claimant:q.claimant,role:q.required,challenger:q.challenger,outcome:"proven"};proof=null;requestLoss(q.challenger,q.kind==="claim"?respondBlock:nextTurn)}
  else if(t==="concede"){if(q.kind==="claim"&&pending.cost){credit(turn,pending.cost);pending.cost=0}lastProof={claimant:q.claimant,role:q.required,challenger:q.challenger,outcome:"conceded"};proof=null;requestLoss(q.claimant,q.kind==="claim"?nextTurn:resolveAction)}
  else return false;return true
 }
 function act(a){if(status!=="playing"||!a||typeof a!=="object"||actions.length>=500)return false;let t=a.type;
  if(phase==="turn"){
   if(t!=="action"||!legal.includes(a.action)||p[turn].coins>=10&&a.action!=="council")return false;
   let need=["take","remove","council"].includes(a.action),cost=a.action==="remove"?3:a.action==="council"?7:0;
   if(need&&(!Number.isInteger(a.target)||a.target===turn||!alive(a.target))||p[turn].coins<cost)return false;
   pending={action:a.action,target:need?a.target:null,cost,blocker:null,blockRole:null};if(cost)pay(turn,cost);
   if(roleFor[a.action])queueChallenge("claim",turn);else respondBlock();
  }else if(phase==="claim"||phase==="blockChallenge"){
   if(t==="challenge"){challenge(phase)}
   else if(t==="pass"){queue.shift();while(queue.length&&!alive(queue[0]))queue.shift();if(queue.length)viewer=queue[0];else if(phase==="claim")respondBlock();else nextTurn()}else return false;
  }else if(phase==="prove"){if(!resolveProof(t))return false;
  }else if(phase==="block"){
   if(t==="block"&&blockFor[pending.action].includes(a.role)){pending.blocker=viewer;pending.blockRole=a.role;queueChallenge("blockChallenge",viewer)}
   else if(t==="pass"){queue.shift();while(queue.length&&!alive(queue[0]))queue.shift();if(queue.length)viewer=queue[0];else resolveAction()}else return false;
  }else if(phase==="loss"){
   if(t!=="reveal"||!Number.isInteger(a.index)||a.index<0||a.index>=p[viewer].live.length)return false;
   let who=viewer,c=p[who].live.splice(a.index,1)[0],after=loss.after;p[who].revealed.push(c);loss=null;if(!p[who].live.length){treasury+=p[who].coins;p[who].coins=0}if(!finishIf())after();
  }else if(phase==="exchange"){
   let need=2-p[turn].revealed.length;if(t!=="keep"||!Array.isArray(a.indices)||a.indices.length!==need||new Set(a.indices).size!==need||a.indices.some(i=>!Number.isInteger(i)||i<0||i>=exchangePool.length))return false;
   p[turn].live=a.indices.map(i=>exchangePool[i]);deck.push(...exchangePool.filter((x,i)=>!a.indices.includes(i)));shuffle(deck,rnd);exchangePool=null;nextTurn();
  }else return false;
  actions.push(cp(a));return true
 }
 if(replay!==undefined){if(!replay||replay.id!=="influencia"||replay.version!==1||replay.seed!==seed||replay.players!==n||!Array.isArray(replay.actions)||replay.actions.length>500)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 function view(){return {id:"influencia",players:n,turn,viewer,phase,status,winner,treasury,deckCount:deck.length,pending:cp(pending),proof:cp(proof),lastProof:cp(lastProof),allowedBlocks:phase==="block"?[...blockFor[pending.action]]:[],own:p[viewer].live.map(c=>c.role),guilds:p.map(x=>({id:x.id,coins:x.coins,influence:x.live.length+(phase==="exchange"&&x.id===turn?2-x.revealed.length:0),revealed:x.revealed.map(c=>c.role)})),exchange:phase==="exchange"?exchangePool.map(c=>c.role):null,keepCount:phase==="exchange"?2-p[turn].revealed.length:0,log}}
 const api={act,view,save:()=>({id:"influencia",version:1,seed,players:n,actions:cp(actions)})};if(node)api.audit=()=>cp({deck,p,treasury,turn,viewer,phase,status,winner,pending,exchangePool,proof});return Object.freeze(api)
}
function market(seed,replay){if(!seedOk(seed))throw Error("Semente inválida");let rnd=rng(seed),cargo=Array.from({length:6},()=>["bronze","prata","ouro"][Math.floor(rnd()*3)]),round=0,phase="claim",seller=0,viewer=0,claim=null,score=[0,0],audits=[2,2],status="playing",winner=null,actions=[],log="Vendedor: declare a classe do artefato.";
 function act(a){if(status!=="playing"||!a||typeof a!=="object")return false;let buyer=1-seller;
  if(phase==="claim"){if(a.type!=="claim"||!["bronze","prata","ouro"].includes(a.value))return false;claim=a.value;phase="decide";viewer=buyer;log="Comprador: aceitar, auditar ou recusar."}
  else if(phase==="decide"){if(!["accept","audit","skip"].includes(a.type)||a.type==="audit"&&audits[buyer]===0)return false;let honest=claim===cargo[round];
   if(a.type==="accept"){score[seller]+=honest?2:3;score[buyer]+=honest?2:-1}
   else if(a.type==="audit"){audits[buyer]--;score[buyer]+=honest?-1:3;score[seller]+=honest?1:-2}
   else score[seller]--;
   log="Classe revelada: "+cargo[round]+". "+(honest?"Declaração exata.":"Declaração divergente.");round++;
   if(round===6){status="finished";winner=score[0]===score[1]?null:score[0]>score[1]?0:1;phase="end"}else{seller=1-seller;viewer=seller;claim=null;phase="claim"}
  }else return false;actions.push(cp(a));return true
 }
 if(replay!==undefined){if(!replay||replay.id!=="mercado"||replay.version!==1||replay.seed!==seed||!Array.isArray(replay.actions)||replay.actions.length>12)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 return Object.freeze({act,view:()=>({id:"mercado",round,seller,viewer,phase,status,winner,score:[...score],audits:[...audits],claim,cargo:phase==="claim"?cargo[round]:null,log}),save:()=>({id:"mercado",version:1,seed,actions:cp(actions)})})
}
function create(id,seed=1,players=2,replay){if(id==="influencia")return influence(seed,players,replay);if(id==="mercado")return market(seed,replay);throw Error("ID inválido")}
const api=Object.freeze({create,ids:Object.freeze(ids),roles:Object.freeze(roles),meta:cp(meta)});if(node)module.exports=api;else G.PlayerInfluenciaR15=api;
})(globalThis);
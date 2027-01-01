/* Independent reconstruction of base cooperative hidden-hand mechanics and original spatial-logistics sibling.
Sources: publisher rules R&R Games; no text, art, audio or code copied. Local hot-seat, not network multiplayer. */
(function(G){"use strict";
const node=typeof module==="object",ids=["observatorio","eco"],colors=["jade","amber","violet","cyan","coral"],cp=x=>JSON.parse(JSON.stringify(x)),meta={observatorio:{title:"Observatório dos Sinais",desc:"Cooperação de informação parcial: cinco séries, pistas limitadas e mãos próprias ocultas."},eco:{title:"Eco das Constelações",desc:"Observador e piloto alinham três beacons usando coordenadas parciais, energia e pistas limitadas."}};
function random(seed){let n=seed>>>0;return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}}
function deck(seed){let rnd=random(seed),cards=[];for(const color of colors)for(let rank=1;rank<=5;rank++)for(let i=0;i<(rank===1?3:rank===5?1:2);i++)cards.push({uid:cards.length+1,color,rank,known:{color:null,rank:null,notColor:[],notRank:[]}});for(let i=cards.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}return cards}
const seedOk=s=>Number.isInteger(s)&&s>0&&s<=0xffffffff;
function observatory(seed,n,replay){
 if(!seedOk(seed)||!Number.isInteger(n)||n<2||n>5)throw Error("Configuração inválida");
 const pile=deck(seed),hands=Array.from({length:n},()=>[]),stacks=Object.fromEntries(colors.map(c=>[c,0])),discard=[],played=[],actions=[];
 for(let i=0;i<(n<=3?5:4);i++)for(let j=0;j<n;j++)hands[j].push(pile.pop());
 let current=0,hints=8,mistakes=0,status="playing",finalTurns=null,log="Equipe pronta. Passe a tela à pessoa da vez.";
 const built=()=>Object.values(stacks).reduce((a,b)=>a+b,0);
 function take(hand){if(!pile.length)return;hand.push(pile.pop());if(!pile.length)finalTurns=n}
 function advance(wasFinal){if(status!=="playing")return;if(built()===25){status="won";log="Cinco séries completas!";return}if(wasFinal){finalTurns--;if(finalTurns===0){status="finished";log="Última rodada concluída.";return}}current=(current+1)%n;}
 function act(a){if(status!=="playing"||!a||typeof a!=="object"||actions.length>=256)return false;let hand=hands[current],wasFinal=finalTurns!==null;
  if(a.type==="hint"){
   if(!Number.isInteger(a.target)||a.target<0||a.target>=n||a.target===current||hints===0)return false;
   if(!["color","rank"].includes(a.field)||a.field==="color"&&!colors.includes(a.value)||a.field==="rank"&&(!Number.isInteger(a.value)||a.value<1||a.value>5))return false;
   let h=hands[a.target],matches=h.map((c,i)=>c[a.field]===a.value?i:-1).filter(i=>i>=0);if(!matches.length)return false;
   hints--;const neg=a.field==="color"?"notColor":"notRank";
   h.forEach(c=>{if(c[a.field]===a.value)c.known[a.field]=a.value;else if(!c.known[neg].includes(a.value))c.known[neg].push(a.value)});
   log="Pista para participante "+(a.target+1)+": "+a.field+" "+a.value+" em posição(ões) "+matches.map(i=>i+1).join(", ");
  }else if(a.type==="discard"||a.type==="play"){
   if(!Number.isInteger(a.index)||a.index<0||a.index>=hand.length||a.type==="discard"&&hints>=8)return false;
   let c=hand.splice(a.index,1)[0];if(a.type==="discard"){discard.push(c);hints++;log="Carta descartada. Pista recuperada."}
   else if(c.rank===stacks[c.color]+1){stacks[c.color]++;played.push(c);if(c.rank===5)hints=Math.min(8,hints+1);log="Sinal alinhado: "+c.color+" "+c.rank}
   else{discard.push(c);mistakes++;log="Sinal incompatível."}
   if(mistakes===3){status="lost";log="Terceiro erro: registro encerrado."}else if(built()!==25)take(hand)
  }else return false;
  actions.push(cp(a));advance(wasFinal);return true
 }
 if(replay!==undefined){if(!replay||replay.id!=="observatorio"||replay.seed!==seed||replay.players!==n||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>256)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 const view=()=>({id:"observatorio",players:n,current,hints,mistakes,score:status==="lost"?0:built(),built:built(),status,remaining:pile.length,finalTurns,stacks:cp(stacks),discard:discard.map(c=>({color:c.color,rank:c.rank})),hands:hands.map((h,who)=>h.map((c,i)=>who===current?{index:i,hidden:true,known:cp(c.known)}:{index:i,color:c.color,rank:c.rank,known:cp(c.known)})),log});
 const api={act,view,save:()=>({id:"observatorio",version:1,seed,players:n,actions:cp(actions)})};
 if(node)api.audit=()=>cp({hands,pile,discard,played,stacks,current,hints,mistakes,status,finalTurns});return Object.freeze(api)
}
function echo(seed,replay){
 if(!seedOk(seed))throw Error("Semente inválida");let rnd=random(seed),targets=[];while(targets.length<3){let x=Math.floor(rnd()*4),y=Math.floor(rnd()*4);if((x||y)&&!targets.some(t=>t.x===x&&t.y===y))targets.push({x,y})}
 let pos={x:0,y:0},role="observer",index=0,hints=6,energy=20,errors=0,status="playing",clues={},actions=[],log="Observador: envie uma coordenada parcial.";
 const directions={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};
 function act(a){if(status!=="playing"||!a||typeof a!=="object"||actions.length>=100)return false;
  let t=targets[index];
  if(role==="observer"){
   if(a.type!=="signal"||!["x","y"].includes(a.axis)||hints<=0||Object.hasOwn(clues,a.axis)||a.value!==t[a.axis])return false;
   clues[a.axis]=a.value;hints--;role="pilot";log="Pista transmitida. Passe a tela ao piloto.";
  }else if(a.type==="ask"){if(hints<=0||Object.keys(clues).length===2)return false;role="observer";log="Piloto solicitou outra coordenada."}
  else if(a.type==="move"){let d=directions[a.direction];if(!d)return false;let x=pos.x+d[0],y=pos.y+d[1];if(x<0||x>3||y<0||y>3)return false;pos={x,y};energy--;log="Movimento executado."}
  else if(a.type==="activate"){if(pos.x===t.x&&pos.y===t.y){index++;log="Constelação alinhada.";if(index===3)status="won";else{role="observer";clues={}}}else{errors++;energy--;log="Sinal incorreto.";if(errors>=2)status="lost"}}
  else return false;
  if(energy<=0&&status!=="won"){status="lost";log="Energia esgotada."}
  actions.push(cp(a));return true
 }
 if(replay!==undefined){if(!replay||replay.id!=="eco"||replay.seed!==seed||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>100)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 return Object.freeze({act,view:()=>({id:"eco",role,pos:cp(pos),hints,energy,errors,status,aligned:index,clues:cp(clues),target:role==="observer"&&status==="playing"?cp(targets[index]):null,completed:cp(targets.slice(0,index)),log}),save:()=>({id:"eco",version:1,seed,actions:cp(actions)})})
}
function create(id,seed=1,players=2,replay){if(id==="observatorio")return observatory(seed,players,replay);if(id==="eco")return echo(seed,replay);throw Error("Jogo inexistente")}
const api=Object.freeze({create,ids:Object.freeze(ids),colors:Object.freeze(colors),meta:cp(meta)});
if(node)module.exports=api;else G.PlayerSinaisR13=api;
})(globalThis);
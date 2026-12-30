'use strict';
(function(G){
const W=7,H=6,all=Array.from({length:W*H},(_,i)=>i);
const x=i=>i%W,y=i=>Math.floor(i/W);
const dist=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
const adjacent=i=>all.filter(k=>dist(k,i)===1);
const labels=['Ronda silenciosa','Corrida da maré','Muralha de âmbar','Colônia das ilhas','Mesa dos viajantes','Oficina de fusão','Artilharia do cais','Vozes do arquivo','Circuito de sinais','Santuário dos ventos','Guarda da passagem'];
const configs=[
 ['Evite as lanternas e alcance o portão.','Recolha a chave antes de sair.','Passe pelos dois selos sem acionar a ronda.'],
 ['Chegue ao portão central, desviando das pedras.','Use os impulsos para vencer com menos remadas.','Recolha as duas bandeiras antes de cruzar.'],
 ['Proteja o cais por oito ondas.','Defenda duas estradas ao mesmo tempo.','Torres de gelo param uma onda antes de disparar.'],
 ['Construa três oficinas abastecidas.','Colha seis lotes de grãos.','Acumule doze moedas negociando a safra.'],
 ['Chegue a 21 sem ultrapassar.','Monte trincas de mesmo valor.','Some 15 com três cartas.'],
 ['Una peças iguais até obter um oito.','Crie dois quatros separados.','Una peças em linha até obter um oito.'],
 ['Derrube as cinco sentinelas.','Acerte alvos protegidos com dois disparos.','Derrube a formação móvel antes que chegue à base.'],
 ['Descubra o cofre usando as distâncias.','Localize duas testemunhas.','Investigue sem repetir uma fileira em sequência.'],
 ['Acenda todos os faróis.','Apague os faróis com interruptores diagonais.','Acerte o desenho das quatro pontas.'],
 ['Leve três aves ao refúgio.','Acalme e conduza duas aves.','Passe pelos ninhos em ordem.'],
 ['Vença os guardas e alcance o portão.','Recupere o estandarte e escape.','Escolte o mensageiro até o abrigo.']
];
const rules=[
 'Ande uma casa por vez. As sentinelas avançam à direita. Cada selo ou chave devolve uma vida.',
 'Clique na próxima casa acima ou ao lado. A corrente muda depois de cada remada.',
 'Escolha um terreno para erguer uma torre. Os inimigos avançam por turno. Um clique na água espera.',
 'Plante no campo verde, colha após dois turnos e use a safra nas oficinas ou no mercado.',
 'Escolha entre as cartas abertas. O botão de recuo devolve a última carta.',
 'Escolha uma peça e outra igual vizinha. Na rota III vale qualquer par na mesma linha. O resultado fica na segunda casa.',
 'Escolha a coluna para disparar. Quando o canhão aquece, o disparo seguinte é trocado por uma pausa.',
 'Clique para sondar. O número indica a distância até o alvo em passos horizontais e verticais.',
 'Toque numa peça para inverter a luz dela e das vizinhas. Repita para desfazer.',
 'Siga um caminho de casas vizinhas. Passe pelas aves e retorne ao abrigo.',
 'Clique em uma casa vizinha para andar ou atacar. Espere na própria casa para recuperar vigor.'
];
function create(profile,mode,stage=0,bonus=0){
 const f=profile.family;
 let seed=(profile.seed+stage*1021+mode*173)>>>0;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)};
 function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 const bag=shuffle([...all]),start=38,goal=3;
 const s={f,mode,stage,turn:0,hp:5+bonus,at:start,goal,score:0,limit:32+bonus,won:false,lost:false,note:'',board:Array(42).fill(''),selected:null};
 let input;
 const wins=()=>s.won=true;
 const choose=(i,guard)=>{if(!guard){s.note='Escolha outra casa.';return false}return true};
 const empty=()=>s.board.fill('');
 if(f===0||f===1||f===9||f===10){
  const points=[...bag.filter(i=>y(i)>0&&y(i)<5)];
  const targetCount=f===0?mode:f===1?mode===2?2:0:f===9?mode===1?2:3:mode===0?2:1;
  const marks=f===1?[22+rand(5),8+rand(5)].slice(0,targetCount):points.slice(0,targetCount);
  const blocks=f===1?[7+rand(7),14+rand(7),21+rand(7),28+rand(7)].filter(i=>!marks.includes(i)):points.slice(targetCount,targetCount+3);
  s.marks=marks;s.stamina=3;s.limit=(f===1?mode===1?10:19:f===9?41:34)+bonus;
  if(f===10&&mode===0)s.guards=marks.map(i=>({i,h:2+stage}));
  const warn=()=>blocks.map(i=>y(i)*W+(x(i)+s.turn)%W);
  s.exposed=(i,t)=>blocks.some(k=>dist(i,y(k)*W+(x(k)+t)%W)<=1);
  function refresh(){
   empty();
   if(f===0)for(const k of warn()){for(const t of adjacent(k))s.board[t]='·';s.board[k]='☼'}
   if(f===1){
    for(const k of blocks)s.board[k]='▲';
    if(mode===1)for(const k of [31,17,10])if(!s.board[k])s.board[k]='»';
   }
   if(f===10&&mode!==0)for(const k of blocks)s.board[k]='♜';
   marks.forEach((k,i)=>s.board[k]=f===9?mode===2?String(i+1):'♧':f===10&&mode===0?'♜':mode===1?'⚿':'⚑');
   s.board[goal]=f===9?'⌂':'⌑';s.board[s.at]='♟';
   s.status=(f===10?'Vigor '+s.stamina+' · ':'')+(targetCount?'Objetivos '+s.score+'/'+targetCount:'Destino ⌑');
  }
  input=i=>{
   if(!choose(i,dist(s.at,i)===1||(f===10&&i===s.at)))return false;
   if(f===1&&blocks.includes(i)){s.note='Pedra no caminho.';return false}
   const idx=marks.indexOf(i);
   if(f===10&&mode===0&&idx>=0){
    if(!s.stamina){s.note='Espere na sua casa.';return false}
    s.stamina--;const guard=s.guards.find(g=>g.i===i);
    if(--guard.h===0){marks.splice(idx,1);s.score++}else s.note='Resistência '+guard.h;
   }else if(f===9&&mode===1&&idx>=0&&!s.calm?.includes(i)){
    (s.calm??=[]).push(i);s.note='A ave se acalmou. Toque outra vez.';
   }else{
    if(f===9&&mode===2&&idx>0){s.note='Siga a ordem dos ninhos.';return false}
    if(f===10){s.stamina=Math.min(s.stamina+1,3);if(blocks.includes(i)&&mode!==0)s.hp--}
    if(f===0&&s.exposed(i,s.turn))s.hp--;
    if(idx>=0){if(f===0)s.hp=Math.min(5+bonus,s.hp+1);marks.splice(idx,1);s.score++}
    if(f===1&&mode===1&&s.board[i]==='»'&&i>=7&&!blocks.includes(i-7))i-=7;
    if(f===1&&y(i)===y(s.at)&&s.turn%3===2)s.limit--;
    s.at=i;
   }
   if(i===goal&&s.score===targetCount&&s.hp>0)wins();
   return true;
  };
  s.refresh=refresh;
 }else if(f===2){
  const lanes=mode===1?[1,4]:[2],towers=new Set(),units=[];
  s.lanes=lanes;s.gold=6;s.limit=16+bonus;
  s.refresh=()=>{
   empty();for(const r of lanes)for(let j=0;j<W;j++)s.board[r*W+j]='═';
   towers.forEach(i=>s.board[i]=mode===2?'❄':'♖');
   units.forEach(u=>s.board[u.i]='♟'+u.hp);
   s.status='Ouro '+s.gold+' · Ondas '+Math.min(8,s.turn)+'/8 · Torre 2';
  };
  input=i=>{
   if(!lanes.includes(y(i))&&!towers.has(i)&&s.gold>=2){towers.add(i);s.gold-=2}
   if(s.turn<8)units.push({i:lanes[s.turn%lanes.length]*W+6,hp:2+stage+(s.turn%3===2?1:0)});
   for(const t of towers){
    const u=units.find(u=>u.hp>0&&dist(u.i,t)<=2);
    if(u){if(mode===2&&!u.frozen){u.frozen=true;u.wait=true}else u.hp--}
   }
   for(let j=units.length-1;j>=0;j--){
    const u=units[j];
    if(u.hp<=0){units.splice(j,1);s.score++;s.gold++}
    else if(u.wait)u.wait=false;
    else if(x(u.i)===0){units.splice(j,1);s.hp-=2}
    else u.i--;
   }
   s.gold++;
   if(s.turn>=7&&!units.length&&s.hp>0)wins();
   return true;
  };
 }else if(f===3){
  s.fields=bag.slice(0,10);s.builds=bag.slice(10,14);s.market=bag[14];s.stock=0;s.money=0;
  s.refresh=()=>{
   s.fields.forEach(i=>{if(!s.board[i])s.board[i]='♧';if(s.board[i]==='♧')return;if(+s.board[i]<=s.turn)s.board[i]='♨'});
   s.builds.forEach(i=>{if(!s.board[i])s.board[i]='⌂'});s.board[s.market]='⚖';
   s.status='Grãos '+s.stock+' · Oficinas '+s.score+' · Moedas '+s.money+' · Preço '+(2+s.turn%3);
  };
  input=i=>{
   if(s.fields.includes(i)){
    if(s.board[i]==='♧')s.board[i]=String(s.turn+2);
    else if(s.board[i]==='♨'){s.stock+=2;s.board[i]='♧'}
    else{s.note='Aguarde a colheita.';return false}
   }else if(s.builds.includes(i)&&s.stock>=2&&s.board[i]==='⌂'){s.score++;s.stock-=2;s.board[i]='▣'}
   else if(i===s.market&&s.stock){s.money+=s.stock*(2+s.turn%3);s.stock=0}
   else{s.note='Plante em ♧ e colha em ♨.';return false}
   if([s.score>=3,s.stock>=6,s.money>=12][mode])wins();
   return true;
  };
 }else if(f===4){
  const hand=[];s.hand=hand;
  s.cards=shuffle([7,7,7,4,5,6,...Array.from({length:8},()=>1+rand(9))]);
  s.refresh=()=>{
   empty();s.cards.forEach((n,i)=>s.board[14+i]=hand.includes(i)?'✓':String(n));
   s.status='Mão '+(hand.map(k=>s.cards[k]).join(' + ')||'vazia')+' · Soma '+s.score;
  };
  input=i=>{
   const k=i-14;if(!s.cards[k]||hand.includes(k))return false;
   hand.push(k);s.score+=s.cards[k];
   if(mode===0&&s.score===21||mode===1&&hand.length===3&&hand.every(j=>s.cards[j]===s.cards[k])||mode===2&&hand.length===3&&s.score===15)wins();
   else if(mode===0?s.score>21:hand.length===3){s.hp--;hand.length=0;s.score=0;s.note='Mão descartada.'}
   return true;
  };
 }else if(f===5){
  const line=rand(4)*7+7;
  for(const i of bag.slice(0,16))s.board[i]=String(1<<rand(3));
  for(let j=0;j<4;j++)s.board[line+j]='2';
  s.line=line;s.refresh=()=>{s.status='Fusões '+s.score};
  input=i=>{
   if(!s.board[i])return false;
   const a=s.selected;
   if(a===null||s.board[a]!==s.board[i]||a===i){s.selected=i;return false}
   if(mode===2?y(a)!==y(i):dist(a,i)!==1){s.selected=i;return false}
   s.board[a]='';s.board[i]=String(+s.board[i]*2);s.selected=null;s.score++;
   if(mode===1?s.board.filter(v=>v==='4').length>=2&&s.score>=2:+s.board[i]>=8)wins();
   return true;
  };
 }else if(f===6){
  s.enemies=shuffle([0,1,2,3,4,5,6]).slice(0,5).map(i=>({i,h:mode===1?2:1}));s.heat=0;
  s.refresh=()=>{
   empty();s.enemies.forEach(u=>s.board[u.i]=u.h===2?'◈':'◆');
   for(let i=35;i<42;i++)s.board[i]='↑';
   s.status='Alvos '+s.enemies.length+' · Calor '+s.heat+'/3';
  };
  input=i=>{
   if(s.heat===3){s.heat=0;s.note='Resfriando.'}
   else{const u=s.enemies.find(u=>x(u.i)===x(i));if(u&&!--u.h)s.enemies.splice(s.enemies.indexOf(u),1);s.heat++}
   if(!s.enemies.length)wins();
   for(const u of s.enemies){
    if(mode===2)u.i=y(u.i)*W+(x(u.i)+1)%W;
    if(s.turn%3===2)u.i+=W;
    if(u.i>=35)s.hp=0;
   }
   return true;
  };
 }else if(f===7){
  s.targets=bag.slice(0,mode===1?2:1);s.limit=14+bonus;
  s.refresh=()=>s.status='Pistas '+s.turn+' · Faltam '+s.targets.length;
  input=i=>{
   if(mode===2&&s.last===y(i)){s.note='Mude de fileira.';return false}
   if(s.board[i])return false;
   s.last=y(i);
   if(s.targets.includes(i)){s.targets.splice(s.targets.indexOf(i),1);empty();s.board[i]='✦';if(!s.targets.length)wins()}
   else s.board[i]=String(Math.min(...s.targets.map(t=>dist(i,t))));
   return true;
  };
 }else{
  const wanted=i=>mode===2?[0,6,35,41].includes(i):mode===0;
  function flip(i){
   for(const j of all)if(i===j||(mode===1?Math.abs(x(i)-x(j))===1&&Math.abs(y(i)-y(j))===1:dist(i,j)===1))s.board[j]=s.board[j]==='✦'?'·':'✦';
  }
  for(const i of all)s.board[i]=wanted(i)?'✦':'·';
  s.switches=bag.slice(0,3+stage);s.switches.forEach(flip);
  s.refresh=()=>s.status='Fora do padrão '+s.board.filter((v,i)=>(v==='✦')!==wanted(i)).length;
  input=i=>{flip(i);if(all.every(j=>(s.board[j]==='✦')===wanted(j)))wins();return true};
 }
 s.act=i=>{
  if(s.won||s.lost||!Number.isInteger(i)||i<0||i>=42)return false;
  s.note='';
  const ok=input(i);
  if(ok){s.turn++;if(!s.won&&(s.hp<=0||s.turn>=s.limit))s.lost=true}
  s.refresh();return ok;
 };
 s.refresh();return s;
}
const api={create,labels,configs,rules,dist,adjacent};
if(typeof module==='object')module.exports=api;else G.Expedition=api;
})(globalThis);

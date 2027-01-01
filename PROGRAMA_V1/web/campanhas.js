'use strict';
(()=>{
const E=Expedition,$=q=>document.querySelector(q),select=$('select');
const resolutions={
 "A maré leva um degrau da escada por noite.": [
  "Na vazante, a vila remontou a escada sobre flutuadores.",
  "Restou um único degrau. O conselho passou a se reunir em barcos."
 ],
 "As sombras começaram a andar à frente dos donos.": [
  "À luz de todas as lanternas da praça, as sombras voltaram aos pés dos donos.",
  "Os conselheiros seguiram as próprias sombras até uma sala que não constava nos registros."
 ],
 "Os barcos voltam vazios e com os sinos tocando.": [
  "Os sinos guiaram a busca. Os tripulantes estavam ilhados num banco de areia.",
  "O conselho proibiu os sinos. Os barcos continuaram a voltar vazios."
 ],
 "O mapa da cidade perdeu uma rua inteira.": [
  "Cada família marcou sua porta no mapa até a rua reaparecer.",
  "A rua permaneceu fora do mapa. Na madrugada, alguém deixou uma chave sob a porta."
 ],
 "As pontes tremem a cada badalada.": [
  "Os moradores retiraram o badalo e as pontes voltaram a ficar firmes.",
  "O último toque derrubou a ponte velha. Só a balsa ligava as margens."
 ],
 "Uma centelha mantém o último barco aquecido.": [
  "A vila dividiu a brasa entre os barcos. Nenhum deles passou frio naquela noite.",
  "O conselho reservou a centelha para uma única viagem de resgate."
 ],
 "Ninguém consegue lembrar o caminho de volta.": [
  "Uma fileira de conchas passou a marcar o caminho de volta.",
  "Sem recordar a estrada, os mensageiros fizeram do cais sua nova casa."
 ],
 "A água está apagando os nomes nos livros.": [
  "As famílias recitaram os nomes enquanto os aprendizes os gravavam em pedra.",
  "O conselho fechou os livros. Na manhã seguinte, as capas também estavam em branco."
 ],
 "O nevoeiro guardou as vozes dos moradores.": [
  "A praça inteira cantou até que o nevoeiro devolvesse as vozes.",
  "Do nevoeiro veio um último aviso, na voz de quem nunca tinha voltado."
 ],
 "Todas as estrelas sumiram, menos uma.": [
  "Nos espelhos da praça, uma estrela bastou para reconstruir o céu.",
  "A última estrela virou a marca oficial das cartas de navegação."
 ],
 "Os relógios amanheceram com uma hora a menos.": [
  "Os relojoeiros encontraram a hora perdida entre duas badaladas do porto.",
  "O conselho manteve a hora extra. Desde então, o turno do cais dura mais que o dia."
 ],
 "A floresta está virando pó de vidro.": [
  "Sob o pó de vidro a vila encontrou sementes intactas.",
  "Os portões da floresta foram trancados. O vento levou o pó para dentro da cidade."
 ],
 "As comportas cederam antes do inverno.": [
  "Os barqueiros remendaram as comportas com tábuas da balsa.",
  "O conselho abriu o canal de emergência. O mercado ficou debaixo de água."
 ],
 "O último trem não encontrou os trilhos.": [
  "Uma trilha de fuligem levou as famílias até o trem parado no vale.",
  "Acenderam o sinal da estação. Ao longe, um apito respondeu."
 ],
 "O vento parou e a farinha está acabando.": [
  "As famílias ligaram a roda do moinho à correnteza.",
  "O conselho abriu o celeiro. Havia farinha para mais três manhãs."
 ]
};
const choices=['','Seguir os mensageiros','Tomar a trilha','Investigar a balsa','Examinar o lacre','Ir à praça com as famílias','Cumprir a promessa'];
// Original silhouettes drawn on a common 48-unit die.
const dies={
 '♟':'M15 21V13Q15 4 24 4T33 13V21L29 27H19ZM17 14V17H31V14ZM23 18V24H25V18ZM5 41L8 31L16 27L24 33L32 27L40 31L43 41L24 45ZM21 35L24 42L27 35Z',
 '♜':'M5 7L14 9L24 3L34 9L43 7L40 29Q36 39 24 45Q12 39 8 29ZM22 10H26V16H35V20H26V36H22V20H13V16H22Z',
 '⌑':'M4 43V8H9V13H14V8H19V17H29V8H34V13H39V8H44V43H31V31A7 7 0 0 0 17 31V43ZM10 21V28H13V21ZM35 21V28H38V21Z',
 '⚿':'M5 38L24 19A11 11 0 1 1 29 24L18 35L22 39L18 43L14 39L10 43ZM29 14A5 5 0 1 0 39 14A5 5 0 1 0 29 14Z',
 '⚑':'M10 43V5H14V8Q20 3 29 8Q34 12 41 7L37 17L41 26Q34 30 27 26Q20 22 14 26V43Z',
 '♧':'M23 43V29Q5 29 5 10Q22 10 24 24Q25 9 43 6Q44 27 26 30V43Z',
 '⌂':'M3 23L24 4L45 23H39V42H29V28H19V42H9V23Z',
 'bird':'M3 10Q18 12 23 23Q33 10 45 11Q35 16 33 25L42 22L36 30Q27 34 25 43L19 36L9 38L17 30Z',
 '▲':'M2 38L18 8L27 23L32 16L46 38ZM13 24L18 20L23 24L18 14Z'
};
const glyphs={'♟':'Viajante','⌑':'Portão','♜':'Guarda','☼':'Sentinela','·':'Zona de alerta','⌂':'Abrigo','♧':'Ave','⚿':'Chave','⚑':'Bandeira','▲':'Rocha','»':'Impulso','✦':'Luz','═':'Estrada'};
const progress=CampaignProgress;
let storage=null;
try{storage=window.localStorage}catch{}
let id,m,key,p,s,node,stock,history,bonus,stage,active,memory,aid,trail,saveFailed;
function renderProgress(){
 const overview=progress.overview(storage,PILARES,id);
 $('#progress').textContent=overview.completed+' / '+overview.total+' campanhas concluídas neste navegador';
 const record=overview.routes[m];
 $('#record').textContent=saveFailed?'Conclusão nesta sessão; registro local indisponível.':record?'Melhor saldo desta rota: '+record.stock+' provisões.':'Esta rota ainda não foi concluída neste navegador.';
 overview.routes.forEach((r,i)=>{
  const b=$('#modes').children[i];
  b.textContent=['Base','Rota II','Rota III'][i]+(r?' ✓':'');
  b.setAttribute('aria-label',['Base','Rota II','Rota III'][i]+(r?' concluída':' não concluída'));
 });
}
for(const [k,v] of Object.entries(ATLAS_INDEX))select.add(new Option(k+' · '+v.genero,k));
function read(k){try{return Math.max(0,Number(localStorage.getItem(k))||0)}catch{return 0}}
function save(v){memory=v;try{localStorage.setItem('r7.loss.'+key,v)}catch{}}
function button(host,text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;$(host).append(b);return b;
}
function reset(){
 [id,m]=location.hash.slice(1).split('/');
 if(!Object.hasOwn(ATLAS_INDEX,id))id='01.01';
 m=/^[012]$/.test(m)?+m:0;
 key=id+'-'+m;p=PILARES[key];select.value=id;
 memory=read('r7.loss.'+key);aid=Math.min(3,Math.floor(memory/2));
 stock=p.energy+Math.min(1,read('r7.medal.'+key));node=stage=bonus=0;active=false;trail=[];saveFailed=false;
 document.body.style.setProperty('--mat','url(materials/m'+p.material+'.webp)');
 document.body.style.setProperty('--accent',p.color.accent);
 $('#genre').textContent=id+'　/　'+E.labels[p.family].toUpperCase();
 $('h1').textContent=p.title;
 $('#modes').replaceChildren();
 ['Base','Rota II','Rota III'].forEach((t,i)=>button('#modes',t,()=>location.hash=id+'/'+i).classList.toggle('active',i===m));
 renderProgress();restart();
}
function restart(){
 history=[];s=E.create(p,m,stage,bonus+aid);render();
}
function choose([,to,cost,risk,reward]){
 stock=stock-cost+reward-(to>=5?Math.floor(risk/3):0);node=to;trail.push(to);
 if(node<=4){
  stage=node<=2?0:1;active=true;
  bonus=Math.max(0,Math.min(4,Math.floor((stock+1)/3)+2-Math.floor(risk/2)));
  restart();
 }else{
  save(0);saveFailed=!progress.complete(storage,key,p,trail,stock).saved;renderProgress();render();
 }
}
function act(i){
 if(!active||s.lost)return;
 const prev=s.selected;
 if(s.act(i)||s.selected!==prev)history.push(i);
 if(s.won)active=false;
 if(s.lost)save(memory+1);
 render();
}
function render(){
 document.body.classList.toggle('play',active);
 $('#meta').textContent='Provisões '+stock+'　·　'+(node>=5?'Epílogo':active?'Etapa '+(stage+1)+'/2':'Escolha seu caminho');
 $('h2').textContent=node?choices[node]:'A convocação';
 $('#story').textContent=p.text[node];
 $('#options').replaceChildren();
 if(!active)for(const edge of p.edges.filter(e=>e[0]===node)){
  const [,to,cost,risk,reward]=edge;
  const b=button('#options',choices[to],()=>choose(edge));
  const span=document.createElement('span');
  span.textContent='Custo '+cost+' · Retorno '+reward+' · Risco '+risk+'/7';
  if(to>=5)span.textContent+=' · Perda na volta '+Math.floor(risk/3);
  if(cost>stock)span.textContent+=' · A crédito';
  b.append(span);
 }
 if(node>=5){
  const grade=stock<0?'A equipe voltou endividada.':stock>=4?'A reserva sustentou a vila durante o inverno.':'A última viagem consumiu quase toda a reserva.';
  const trace=trail[1]===4?' A cópia sob o lacre ficou com os mensageiros.':' A balsa seguiu a reboque até o cais.';
  const premise=Object.keys(resolutions).find(t=>p.text[0].includes(t));
  $('#story').textContent+=trace+' '+(resolutions[premise]?.[node-5]||'')+' '+grade;
  button('#options','Jogar outra rota',reset);
 }
 $('#task').textContent=E.configs[p.family][m];
 $('#rules').textContent=E.rules[p.family];
 $('#memory').textContent=aid?'Apoio após tentativas anteriores · +'+aid+' de vida e margem de turnos':'';
 $('#stats').textContent=s.status+'　·　Vida '+s.hp+'　·　Turno '+s.turn+'/'+s.limit;
 $('#note').textContent=node>=5?'Expedição concluída.':s.won?'Etapa vencida.':s.lost?'Expedição interrompida. Repita a etapa.':active?s.note||E.configs[p.family][m]:'Escolha uma rota para começar.';
 $('#retry').disabled=!active;$('#undo').disabled=!active||!history.length||s.lost;
 s.board.forEach((v,i)=>{
  const b=$('#board').children[i];b.disabled=!active||s.lost;b.classList.toggle('sel',i===s.selected);
  const name=p.family===2&&v.startsWith('♟')?'Invasor '+v.slice(1):p.family===3?({'♧':'Campo','♨':'Colheita','⌂':'Oficina','⚖':'Mercado'}[v]||v):p.family===8&&v==='·'?'Apagado':glyphs[v]||v;
  b.title=name||'Livre';b.setAttribute('aria-label',(1+Math.floor(i/7))+','+(1+i%7)+' '+b.title);
  b.replaceChildren();
  if(!v)return;
  if(['·','═','↑'].includes(v)){b.textContent=v;return}
  const token=document.createElement('i');
  token.className=['♟','♧','♖','»','✓','⌂'].includes(v)?'teal':/♜|☼|◆|◈|▲|♟\d/.test(v)?'red':'';
  const die=dies[v==='♧'&&p.family===9?'bird':v];
  if(die)token.innerHTML='<svg width="78%" height="78%" viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+die+'"/></svg>';
  else token.textContent=v;
  b.append(token);
 });
}
for(let i=0;i<42;i++)button('#board','',()=>act(i));
$('#undo').onclick=()=>{history.pop();s=E.create(p,m,stage,bonus+aid);history.forEach(i=>s.act(i));render()};
$('#retry').onclick=()=>{aid=Math.min(3,Math.floor(memory/2));restart()};
$('#reset').onclick=reset;select.onchange=()=>location.hash=select.value+'/'+m;
window.onhashchange=reset;reset();
})();

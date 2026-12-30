'use strict';
(()=>{
const M=AtlasLogic,$=q=>document.querySelector(q),board=$('#board'),tools=$('#tools');
const tips=[
 ['Complete linhas, colunas e blocos de 3 × 3 com os números de 1 a 9. Selecione uma casa e um número.','Cada par horizontal tem a soma marcada no canto. A última coluna fica livre. Complete o Sudoku.','As pistas ocultas aparecem ao resolver casas adjacentes. Complete o Sudoku.'],
 ['Os números indicam grupos consecutivos de casas pintadas. Separe grupos por pelo menos um espaço.','Pintar um ponto altera também o reflexo dele. Resolva as duas metades.','Pinte o fundo da figura. Os números indicam os grupos de fundo em cada linha e coluna.'],
 ['Empurre as caixas até os círculos. Só é possível mover uma caixa de cada vez.','Afaste-se de uma caixa para puxá-la. Não é possível empurrar.','As caixas deslizam até um obstáculo ou um círculo. Posicione as duas.'],
 ['Separe as cores. Toque na origem e depois no destino. Só é possível despejar sobre a mesma cor ou em um vaso vazio.','Transfira uma camada por vez. Separe todas as cores.','O sexto vaso abre quando uma cor estiver completa. Comece pelas camadas duplas.'],
 ['Retire pares de cartas livres que somem 13. Ás vale 1, valete 11 e dama 12.','Forme pares que somem 14.','Combine duas cartas de mesmo valor.']
];
let k,m,s,seed,selected,mark,history,message;
function el(parent,tag,text='',cls=''){
 const o=document.createElement(tag);o.className=cls;o.textContent=text;parent.append(o);return o;
}
function btn(p,t,fn,cls=''){
 const o=el(p,'button',t,cls);o.onclick=fn;return o;
}
function begin(newSeed=0){
 Pillars.mount(M.games[k][0]+'-'+m);
 seed=newSeed;selected=null;history=[];mark=false;message='';
 s=M.create(k,m,seed);render();
}
function play(...args){
 if(s.won())return;
 message='';
 if(s.input(...args))history.push(args);
 else message=k===0?'Tente outro número.':'Movimento indisponível.';
 selected=null;render();
}
function choose(i){
 message='';
 if(k===4&&(i===29||s.single(i)))return play(i);
 if(k===3&&selected===null&&!s.a[i].length)return;
 if(selected===null)selected=i;
 else if(selected===i)selected=null;
 else return play(selected,i);
 render();
}
function render(){
 if(s.won())Pillars.finish();
 const group=M.games[k];
 $('h1').textContent=group[m+2];
 $('#id').textContent=group[0]+'  /  '+group[1];
 $('#help').textContent=tips[k][m]+(k===4?' Reis saem sozinhos. Clique no monte azul para comprar.':'');
 board.className=['sudoku','weave','cargo','pour','cards'][k];
 board.replaceChildren();tools.replaceChildren();
 if(k===0){
  s.a.forEach((n,i)=>{
   const b=btn(board,!s.visible(i)?'✦':n||'',()=>{s.selected=i;message='';render()},!s.visible(i)?'fog':s.fixed[i]?'':s.selected===i?'pick':'own');
   b.disabled=s.fixed[i];
   if(m===1&&i%9%2===0&&i%9<8)el(b,'sup',s.pair(i));
  });
  for(let j=1;j<=9;j++)btn(tools,j,()=>play(s.selected,j));
  btn(tools,'Limpar',()=>play(s.selected,0));
 }else if(k===1){
  const hint=(i,vertical)=>el(board,'span',s.clues[i].split(' ').join(vertical?'\n':' '),s.done(i)?'done':'');
  el(board,'span','✦');
  for(let i=0;i<8;i++)hint(i+8,true);
  s.a.forEach((v,i)=>{
   if(i%8===0)hint(i/8,false);
   const b=btn(board,v===1?'✦':v===-1?'×':'',()=>play(i,mark),v===1?'dot':'');
   b.oncontextmenu=e=>{e.preventDefault();play(i,true)};
   b.setAttribute('aria-label','Linha '+(1+Math.floor(i/8))+' coluna '+(i%8+1));
  });
  btn(tools,'Pintar',()=>{mark=false;render()},mark?'':'active');
  btn(tools,'Marcar ×',()=>{mark=true;render()},mark?'active':'');
 }else if(k===2){
  [...s.map].forEach((v,i)=>{
   const a=el(board,'div','',v==='#'?'wall':v==='.'?'goal':m===2?'ice':'');
   if(s.boxes.includes(i))el(a,'i');
   if(s.at===i)el(a,'b');
   if(M.dirs.includes(i-s.at))a.onclick=()=>play(i-s.at);
  });
  M.dirs.forEach((d,i)=>btn(tools,'↑→↓←'[i],()=>play(d)));
 }else if(k===3){
  s.a.forEach((layers,i)=>{
   const b=btn(board,'',()=>choose(i),selected===i?'pick':'');b.disabled=s.sealed(i);
   b.setAttribute('aria-label','Vaso '+(i+1));
   const stack=el(b,'span');
   if(b.disabled)el(b,'em','Selado');
   for(const v of layers)el(stack,'i','✦●▲◆'[v]).style.background=['#edac52','#57dac3','#d4809c','#93a5f2'][v];
  });
 }else{
  const card=(i,x,y)=>{
   const val=s.value(i);
   if(s.removed.has(i)||val===undefined)return;
   const suit=Math.floor(val/13);
   const rank=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][val%13];
   const b=btn(board,'♠♥♣♦'[suit],()=>choose(i),(suit%2?'red ':'')+(i===selected?'pick':''));
   el(b,'b',rank);b.disabled=!s.open(i);
   b.style.left=x+'%';b.style.top=y+'%';
  };
  for(let i=0;i<28;i++){
   const r=M.width(i)-1;
   card(i,44+(i-r*(r+1)/2-r/2)*13,1+r*9.7);
  }
  card(28,45,80);const stock=btn(board,'✦ '+s.deck.length,()=>choose(29),'stock');
  stock.disabled=!s.deck.length;stock.style.left='30%';stock.style.top='80%';
 }
 $('#undo').disabled=!history.length;
 $('#info').textContent=s.won()?'Concluído em '+history.length+' movimentos.':s.stuck?.()?'Sem pares disponíveis. Desfaça ou reinicie.':message||history.length+' movimentos'+(k===0?' · '+s.errors+' erros':'');
}
function route(){
 const [id,mode]=location.hash.slice(1).split('/');
 k=Math.max(0,M.games.findIndex(g=>g[0]===id));m=['0','1','2'].includes(mode)?+mode:0;
 $('nav').replaceChildren();
 M.games.forEach(([key,name],i)=>btn($('nav'),name,()=>location.hash=key,i===k?'active':''));
 const sel=$('#mode');sel.replaceChildren();
 M.games[k].slice(2).forEach((t,i)=>sel.add(new Option((i?'Variação '+i:'Base')+' · '+t,i,false,i===m)));
 sel.onchange=()=>location.hash=M.games[k][0]+'/'+sel.value;
 begin();
}
$('#undo').onclick=()=>{
 if(!history.length)return;
 history.pop();const old=s;s=M.create(k,m,seed);for(const a of history)s.input(...a);
 if(k===0){s.selected=old.selected;s.errors=old.errors}
 selected=null;message='';render();
};
$('#reset').onclick=()=>begin(seed);
$('#next').onclick=()=>begin(seed+1);
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT')return;
 const j=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
 if(k===2&&j>=0){e.preventDefault();play(M.dirs[j])}
 if(k===0&&/^[1-9]$/.test(e.key))play(s.selected,+e.key);
};
window.onhashchange=route;route();
})();

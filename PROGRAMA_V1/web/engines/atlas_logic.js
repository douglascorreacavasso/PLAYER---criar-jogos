'use strict';
(function(G){
const games=[
 ['NEW-031','Sudoku','Nove luas','Vizinhos','Eclipse'],
 ['NEW-032','Nonograma','Tapeçaria','Espelho','Negativo'],
 ['NEW-033','Caixas','Cais de cobre','Ímã','Gelo à deriva'],
 ['NEW-027','Ordenação de líquidos','Alquimia','Gota a gota','Vasos selados'],
 ['CARD-004','Paciência pirâmide','Treze sóis','Quatorze','Gêmeos']
];
const seq=n=>Array.from({length:n},(_,i)=>i);
const row=i=>Math.floor(i/9),col=i=>i%9;
function near(i,j){
 return row(i)===row(j)||col(i)===col(j)||
 (Math.floor(row(i)/3)===Math.floor(row(j)/3)&&Math.floor(col(i)/3)===Math.floor(col(j)/3));
}
const peers=seq(81).map(i=>seq(81).filter(j=>i!==j&&near(i,j)));
function seeded(seed){
 let x=(seed*15731+7001)>>>0;
 return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
}
function shuffle(a,random){
 for(let i=a.length-1;i;i--){
  const k=Math.floor(random()*(i+1));[a[k],a[i]]=[a[i],a[k]];
 }
 return a;
}
function countSudoku(a,limit=2){
 let best=-1,opts;
 for(let i=0;i<81;i++)if(!a[i]){
  const pool=seq(9).map(j=>j+1).filter(n=>peers[i].every(k=>a[k]!==n));
  if(!pool.length)return 0;
  if(best<0||pool.length<opts.length){best=i;opts=pool}
  if(pool.length===1)break;
 }
 if(best===-1)return 1;
 let count=0;
 for(const digit of opts){
  a[best]=digit;count+=countSudoku(a,limit-count);a[best]=0;
  if(count>=limit)break;
 }
 return count;
}
function sudoku(mode,seed){
 const rand=seeded(seed);
 const perm=()=>shuffle([0,1,2],rand).flatMap(b=>shuffle([0,1,2],rand).map(i=>3*b+i));
 const xs=perm(),ys=perm(),digits=shuffle(seq(9).map(i=>i+1),rand);
 const solution=ys.flatMap(y=>xs.map(x=>digits[(y*3+Math.floor(y/3)+x)%9]));
 const a=solution.slice();
 for(const i of shuffle(seq(81),rand)){
  const d=a[i];a[i]=0;
  if(countSudoku(a)!==1)a[i]=d;
  if(a.filter(Boolean).length<=40-(seed%3)*4)break;
 }
 const fixed=a.map(Boolean),s={a,fixed,solution,mode,selected:a.indexOf(0),errors:0};
 s.visible=i=>mode!==2||!fixed[i]||i%3===0||[i-1,i+1,i-9,i+9].some(k=>k>=0&&k<81&&!fixed[k]&&a[k]===solution[k]&&near(k,i));
 s.input=(i,d)=>{
  if(i<0||i>=81||fixed[i]||!Number.isInteger(d)||d<0||d>9)return false;
  if(d&&solution[i]!==d){s.errors++;return false}
  a[i]=d;return true;
 };
 s.won=()=>a.every((n,i)=>n===solution[i]);
 s.pair=i=>solution[2*Math.floor(col(i)/2)+9*row(i)]+solution[2*Math.floor(col(i)/2)+9*row(i)+1];
 return s;
}
const patterns=[
 ['00111100','01100110','11000011','10011001','10011001','11000011','01100110','00111100'],
 ['00011000','00111100','01111110','11011011','00011000','01111110','00111100','00011000'],
 ['01100110','11111111','11111111','11111111','01111110','00111100','00011000','00000000'],
 ['00011000','00011000','00111100','11111111','11111111','00111100','00011000','00011000']
];
function runs(bits){
 return bits.map(x=>x===1?'1':'0').join('').split(/0+/).filter(Boolean).map(v=>v.length).join(' ')||'0';
}
function tapestry(mode,seed){
 const picture=patterns[seed%patterns.length].join('').split('').map(n=>mode===2?1-Number(n):Number(n));
 const lines=seq(16).map(i=>seq(8).map(j=>i<8?i*8+j:8*j+i-8));
 const clues=lines.map(l=>runs(l.map(i=>picture[i])));
 const s={a:Array(64).fill(0),picture,lines,clues,mode};
 s.done=i=>runs(lines[i].map(k=>s.a[k]))===clues[i];
 s.input=(i,mark=false)=>{
  if(i<0||i>=64)return false;
  const d=mark?-1:1;
  s.a[i]=s.a[i]===d?0:d;
  if(mode===1)s.a[i^7]=s.a[i];
  return true;
 };
 s.won=()=>lines.every((_,i)=>s.done(i));
 return s;
}
const rooms=[
 ['#########','#   .   #','#       #','#   $   #','#  @ $ .#','#       #','#########'],
 ['#########','#       #','# $@  . #','#       #','#  $  . #','#       #','#########'],
 ['#########','#   #   #','#   .   #','#   $   #','#   @ $ #','#      .#','#########']
];
const dirs=[-9,1,9,-1];
function cargo(mode,seed){
 const map=rooms[mode].map(r=>seed%2?[...r].reverse().join(''):r).join('');
 const s={at:map.indexOf('@'),boxes:seq(map.length).filter(i=>map[i]==='$'),goals:seq(map.length).filter(i=>map[i]==='.'),map,mode};
 s.input=d=>{
  if(!dirs.includes(d))return false;
  const a=s.at+d,b=s.boxes.indexOf(a);
  if(map[a]==='#')return false;
  if(b>=0){
   if(mode===1||map[a+d]==='#'||s.boxes.includes(a+d))return false;
   let t=a+d;
   if(mode===2)while(!s.goals.includes(t)&&map[t+d]!=='#'&&!s.boxes.includes(t+d))t+=d;
   s.boxes[b]=t;
  }else if(mode===1){
   const j=s.boxes.indexOf(s.at-d);
   if(j>=0)s.boxes[j]=s.at;
  }
  s.at=a;return true;
 };
 s.won=()=>s.goals.every(i=>s.boxes.includes(i));
 return s;
}
function flasks(mode,seed){
 const rnd=seeded(seed);
 const colors=shuffle([0,1,2,3],rnd);
 const s={a:shuffle([[0,0,1,1],[1,1,0,0],[2,3,2,3],[3,2,3,2]],rnd).map(r=>r.map(c=>colors[c])).concat([[],[]]),mode};
 s.full=i=>s.a[i].length===4&&s.a[i].every(c=>c===s.a[i][0]);
 s.sealed=i=>mode===2&&i===5&&!s.a[5].length&&!s.a.some((_,j)=>s.full(j));
 s.input=(i,j)=>{
  const from=s.a[i],to=s.a[j];
  if(!from||!to||i===j||!from.length||to.length>=4||s.sealed(j))return false;
  const color=from.at(-1);
  if(to.length&&to.at(-1)!==color)return false;
  do{to.push(from.pop())}while(mode!==1&&to.length<4&&from.at(-1)===color);
  return true;
 };
 s.won=()=>s.a.every((a,i)=>!a.length||s.full(i));
 return s;
}
const width=i=>Math.floor((Math.sqrt(8*i+1)-1)/2)+1;
function pyramid(mode,seed){
 const rand=seeded(seed),removed=new Set(),cards=Array(28).fill(null),deck=seq(52);
 const rank=id=>id%13+1;
 const match=(a,b)=>mode===2?rank(a)===rank(b):rank(a)+rank(b)===13+mode;
 const available=i=>i>=0&&i<28&&!removed.has(i)&&(i>=21||(removed.has(i+width(i))&&removed.has(i+width(i)+1)));
 const s={cards,mode,removed,deck,discard:[],available,rank,match};
 // Gerar de baixo para cima com uma solução verificável para o tabuleiro.
 const solution=[];
 while(removed.size<28){
  const free=seq(28).filter(available).reverse();
  // Alterna as pontas da fileira mais baixa sem bloquear o topo.
  const w=width(free[0]),n=free.filter(i=>width(i)===w).length;
  if(n>=2)free.splice(0,n,...shuffle(free.slice(0,n),rand));
  const i=free[0],j=free[1];
  shuffle(deck,rand);
  const a=deck.find(c=>j===undefined?rank(c)===13:rank(c)!==13&&deck.some(b=>b!==c&&rank(b)!==13&&match(c,b)));
  if(a===undefined)throw Error('Distribuição inválida');
  cards[i]=a;deck.splice(deck.indexOf(a),1);removed.add(i);
  if(j!==undefined){
   const k=deck.findIndex(b=>match(a,b));cards[j]=deck.splice(k,1)[0];removed.add(j);
  }
  solution.push([i,j]);
 }
 removed.clear();s.solution=solution;
 s.value=i=>i===28?s.discard.at(-1):cards[i];
 s.open=i=>i===28?!!s.discard.length:available(i);
 s.single=i=>s.open(i)&&rank(s.value(i))===13;
 s.input=(i,j)=>{
  if(i===29){if(!deck.length)return false;s.discard.push(deck.pop());return true}
  if(!s.open(i))return false;
  const single=s.single(i);
  if(!single&&(i===j||!s.open(j)||!match(s.value(i),s.value(j))))return false;
  for(const k of single?[i]:[i,j]){if(k===28)s.discard.pop();else removed.add(k)}
  return true;
 };
 s.won=()=>removed.size===28;
 s.stuck=()=>{
  if(deck.length||s.won())return false;
  const open=seq(29).filter(s.open);
  return !open.some(i=>s.single(i)||open.some(j=>i!==j&&match(s.value(i),s.value(j))));
 };
 return s;
}
const api={games,create:(kind,m,seed)=>[sudoku,tapestry,cargo,flasks,pyramid][kind](m,seed),dirs,seq,countSudoku,width};
if(typeof module==='object')module.exports=api;else G.AtlasLogic=api;
})(globalThis);

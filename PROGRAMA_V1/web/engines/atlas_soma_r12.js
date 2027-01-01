/* Original numeric puzzle implementation. Core gameplay inspired by 2048 (MIT reference mechanics; no source copied).
Variant B is an original charge/cancellation puzzle. */
(function(G){"use strict";
const ids=["soma","balanca"],dirs=["up","right","down","left"],cp=x=>JSON.parse(JSON.stringify(x)),meta={soma:{title:"Soma 2048",desc:"Recriação mecânica independente: 4×4, fusões, pontuação, tile 2048, continuar e fim sem movimentos.",role:"faithful-mechanics"},balanca:{title:"Balança de Cristais",desc:"Cristais positivos e negativos se neutralizam para carregar o reator. Controle o equilíbrio e reúna quatro cargas.",role:"inspired-B"}};
function lineIndices(dir,k){return Array.from({length:4},(_,j)=>dir==="left"?k*4+j:dir==="right"?k*4+3-j:dir==="up"?j*4+k:(3-j)*4+k)}
function collapse(row,signed=false){const vals=row.filter(v=>v!==0),out=[];let score=0,charge=0;
 for(let i=0;i<vals.length;i++){const a=vals[i],b=vals[i+1];if(a===b){out.push(a*2);score+=Math.abs(a*2);i++}else if(signed&&a===-b){charge++;score+=Math.abs(a)*2;i++}else out.push(a)}
 while(out.length<4)out.push(0);return {row:out,score,charge}
}
function slide(board,dir,signed=false){if(board.length!==16||!dirs.includes(dir))throw Error("Grade/direção inválida");let out=board.slice(),score=0,charge=0;
 for(let k=0;k<4;k++){let idx=lineIndices(dir,k),m=collapse(idx.map(i=>board[i]),signed);score+=m.score;charge+=m.charge;idx.forEach((i,j)=>out[i]=m.row[j])}
 return {board:out,score,charge,moved:out.some((v,i)=>v!==board[i])}
}
function next(s){let x=s.seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0;return s.seed/4294967296}
function spawn(s){const empty=s.board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(!empty.length)return;const val=next(s)<.9?2:4,sign=s.id==="balanca"&&next(s)<.5?-1:1;s.board[empty[Math.floor(next(s)*empty.length)]]=val*sign}
function available(s){return dirs.some(d=>slide(s.board,d,s.id==="balanca").moved)}
function create(id,seed=1,replay){
 if(!ids.includes(id)||!Number.isInteger(seed)||seed<=0||seed>0xffffffff)throw Error("Identidade/semente inválida");let s={id,seed:seed>>>0,board:Array(16).fill(0),score:0,charge:0,moves:0,status:"playing",continued:false,everWon:false},actions=[];
 spawn(s);spawn(s);
 if(id==="balanca"){spawn(s);spawn(s)}
 function act(a){
  if(a==="continue"&&id==="soma"&&s.status==="won"){s.continued=true;s.status=available(s)?"playing":"lost";actions.push(a);return true}
  if(s.status!=="playing"||actions.length>=10000||!dirs.includes(a))return false;
  const m=slide(s.board,a,id==="balanca");if(!m.moved)return false;
  s.board=m.board;s.score+=m.score;s.charge+=m.charge;s.moves++;spawn(s);actions.push(a);
  if(id==="soma"&&!s.continued&&s.board.includes(2048)){s.status="won";s.everWon=true}
  else if(id==="balanca"&&s.charge>=4&&s.score>=32&&Math.abs(s.board.reduce((a,b)=>a+b,0))<=12){s.status="won";s.everWon=true}
  else if(!available(s)||id==="balanca"&&s.moves>=32){s.status="lost"}
  return true
 }
 if(replay!==undefined){if(!replay||replay.id!==id||replay.version!==1||replay.seed!==seed||!Array.isArray(replay.actions)||replay.actions.length>10000)throw Error("Progresso inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida no replay")}
 return Object.freeze({act,view:()=>cp(s),save:()=>({id,version:1,seed,actions:[...actions]})})
}
const api=Object.freeze({create,slide,collapse,meta:cp(meta),ids:Object.freeze(ids),dirs:Object.freeze(dirs)});
if(typeof module==="object")module.exports=api;else G.PlayerSomaR12=api;
})(globalThis);
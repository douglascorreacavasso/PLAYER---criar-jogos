/* Original self-contained games, deterministic input/replay. No audio, external assets or accounts. */
(function(G){"use strict";
const clone=x=>JSON.parse(JSON.stringify(x)), dir={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]},ids=["verbos","mosaico","atelie"];
const meta={verbos:{title:"Forja de Verbos",refs:["WEB-020","NEW-044"],subtitle:"Altere a lei da matéria nas runas e leve o núcleo à porta."},mosaico:{title:"Mosaico de Números",refs:["NEW-021"],subtitle:"Combine cristais de valor idêntico e abasteça a reserva."},atelie:{title:"Ateliê das Estrelas",refs:["ART-01"],subtitle:"Medir, cortar, alfinetar, costurar e finalizar uma peça original."}};
const initial=id=>{
 if(id==="verbos")return {id,status:"running",turn:0,max:16,x:0,y:2,phase:"sol",cargo:{x:2,y:2},goal:{x:4,y:2},msg:"Leve o núcleo até o portal lunar; altere a matéria na runa."};
 if(id==="mosaico")return {id,status:"running",turn:0,max:16,board:[2,2,4,0,0,4,4,0,0,0,0,0,0,0,0,0],score:0,msg:"Crie um cristal de valor 16 sem ultrapassar 16 movimentos."};
 if(id==="atelie")return {id,status:"running",turn:0,max:16,step:0,quality:100,errors:0,measures:[],cuts:[],pins:[],seams:[],decoration:null,msg:"Comece pelas duas medidas do molde."};
 throw Error("Jogo desconhecido");
};
const same=(a,b)=>a.x===b.x&&a.y===b.y,p=(x,y)=>({x,y});
function verbs(s,a){
 if(a==="switch"){
  if(s.x!==1||s.y!==1)return false;
  s.phase=s.phase==="sol"?"lua":"sol";s.msg="Lei vigente: "+s.phase;
 }else{
  const d=dir[a];if(!d)return false;const n=p(s.x+d[0],s.y+d[1]);
  function open(q){return q.x>=0&&q.x<5&&q.y>=0&&q.y<5&&![[2,0],[2,1],[2,3],[2,4]].some(([x,y])=>q.x===x&&q.y===y)&&!(q.x===3&&q.y===2&&s.phase!=="lua")}
  if(!open(n))return false;
  if(same(n,s.cargo)){const further=p(n.x+d[0],n.y+d[1]);if(!open(further))return false;s.cargo=further}
  s.x=n.x;s.y=n.y;s.msg="Núcleo em "+(s.cargo.x+1)+":"+(s.cargo.y+1);
 }
 s.turn++;if(same(s.cargo,s.goal)&&s.phase==="lua"){s.status="won";s.msg="Forja ativada!";}else if(s.turn>=s.max){s.status="lost";s.msg="O tempo da forja se esgotou."}
 return true
}
function merge(s,a){
 if(!dir[a])return false;let prev=s.board.join(",");
 for(let k=0;k<4;k++){
  let line=Array.from({length:4},(_,j)=>a==="west"?k*4+j:a==="east"?k*4+3-j:a==="north"?j*4+k:(3-j)*4+k);
  let vals=line.map(i=>s.board[i]).filter(Boolean),out=[];
  for(let j=0;j<vals.length;j++){if(vals[j]===vals[j+1]){const n=vals[j]*2;out.push(n);s.score+=n;j++}else out.push(vals[j])}
  while(out.length<4)out.push(0);line.forEach((i,j)=>s.board[i]=out[j]);
 }
 if(prev===s.board.join(","))return false;
 s.turn++;
 if(s.board.includes(16)){s.status="won";s.msg="Cristal de 16 concluído!";return true}
 let empty=s.board.map((v,i)=>!v?i:-1).filter(i=>i>=0);
 if(empty.length)s.board[empty[(s.turn*7+3)%empty.length]]=s.turn%4===0?4:2;
 const available=s.board.some((v,i)=>!v||i%4<3&&v===s.board[i+1]||i<12&&v===s.board[i+4]);
 if(s.turn>=s.max||!available){s.status="lost";s.msg="Reserva não concluída."}else s.msg="Cristal sintetizado; escolha uma direção.";
 return true
}
const plan=[["medida:40","medida:64"],["corte:A","corte:B","corte:C"],["pino:A","pino:C"],["costura:AB","costura:BC","costura:CA"],["acabamento:estrela"]];
const names=["Medidas","Corte","Alfinetes","Costura","Acabamento"];
function sewing(s,a){
 if(typeof a!=="string"||!/^((medida:(38|40|42|62|64|66))|(corte:[ABC])|(pino:[ABC])|(costura:(AB|BC|CA))|(acabamento:(estrela|listra)))$/.test(a))return false;
 if(a.split(":")[0]!==plan[s.step][0].split(":")[0])return false;
 const field=["measures","cuts","pins","seams","decoration"][s.step],done=s.step===4?(s.decoration?[s.decoration]:[]):s[field];
 if(done.includes(a))return false;
 const expected=plan[s.step][done.length];
 s.turn++;if(a!==expected){s.errors++;s.quality=Math.max(0,s.quality-25);s.msg="Técnica ou ordem incorreta; revise o molde."}
 else {if(s.step===4)s.decoration=a;else s[field].push(a);s.msg="Operação aplicada.";if((s.step===4?1:s[field].length)===plan[s.step].length)s.step++}
 if(s.quality<50||s.turn>=s.max&&s.step<5){s.status="lost";s.msg="Peça reprovada no controle de qualidade."}else if(s.step===5){s.status="won";s.msg="Peça concluída e aprovada no jogo: "+s.quality+"/100."}
 return true
}
function create(id,saved){
 if(!ids.includes(id))throw Error("Jogo inválido");let s=initial(id),actions=[];
 function act(a){if(s.status!=="running"||typeof a!=="string"||a.length>30)return false;
  const n=clone(s),ok=(id==="verbos"?verbs:id==="mosaico"?merge:sewing)(n,a);
  if(ok){s=n;actions.push(a)}return ok;
 }
 if(saved!==undefined){if(!saved||saved.version!==1||saved.id!==id||!Array.isArray(saved.actions)||saved.actions.length>16||saved.actions.some(a=>typeof a!=="string"))throw Error("Progresso inválido");for(const a of saved.actions)if(!act(a))throw Error("Histórico inconsistente")}
 return Object.freeze({view:()=>clone(s),act,save:()=>({version:1,id,actions:[...actions]})})
}
const api=Object.freeze({create,meta:clone(meta),ids:Object.freeze(ids),plan:clone(plan),names});
if(typeof module!=="undefined"&&module.exports)module.exports=api;G.PlayerOficiosR5=api;
})(globalThis);

/* PLAYER original R7: sports tactics, evidence bluff, temporal card management. */
(function(G){"use strict";
const cp=x=>JSON.parse(JSON.stringify(x)),ids=["campo","corte","arquivo"];
const meta={campo:{title:"Campo de Ventos",refs:["WEB-026"],intro:"Conduza a bola, combine passes, marque três gols antes do fim da partida."},corte:{title:"Conselho das Máscaras",refs:["CARD-022"],intro:"Leia declarações, compare provas e decida quando contestar."},arquivo:{title:"Arquivo do Crepúsculo",refs:["CARD-026"],intro:"Combine cartas, administre prazos e restaure três artefatos do arquivo."}};
const dirs={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
const rows=[
 {claim:"Arquiteto",facts:"O selo mostra régua; o relatório confirma duas obras.",truth:true},
 {claim:"Emissário",facts:"A lista de visitas está vazia; o selo pertence ao Arquivista.",truth:false},
 {claim:"Guardião",facts:"O livro de turnos tem assinatura; a chave está na bolsa.",truth:true},
 {claim:"Arquiteto",facts:"Registro de obra rasurado; não há estoque de plantas.",truth:false},
 {claim:"Emissário",facts:"Recibo da ponte e registro de chegada correspondem.",truth:true},
];
const tasks={limpar:{cost:[1,0,0],time:1,gain:[0,1,0],restores:0},traduzir:{cost:[0,1,0],time:2,gain:[0,0,1],restores:0},restaurar:{cost:[0,0,1],time:2,gain:[0,0,0],restores:1}};
function start(id){
 if(id==="campo")return {id,status:"running",n:0,max:24,score:0,against:0,x:1,y:2,teammate:1,defender:2,boost:false,lastPass:false,msg:"Use passes para abrir espaço; aproxime-se da meta."};
 if(id==="corte")return {id,status:"running",n:0,max:15,round:0,cred:3,points:0,seen:false,msg:"Leia a declaração e investigue antes de decidir."};
 if(id==="arquivo")return {id,status:"running",n:0,max:20,bag:[3,0,0],active:null,restored:0,msg:"Caderno bruto → limpo → traduzido → restaurado."};
 throw Error("Jogo inválido")
}
function campo(s,a){
 const d=dirs[a];if(d){const x=s.x+d[0],y=s.y+d[1];if(x<0||x>7||y<0||y>4)return false;s.x=x;s.y=y;s.lastPass=false;s.msg="Condução controlada."}
 else if(a==="pass"){if(s.x>=6||s.lastPass)return false;s.x=Math.min(6,s.x+2);s.y=s.teammate;s.boost=true;s.lastPass=true;s.msg="Passe em profundidade."}
 else if(a==="shoot"){if(s.x<5)return false;const clear=Math.abs(s.y-s.defender)>=1||s.boost&&s.x>=6;if(clear){s.score++;s.msg="Gol! "+s.score+"–"+s.against;}else{s.against++;s.msg="Defesa e contra-ataque."}s.x=1;s.y=2;s.boost=false;s.lastPass=false}
 else return false;
 s.n++;const toward=Math.sign(s.y-s.defender);if(s.n%2===0)s.defender=Math.max(0,Math.min(4,s.defender+toward));s.teammate=(s.n*3+1)%5;
 if(s.score>=3)s.status="won";else if(s.against>=3||s.n>=s.max)s.status="lost";return true
}
function corte(s,a){
 if(a==="investigar"){if(s.seen)return false;s.seen=true;s.n++;s.msg="Prova examinada: "+rows[s.round].facts;return true}
 if(!["aceitar","contestar"].includes(a))return false;
 const good=(a==="aceitar")===rows[s.round].truth;
 if(good){s.points++;s.msg="Decisão confirmada pelo registro."}else{s.cred--;s.msg="Decisão contrariou a evidência."}
 s.n++;s.round++;s.seen=false;
 if(s.cred===0)s.status="lost";else if(s.round===rows.length)s.status=s.points>=4?"won":"lost";
 return true
}
function tick(s){if(s.active){s.active.left--;if(s.active.left<=0){const task=tasks[s.active.type];task.gain.forEach((v,i)=>s.bag[i]+=v);s.restored+=task.restores;s.active=null}}}
function arquivo(s,a){
 if(a==="wait"){tick(s);s.n++;s.msg="Tempo avançou; atividade processada."}
 else {const task=tasks[a];if(!task||s.active||task.cost.some((x,i)=>x>s.bag[i]))return false;task.cost.forEach((x,i)=>s.bag[i]-=x);s.active={type:a,left:task.time};tick(s);s.n++;s.msg="Carta aplicada: "+a}
 if(s.restored===3)s.status="won";else if(s.n>=s.max||!s.active&&s.bag.every(x=>!x))s.status="lost";return true
}
function create(id,replay){
 let s=start(id),history=[];
 const act=a=>{if(s.status!=="running"||typeof a!=="string"||a.length>20)return false;let n=cp(s);let ok=(id==="campo"?campo:id==="corte"?corte:arquivo)(n,a);if(ok){s=n;history.push(a)}return ok};
 if(replay!==undefined){if(!replay||replay.id!==id||replay.v!==1||!Array.isArray(replay.actions)||replay.actions.length>24)throw Error("Registro inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 const view=()=>{let n=cp(s);if(id==="corte"&&n.round<rows.length){n.claim=rows[n.round].claim;n.facts=n.seen?rows[n.round].facts:null}return n};
 return Object.freeze({act,view,save:()=>({id,v:1,actions:[...history]})})
}
const api=Object.freeze({create,ids:Object.freeze(ids),meta:cp(meta)});G.PlayerTrilhasR7=api;if(typeof module==="object")module.exports=api;
})(globalThis);
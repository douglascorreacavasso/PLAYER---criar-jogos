'use strict';(function(){
const $=x=>document.querySelector(x),api=PlayerSinaisR13,board=$("#board"),ctrl=$("#controls");let id=location.hash.slice(1)||"observatorio";if(!api.ids.includes(id))id="observatorio";
const params=new URLSearchParams(location.search),qSeed=Number(params.get("seed")),qPlayers=Number(params.get("players")),fixed=Number.isInteger(qSeed)&&qSeed>0&&qSeed<=0xffffffff?qSeed:null,key="PLAYER.sinais.r13."+id;
let seed=fixed||crypto.getRandomValues(new Uint32Array(1))[0]||1,players=Number.isInteger(qPlayers)&&qPlayers>=2&&qPlayers<=5?qPlayers:2,game,pass=true;
function fresh(){return fixed||crypto.getRandomValues(new Uint32Array(1))[0]||1}
try{let raw=localStorage.getItem(key),r=raw?JSON.parse(raw):null;if(r&&(!fixed||fixed===r.seed)&&(!qPlayers||qPlayers===r.players||id==="eco")){seed=r.seed;players=r.players||players;game=api.create(id,seed,players,r);$("#storage").textContent="Partida restaurada."}else game=api.create(id,seed,players)}catch{game=api.create(id,seed,players);$("#storage").textContent="Histórico inválido; nova partida."}
$("#title").textContent=api.meta[id].title;$("#desc").textContent=api.meta[id].desc;$("#players").value=players;$("#players-label").hidden=id==="eco";
window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
const glyph={jade:"◆",amber:"✦",violet:"◈",cyan:"▲",coral:"○"};
function el(tag,text,cls,parent=board){const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n}
function code(a){return a.type==="play"||a.type==="discard"?a.type+":"+a.index:a.type==="hint"?"hint:"+a.target+":"+a.field+":"+a.value:a.type==="signal"?"signal:"+a.axis+":"+a.value:a.type==="move"?"move:"+a.direction:a.type}
function button(a,label,on=true,parent=ctrl){const b=el("button",label,"",parent);b.dataset.action=code(a);b.type="button";b.disabled=!on;if(typeof consoleFit==="function"){const f=consoleFit({width:innerWidth,height:innerHeight,large:0,rgb:0x31546d});b.style.color=f.ink;b.style.minHeight=f.size+"px"}b.onclick=()=>act(a)}
function act(a){const prev=game.view();if(!pass&&game.act(a)){const next=game.view();pass=next.status==="playing"&&(id==="observatorio"||next.role!==prev.role);try{localStorage.setItem(key,JSON.stringify(game.save()));$("#storage").textContent="Progresso salvo."}catch{$("#storage").textContent="Progresso nesta sessão."}draw()}}
function card(v,who,parent){let n=el("div","","card"+(v.hidden?" back":""),parent);n.dataset.hidden=String(!!v.hidden);n.dataset.slot=String(v.index);n.dataset.player=String(who);
 if(v.hidden){el("strong","?","",n);el("small","Carta "+(v.index+1),"",n);let a=[];if(v.known.color)a.push(v.known.color);if(v.known.rank)a.push(String(v.known.rank));if(v.known.notColor.length)a.push("não "+v.known.notColor.join(", "));if(v.known.notRank.length)a.push("não "+v.known.notRank.join(", "));el("small",a.join(" · ")||"Sem pista","",n)}
 else{n.dataset.color=v.color;el("span",glyph[v.color],"glyph",n);el("strong",String(v.rank),"",n);el("small",v.color,"",n)}
}
function draw(){const s=game.view();board.replaceChildren();ctrl.replaceChildren();board.dataset.status=s.status;$("#status").textContent=s.log;
 if(id==="observatorio"){$("#metrics").textContent="Participante "+(s.current+1)+"/"+s.players+" · pistas "+s.hints+"/8 · erros "+s.mistakes+"/3 · pontos "+s.score+"/25 · baralho "+s.remaining+(s.finalTurns!==null?" · turnos finais "+s.finalTurns:"");$("#legend").textContent="Mão própria oculta. Dê pista verdadeira de cor ou número para outra mão, jogue em ordem de 1 a 5 ou descarte quando houver ficha de pista disponível. Depois da última carta, cada pessoa tem a rodada final. Terceiro erro encerra todos."}
 else{$("#metrics").textContent="Papel "+s.role+" · energia "+s.energy+" · pistas "+s.hints+" · alinhadas "+s.aligned+"/3 · erros "+s.errors+"/2";$("#legend").textContent="Observador vê a próxima coordenada; piloto recebe uma pista parcial, pode pedir a outra, navega a grade e ativa beacon. A pista consome recurso; o movimento consome energia."}
 if(s.status!=="playing"){el("h2",s.status==="won"?"VITÓRIA":s.status==="finished"?"PARTIDA CONCLUÍDA":"FIM DE JOGO","",board);if(id==="observatorio"){let stacks=el("div","","stacks");for(const [k,v] of Object.entries(s.stacks))el("div",glyph[k]+" "+v+"/5","stack",stacks)}else{let grid=el("div","","grid");for(let i=0;i<16;i++){let x=i%4,y=Math.floor(i/4),done=s.completed.some(p=>p.x===x&&p.y===y);el("div",done?"✦":s.pos.x===x&&s.pos.y===y?"●":"·","cell"+(done?" complete":""),grid)}}return}
 if(pass){const p=el("div","","pass");el("h2",id==="observatorio"?"Passe ao participante "+(s.current+1):s.role==="observer"?"Passe ao observador":"Passe ao piloto","",p);const b=el("button","Exibir minha vez","",p);b.dataset.confirm="true";b.onclick=()=>{pass=false;draw()};return}
 if(id==="observatorio"){
  let stacks=el("div","","stacks");for(const [k,v] of Object.entries(s.stacks))el("div",glyph[k]+" "+v+"/5","stack",stacks);
  for(const [who,h] of s.hands.entries()){let block=el("section","","hand");el("small",who===s.current?"Minha mão oculta":"Participante "+(who+1),"",block);let cards=el("div","","cards",block);h.forEach(v=>card(v,who,cards));let actions=el("div","","row",block);
   if(who===s.current){h.forEach(v=>{button({type:"play",index:v.index},"Jogar "+(v.index+1),true,actions);button({type:"discard",index:v.index},"Descartar "+(v.index+1),s.hints<8,actions)})}
   else if(s.hints>0){for(const color of [...new Set(h.map(v=>v.color))])button({type:"hint",target:who,field:"color",value:color},"Pista "+color,true,actions);for(const rank of [...new Set(h.map(v=>v.rank))])button({type:"hint",target:who,field:"rank",value:rank},"Pista nº "+rank,true,actions)}
  }
  el("p","Descartes: "+s.discard.map(c=>glyph[c.color]+c.rank).join(" · "),"")
 }else{
  let grid=el("div","","grid");for(let i=0;i<16;i++){let x=i%4,y=Math.floor(i/4),done=s.completed.some(p=>p.x===x&&p.y===y),target=s.target?.x===x&&s.target?.y===y,robot=s.pos.x===x&&s.pos.y===y;let cls="cell"+(robot?" player":"")+(target?" target":"")+(done?" complete":"");el("div",robot?"●":target?"✧":done?"✦":"·",cls,grid)}
  el("p","Pistas atuais: "+Object.entries(s.clues).map(([k,v])=>(k==="x"?"coluna ":"linha ")+(v+1)).join(" / "),"");
  if(s.role==="observer"){for(const axis of ["x","y"])if(!Object.hasOwn(s.clues,axis))button({type:"signal",axis,value:s.target[axis]},"Enviar "+(axis==="x"?"coluna":"linha")+" "+(s.target[axis]+1))}
  else{for(const [direction,label] of Object.entries({north:"↑",south:"↓",west:"←",east:"→"}))button({type:"move",direction},label);button({type:"ask"},"Solicitar pista",s.hints>0&&Object.keys(s.clues).length<2);button({type:"activate"},"Ativar beacon")}
 }
}
$("#reset").onclick=()=>{try{localStorage.removeItem(key)}catch{}players=Number($("#players").value);seed=fresh();game=api.create(id,seed,players);pass=true;$("#storage").textContent="Nova partida.";draw()};
document.addEventListener("keydown",e=>{if(e.repeat)return;if(pass&&e.key==="Enter"){e.preventDefault();board.querySelector("[data-confirm]")?.click();return}if(!pass&&id==="eco"&&game.view().role==="pilot"){const d={ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east"}[e.key];if(d){e.preventDefault();act({type:"move",direction:d})}}});
window.PlayerSinaisQA=Object.freeze({view:()=>game.view(),waiting:()=>pass});draw()
})();
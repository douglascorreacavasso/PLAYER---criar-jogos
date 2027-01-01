'use strict';(function(){
const $=x=>document.querySelector(x),api=PlayerMensagensR16,board=$("#board"),ctrl=$("#controls"),symbols=["","◈","◇","⬡","✦","→","⇄","♜","☼"],tileSymbols={diamond:"◆",ring:"○",triangle:"▲",star:"✦"};let id=location.hash.slice(1)||"mensagens";if(!api.ids.includes(id))id="mensagens";
const params=new URLSearchParams(location.search),s0=Number(params.get("seed")),p0=Number(params.get("players")),fixed=Number.isInteger(s0)&&s0>0&&s0<=0xffffffff?s0:null,key="PLAYER.mensagens.r16."+id,fresh=()=>fixed||crypto.getRandomValues(new Uint32Array(1))[0]||1;
let seed=fresh(),players=Number.isInteger(p0)&&p0>=2&&p0<=4?p0:2,game,pass=true,selected=null,target=null,guess=null;
try{let raw=localStorage.getItem(key),r=raw?JSON.parse(raw):null;if(r&&(!fixed||fixed===r.seed)&&(!p0||p0===r.players||id==="mosaico")){seed=r.seed;players=r.players||players;game=api.create(id,seed,players,r);$("#storage").textContent="Partida restaurada."}else game=api.create(id,seed,players)}catch{game=api.create(id,seed,players);$("#storage").textContent="Histórico inválido."}
$("#title").textContent=api.meta[id].title;$("#desc").textContent=api.meta[id].desc;$("#players").value=players;$("#players-label").hidden=id==="mosaico";
window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
function el(tag,text,cls,parent=board){let n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n}
function button(code,t,fn,enabled=true,parent=ctrl){let b=el("button",t,"",parent);b.type="button";b.dataset.action=code;b.disabled=!enabled;b.onclick=fn;if(typeof consoleFit==="function"){let f=consoleFit({width:innerWidth,height:innerHeight,large:0,rgb:0x31546d});b.style.color=f.ink;b.style.minHeight=f.size+"px"}return b}
function act(a){if(!pass&&game.act(a)){let v=game.view();pass=v.status==="playing";selected=target=guess=null;try{localStorage.setItem(key,JSON.stringify(game.save()));$("#storage").textContent="Progresso salvo."}catch{$("#storage").textContent="Progresso nesta sessão."}draw()}}
function card(rank,parent){let c=el("div","","card"+(rank===null?" back":""),parent);c.dataset.hidden=String(rank===null);if(rank===null)el("strong","?","",c);else{c.dataset.rank=rank;el("span",symbols[rank],"symbol",c);el("strong",String(rank),"",c);el("small",api.names[rank],"",c)}return c}
function tile(v,parent){let c=el("div","","card",parent);c.dataset.color=v.color;el("span",tileSymbols[v.shape],"glyph",c);el("small",v.color,"",c);return c}
function draw(){
 let s=game.view();board.replaceChildren();ctrl.replaceChildren();board.dataset.status=s.status;$("#status").textContent=s.log;
 if(id==="mensagens"){
  $("#metrics").textContent="Rodada "+s.round+" · turno "+(s.current+1)+" · selos "+s.tokens.join(" / ")+" de "+s.goal+" · baralho "+s.remaining;
  $("#legend").textContent="Compre uma carta e descarte uma; observar, ler, comparar, proteção, descarte forçado, troca e selo-mestre. A Conselheira 7 deve ser jogada com 5/6. Sobreviva à rodada ou tenha maior valor (desempate por descartes)."
 }else{$("#metrics").textContent="Turno "+(s.turn+1)+" · pontos "+s.score.join(" / ")+" · baralho "+s.remaining;$("#legend").textContent="Compre um selo, mantenha um na mão e coloque o outro na grade. Cada vizinho ortogonal que coincide em cor e/ou forma pontua. Primeiro a cinco ou maior pontuação no fim ganha."}
 if(s.status==="won"||s.status==="finished"){el("h2",s.winner===null?"EMPATE":"VITÓRIA · Participante "+(s.winner+1),"");el("p",(s.tokens||s.score).join(" × "),"");return}
 if(s.status==="roundEnd"){el("h2","Rodada concluída","");el("p","Selos: "+s.tokens.join(" / "),"");button("nextRound","Próxima rodada",()=>{pass=false;act({type:"nextRound"})});return}
 if(pass){let c=el("div","","pass");el("h2","Passe ao participante "+(s.viewer+1),"",c);let b=el("button","Exibir minha vez","",c);b.dataset.confirm="true";b.onclick=()=>{pass=false;draw()};return}
 if(id==="mensagens"){
  for(const [i,h] of s.hands.entries()){let area=el("section","","hand");area.dataset.player=i;el("small","Participante "+(i+1)+(i===s.viewer?" · minha mão":"")+(s.alive[i]?"":" · saiu")+(s.shield[i]?" · protegido":""),"",area);let cs=el("div","","cards",area);h.forEach(v=>card(v,cs));el("p","Descartes: "+s.discards[i].join(", "),"",area)}
  if(s.open.length)el("p","Cartas removidas visíveis: "+s.open.join(", "),"");
  if(s.phase==="peek"){el("h2","Leitura privada: "+s.peek.join(", "),"");button("ack","Confirmar leitura",()=>act({type:"ack"}));return}
  for(const l of s.legal)button("select:"+l.index,"Selecionar "+api.names[l.rank],()=>{selected=l.index;target=guess=null;draw()},l.forced);
  if(selected!==null){let l=s.legal[selected];if(l){el("p","Selecionada: "+api.names[l.rank],"");for(const t of l.targets)button("target:"+t,(target===t?"✓ ":"")+"Participante "+(t+1),()=>{target=t;draw()});if(l.rank===1&&l.targets.length)for(let g=2;g<=8;g++)button("guess:"+g,(guess===g?"✓ ":"")+"Valor "+g,()=>{guess=g;draw()});
   let ok=l.forced&&(!l.targets.length||target!==null)&&(l.rank!==1||!l.targets.length||guess!==null);button("play","Jogar carta",()=>{let a={type:"play",index:selected};if(target!==null)a.target=target;if(guess!==null)a.guess=guess;act(a)},ok)
  }}
 }else{
  let cards=el("div","","cards");for(const [i,v] of s.own.entries()){let c=tile(v,cards);if(selected===i)c.classList.add("choice");button("select:"+i,"Escolher selo "+(i+1),()=>{selected=i;draw()},true,cards)}
  let grid=el("div","","grid");for(const [i,v] of s.grid.entries()){let c=el("div",v?"":"·","cell"+(v?" "+v.color:""),grid);if(v){el("strong",tileSymbols[v.shape],"",c);el("small",v.color,"",c)}else button("cell:"+i,"Posição "+(i+1),()=>act({type:"place",index:selected,cell:i}),selected!==null,c)}
  el("p","Oponente: "+s.opponentCount+" carta(s) oculta(s).","")
 }
}
$("#reset").onclick=()=>{try{localStorage.removeItem(key)}catch{}players=Number($("#players").value);seed=fresh();game=api.create(id,seed,players);pass=true;selected=target=guess=null;$("#storage").textContent="Nova partida.";draw()};
document.addEventListener("keydown",e=>{if(e.repeat)return;if(pass&&e.key==="Enter"){e.preventDefault();board.querySelector("[data-confirm]")?.click();}});
window.PlayerMensagensQA=Object.freeze({view:()=>game.view(),waiting:()=>pass});draw()
})();
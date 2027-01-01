'use strict';(function(){
const $=x=>document.querySelector(x),api=PlayerSomaR12,board=$("#board"),ctrl=$("#controls");let id=location.hash.slice(1)||"soma";if(!api.ids.includes(id))id="soma";
const key="PLAYER.soma.r12."+id,bestKey=key+".best",query=Number(new URLSearchParams(location.search).get("seed")),fixed=Number.isInteger(query)&&query>0&&query<=0xffffffff?query:null;
let fresh=()=>fixed||crypto.getRandomValues(new Uint32Array(1))[0]||1,seed=fresh(),game;
function info(s){$("#storage").textContent=s}
try{const raw=localStorage.getItem(key),r=raw?JSON.parse(raw):null;if(r&&(!fixed||fixed===r.seed)){seed=r.seed;game=api.create(id,seed,r);info("Partida restaurada.")}else game=api.create(id,seed)}catch{seed=fresh();game=api.create(id,seed);info("Histórico inválido; partida limpa.")}
$("#title").textContent=api.meta[id].title;$("#desc").textContent=api.meta[id].desc;
window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
function act(a){if(game.act(a)){try{localStorage.setItem(key,JSON.stringify(game.save()));let best=Math.max(0,Number(localStorage.getItem(bestKey))||0,game.view().score);localStorage.setItem(bestKey,String(best));info("Progresso salvo.")}catch{info("Progresso só nesta sessão.")}draw()}}
function button(a,t,enable){let b=document.createElement("button");b.type="button";b.dataset.action=a;b.textContent=t;b.disabled=!enable;if(typeof consoleFit==="function"){let fit=consoleFit({width:innerWidth,height:innerHeight,large:0,rgb:0x285868});b.style.minHeight=fit.size+"px";b.style.color=fit.ink}b.onclick=()=>act(a);ctrl.append(b)}
function draw(){let s=game.view();board.replaceChildren();ctrl.replaceChildren();board.dataset.status=s.status;
 for(const [i,v] of s.board.entries()){const n=document.createElement("div");n.className="cell";n.dataset.value=v;n.dataset.index=i;n.dataset.negative=String(v<0);if(v)n.dataset.band=String(Math.min(4,Math.floor((Math.log2(Math.abs(v))-1)/2)));n.textContent=v||"";n.setAttribute("aria-label","Célula "+(i+1)+": "+(v||"vazia"));board.append(n)}
 for(const [a,t] of Object.entries({up:"↑",left:"←",down:"↓",right:"→"}))button(a,t,s.status==="playing");
 if(id==="soma"&&s.status==="won")button("continue","Continuar após 2048",true);
 $("#status").textContent=s.status==="won"?"VITÓRIA":s.status==="lost"?"FIM DE JOGO":s.continued?"Além da meta — continue.":"EM JOGO";
 $("#metrics").textContent="Pontos "+s.score+" · movimentos "+s.moves+(id==="balanca"?" · cargas "+s.charge+"/4":"");
 try{$("#record").textContent="Recorde "+(localStorage.getItem(bestKey)||0)}catch{}
 $("#legend").textContent=id==="soma"?"Una números iguais. Cada par funde uma vez por deslize. Objetivo: formar 2048. Você pode continuar depois da vitória.":("Neutralizar opostos gera cargas. Reúna 4 cargas e 32 pontos, saldo absoluto até 12, em até 32 movimentos. Saldo atual: "+s.board.reduce((a,b)=>a+b,0));
 $("#seedmsg").textContent="Semente de reprodução "+seed.toString(16)
}
$("#reset").onclick=()=>{try{localStorage.removeItem(key)}catch{}seed=fresh();game=api.create(id,seed);info("Nova partida.");draw()};
document.addEventListener("keydown",e=>{let d={ArrowUp:"up",ArrowRight:"right",ArrowDown:"down",ArrowLeft:"left"}[e.key];if(d){e.preventDefault();act(d)}});
let start=null;board.addEventListener("pointerdown",e=>{start=[e.clientX,e.clientY];board.setPointerCapture(e.pointerId)});board.addEventListener("pointercancel",()=>start=null);board.addEventListener("pointerup",e=>{if(!start)return;let x=e.clientX-start[0],y=e.clientY-start[1];start=null;if(Math.max(Math.abs(x),Math.abs(y))<24)return;act(Math.abs(x)>Math.abs(y)?x>0?"right":"left":y>0?"down":"up")});
window.PlayerSomaQA=Object.freeze({view:()=>game.view(),seed:()=>seed});
draw();board.focus()
})();
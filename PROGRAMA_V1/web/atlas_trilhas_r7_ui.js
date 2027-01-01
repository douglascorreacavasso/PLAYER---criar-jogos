'use strict';(function(){
const $=q=>document.querySelector(q),api=PlayerTrilhasR7,board=$('#board'),ctrl=$('#controls');let id=location.hash.slice(1)||"campo";if(!api.ids.includes(id))id="campo";const key="PLAYER.trilhas.r7."+id;let game;
function msg(t){$('#storage').textContent=t}
try{let raw=localStorage.getItem(key);game=api.create(id,raw===null?undefined:JSON.parse(raw));if(raw)msg("Partida restaurada.")}catch{game=api.create(id);msg("Histórico inválido; partida limpa.")}
function act(a){if(game.act(a)){try{localStorage.setItem(key,JSON.stringify(game.save()));msg("Progresso salvo.")}catch{msg("Progresso só nesta sessão.")}draw()}}
function elem(tag,text,cls,parent=board){let e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e}
function button(a,t,ok=true){let b=elem("button",t,"",ctrl);b.dataset.action=a;b.type="button";b.disabled=!ok||game.view().status!=="running";let fit=typeof consoleFit==="function"?consoleFit({width:innerWidth,height:innerHeight,large:0,rgb:0x2c5861}):null;if(fit){b.style.minHeight=fit.size+"px";b.style.color=fit.ink}b.onclick=()=>act(a)}
for(const x of api.ids){let a=elem('a',api.meta[x].title,'',$('#nav'));a.href='#'+x;a.onclick=()=>{if(x!==id){location.hash=x;location.reload()}}}
$('#title').textContent=api.meta[id].title;$('#intro').textContent=api.meta[id].intro;
function draw(){
 const s=game.view();board.replaceChildren();ctrl.replaceChildren();board.dataset.status=s.status;$('#progress').max=s.max;$('#progress').value=s.n;
 $('#status').textContent=s.msg;$('#meter').textContent="Ações "+s.n+"/"+s.max;
 if(id==="campo"){
  board.style.gridTemplateColumns="repeat(8,minmax(0,1fr))";
  for(let y=0;y<5;y++)for(let x=0;x<8;x++){let cls="cell pitch",t="";if(x===7){t="Meta";if(y===s.defender){t="Guarda";cls+=" keeper"}}if(x===Math.min(6,s.x+2)&&y===s.teammate){t="Apoio";cls+=" friend"}if(x===s.x&&y===s.y){t="● Você";cls+=" ball"}elem("div",t,cls)}
  $('#meter').textContent+=" · "+s.score+"–"+s.against;$('#legend').textContent="Setas movimentam. P passa para o apoio; não pode passar duas vezes seguidas. Espaço chuta a partir da coluna 6. O guarda acompanha a bola.";
  for(const [a,t] of Object.entries({north:"↑ Norte",south:"↓ Sul",west:"← Oeste",east:"→ Leste"}))button(a,t);
  button("pass","P · Passar",!s.lastPass&&s.x<6);button("shoot","Espaço · Chutar",s.x>=5);
 }else if(id==="corte"){
  board.style.gridTemplateColumns="1fr";let p=elem("section","","panel");elem("small","CONSELHO / RODADA "+Math.min(s.round+1,5),"",p);elem("strong",s.claim||"Conselho encerrado","",p);elem("p",s.facts||"Prova ainda não examinada. Você pode investigar ou decidir agora.","artifact",p);$('#meter').textContent+=" · Acertos "+s.points+"/5 · Credibilidade "+s.cred;$('#legend').textContent="Quatro decisões corretas entre cinco para ganhar. Três incorretas encerram a sessão. Leia as provas, decida pela coerência, não por sorte.";
  button("investigar","1 · Investigar",!s.seen);button("aceitar","2 · Aceitar declaração");button("contestar","3 · Contestar");
 }else{
  board.style.gridTemplateColumns="1fr";let p=elem("section","","panel"),cards=elem("div","","cards",p);
  ["Bruto","Limpo","Traduzido"].forEach((t,i)=>{let c=elem("div",t,"card",cards);elem("b",s.bag[i],"",c)});
  elem("div",s.active?("Mesa: "+s.active.type+" · "+s.active.left+" turno(s) restante(s)"):"Mesa disponível","artifact",p);
  elem("strong","Artefatos restaurados "+s.restored+"/3","",p);$('#legend').textContent="Limpar consome um bruto; traduzir consome um limpo; restaurar consome um traduzido. Uma operação por vez. Avance o tempo se necessário, mas o fim da noite chega em 20 ações.";
  button("limpar","1 · Limpar",!s.active&&s.bag[0]>0);button("traduzir","2 · Traduzir",!s.active&&s.bag[1]>0);button("restaurar","3 · Restaurar",!s.active&&s.bag[2]>0);button("wait","4 · Avançar tempo");
 }
}
$('#reset').onclick=()=>{game=api.create(id);try{localStorage.removeItem(key)}catch{}msg("Nova partida.");draw()};
document.addEventListener("keydown",e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const m=id==="campo"?{ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east",p:"pass"," ":"shoot"}:id==="corte"?{"1":"investigar","2":"aceitar","3":"contestar"}:{"1":"limpar","2":"traduzir","3":"restaurar","4":"wait"};if(m[e.key]){e.preventDefault();act(m[e.key])}});draw()
})();
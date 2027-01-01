'use strict';
(function(){
const $=q=>document.querySelector(q),api=PlayerOficiosR5,board=$('#board'),control=$('#controls');
let id=location.hash.slice(1)||"verbos";if(!api.ids.includes(id))id="verbos";
let key="PLAYER.oficios.r5."+id,game;
const storeMsg=s=>$('#storage').textContent=s;
try{const raw=localStorage.getItem(key);game=api.create(id,raw===null?undefined:JSON.parse(raw));if(raw)storeMsg("Partida restaurada pelo histórico verificado.")}catch{game=api.create(id);storeMsg("Progresso inválido ou indisponível; iniciada uma partida limpa.")}
function run(a){if(game.act(a)){try{localStorage.setItem(key,JSON.stringify(game.save()));storeMsg("Progresso salvo.")}catch{storeMsg("Progresso apenas nesta sessão.")}draw();}}
function button(a,label){const n=document.createElement('button');n.type="button";if(typeof consoleFit==="function"){const f=consoleFit({width:innerWidth,height:innerHeight,large:0,rgb:0x2c5861});n.style.minHeight=f.size+"px";n.style.color=f.ink;}n.dataset.action=a;n.textContent=label;n.disabled=game.view().status!=="running";n.onclick=()=>run(a);control.append(n)}
function cell(text,cls,index){const n=document.createElement('div');n.className='cell '+cls;n.textContent=text;n.dataset.index=index;board.append(n);return n}
const nav=$('#nav');for(const x of api.ids){const a=document.createElement('a');a.href='#'+x;a.textContent=api.meta[x].title;a.onclick=()=>{if(x!==id){location.hash=x;location.reload()}};nav.append(a)}
$('#title').textContent=api.meta[id].title;$('#intro').textContent=api.meta[id].subtitle;
function directions(){for(const [a,n] of Object.entries({north:"↑ Norte",west:"← Oeste",south:"↓ Sul",east:"→ Leste"}))button(a,n)}
function draw(){
 const s=game.view();board.replaceChildren();control.replaceChildren();board.dataset.status=s.status;$('#status').textContent=s.msg;$('#progress').value=s.turn;$('#meter').textContent="Movimentos: "+s.turn+"/"+s.max+(id==="mosaico"?" · Pontos "+s.score:id==="atelie"?" · Qualidade "+s.quality:" · Lei "+s.phase);
 if(id==="verbos"){
  board.style.gridTemplateColumns='repeat(5,1fr)';for(let y=0;y<5;y++)for(let x=0;x<5;x++){let cls='',t='·';if(x===2&&y!==2){cls='wall';t=''}if(x===1&&y===1){cls='rune';t='Runa'}if(x===3&&y===2){cls=s.phase==='sol'?'blocked':'goal';t=s.phase==='sol'?'Trava':'Aberto'}if(x===4&&y===2){cls='goal';t='Portal'}if(x===s.cargo.x&&y===s.cargo.y){cls+=' cargo';t='Núcleo'}if(x===s.x&&y===s.y){cls+=' player';t='Você'}cell(t,cls,y*5+x)}directions();button("switch","Alterar lei");$('#legend').textContent="Usar setas ou botões. S altera a lei quando você está sobre a runa roxa."
 }else if(id==="mosaico"){
  board.style.gridTemplateColumns='repeat(4,1fr)';s.board.forEach((v,i)=>cell(v||'',v?'number':'',i).dataset.value=v);directions();$('#legend').textContent="Cada movimento desliza todos os cristais. Iguais se fundem apenas uma vez. Novo cristal a cada ação válida."
 }else{
  board.style.gridTemplateColumns='1fr';const el=document.createElement('div');el.id="atelier";
  // Constant, original vector illustration; only validated counters influence its stages.
  el.innerHTML='<svg viewBox="0 0 350 320" role="img" aria-label="Molde de capa em andamento"><defs><pattern id="tecido" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0L9 9 M9 0L0 9" stroke="#c3ddd2" opacity=".12"/></pattern></defs><path d="M130 25L220 25 262 100 225 141 285 275Q175 313 65 275L125 141 88 100Z" fill="#4b7f85" stroke="#bfe5d8" stroke-width="3" stroke-dasharray="'+(s.cuts.length<3?'8 6':'0')+'"/><path d="M130 25L220 25 262 100 225 141 285 275Q175 313 65 275L125 141 88 100Z" fill="url(#tecido)"/>'+Array.from({length:s.measures.length},(_,i)=>'<path d="M'+(105+i*30)+' 55V250" stroke="#f2d99c" stroke-dasharray="4 5"/>').join('')+Array.from({length:s.pins.length},(_,i)=>'<circle cx="'+(130+i*87)+'" cy="142" r="5" fill="#f1c778"/>').join('')+Array.from({length:s.seams.length},(_,i)=>'<path d="M'+(95+i*26)+' 250Q175 290 '+(255-i*26)+' 250" fill="none" stroke="#ebd495" stroke-width="3" stroke-dasharray="3 4"/>').join('')+(s.decoration?'<path d="M175 175l8 19 21 1-16 12 6 20-19-12-19 12 6-20-16-12 21-1z" fill="#ffde84"/>':'')+'</svg>';
  board.append(el);const options=[['medida:38','medida:40','medida:42','medida:62','medida:64','medida:66'],['corte:A','corte:B','corte:C'],['pino:A','pino:B','pino:C'],['costura:AB','costura:BC','costura:CA'],['acabamento:estrela','acabamento:listra']];
  (options[s.step]||[]).forEach((a,i)=>button(a,(i+1)+". "+a.replace(':',' · ')));$('#legend').textContent="Ficha do molde: largura 40, comprimento 64; cortes A→B→C, fixar A e C, costuras AB→BC→CA, broche estrela. Teclas 1–6 ou toque. Etapa: "+(api.names[s.step]||"finalizada")+"."
 }
}
$('#reset').onclick=()=>{game=api.create(id);try{localStorage.removeItem(key)}catch{}storeMsg("Nova partida.");draw()};
document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;let a={ArrowUp:'north',ArrowDown:'south',ArrowLeft:'west',ArrowRight:'east',s:'switch'}[e.key];if(id==='atelie'){let b=control.children[Number(e.key)-1];if(b&&/^[1-6]$/.test(e.key)){e.preventDefault();b.click()};return}if(a){e.preventDefault();run(a)}});
draw();
})();
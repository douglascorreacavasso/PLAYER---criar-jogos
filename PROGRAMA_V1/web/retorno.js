'use strict';
(()=>{
const $=q=>document.querySelector(q),S=Salvage,select=$('select'),stage=$('#stage'),keys=new Set();
const renderer=Outpost($('#view'),()=>{dirty=true}),radar=$('#radar').getContext('2d'),quality=$('#visual-quality');
const texts=['Recolha duas caixas e volte ao ponto verde.','Conecte três relés na ordem indicada pelo sinal.','Derrube drones e colete dois núcleos dos destroços.'];
let s,playing,ref,last=0,bank=0,pending={},drag=null,bagTotal=0,dirty=true;
function text(q,t){const el=$(q);if(el.textContent!==t)el.textContent=t}
function clear(){keys.clear();pending={};drag=null;bank=0}
function load(){
 const match=/^#06\.(0[1-9]|1[0-9])\/([012])$/.exec(location.hash);
 const k=match?Number(match[1])-1:0,m=match?Number(match[2]):0;
 ref=S.id(k);s=S.create(k,m);playing=false;clear();select.value=k;
 try{bagTotal=Number(localStorage.getItem('r7.resgate.total'))||0}catch{}
 text('#ref',ref+'　/　EXTRAÇÃO');text('h1',S.zones[k][0]);text('#story',S.zones[k][2]);text('#task',texts[m]+' '+S.effects[S.zones[k][1]]);
 $('#campaign').href='campanhas.html#'+ref+'/'+m;
 [...$('nav').children].forEach((b,i)=>b.classList.toggle('on',m===i));
 renderer.build(s);dirty=true;hud();
}
function toggle(){
 if(s.end)load();playing=!playing;clear();hud();dirty=true;
}
function finish(){
 playing=false;clear();
 if(s.bank){
  text('#story',S.zones[s.k][3]);
  try{
   bagTotal=(Number(localStorage.getItem('r7.resgate.total'))||0)+s.bank;
   localStorage.setItem('r7.resgate.total',String(bagTotal));
   localStorage.setItem('r7.medal.'+ref+'-'+s.m,'1');
   const name='r7.resgate.'+ref+'-'+s.m;
   localStorage.setItem(name,String(Math.max(Number(localStorage.getItem(name))||0,s.bank)));
  }catch{}
 }
}
function hud(){
 const goal=S.objective(s)||s.exit,dist=S.distance(s,goal);
 const yaw=Math.atan2(goal.x-s.x,s.z-goal.z)-s.yaw,angle=Math.atan2(Math.sin(yaw),Math.cos(yaw));
 const item=S.pickup(s);
 text('#start',s.end?'Outra vez':playing?'Pausar':s.tick?'Continuar':'Iniciar');
 text('#hud','Vida '+s.health+'　·　'+Math.ceil(s.remaining)+' s　·　'+s.done+'/'+s.need);
 text('#status',s.reload?'Recarregando…':'Energia '+s.ammo+' / 12');
 text('#compass',(Math.abs(angle)<.14?'↑':angle>0?'→':'←')+' '+(goal===s.exit?'Saída':goal.kind||'Drone')+' · '+Math.ceil(dist)+' m');
 $('#cross').style.borderColor=S.trace(s).hit>=0?'#ff5030':'white';
 $('#hit').style.opacity=s.hit/10;
 $('#target').hidden=!item&&!s.hold;
 text('#target',s.hold?'Extraindo '+Math.floor(s.hold*50)+'%':item?'E · '+item.kind:'');
 $('#end').hidden=playing||(!s.tick&&!s.end);
 text('#end',s.end==='extração'?'Extração concluída · +'+s.bank:s.end==='tempo'?'Tempo esgotado':s.end?'Carga perdida':'Em pausa');
 const load=payload({bag:s.bag,capacity:s.capacity});
 text('#pack','Carga '+load.mass+'/'+s.capacity+' kg · '+load.value+' créditos　/　Depósito '+bagTotal+' · '+(s.bag.map(v=>v[2]).join(', ')||'Mochila vazia'));
 text('#log',s.end?s.bank?'Carga depositada. A campanha ganhou uma provisão.':'A carga desta expedição foi perdida.':!playing?'Inicie a missão para pilotar.':s.life?s.notice:s.drones.some(d=>d.lock)?'Drone em alerta. Mire no centro vermelho e dispare.':'Use o indicador amarelo para encontrar o próximo alvo.');
 for(const id of ['#take','#drop','#reload','#fire'])$(id).disabled=!playing;
 radar.fillStyle='#091b27';radar.fillRect(0,0,200,200);
 radar.save();radar.translate(100,100);radar.scale(5,5);
 radar.strokeStyle='#4d686b';radar.strokeRect(-18,-18,36,36);
 radar.fillStyle='#56717a';for(const [x,z,w,h] of s.walls)radar.fillRect(x-w,z-h,2*w,2*h);
 const dot=(o,r,col)=>{radar.fillStyle=col;radar.beginPath();radar.arc(o.x,o.z,r,0,2*Math.PI);radar.fill()};
 dot(s.exit,2,'#2c936d');
 for(const d of s.drones)if(S.zones[s.k][1]!==2||S.distance(d,s)<=12)dot(d,.86,'#ff5d4a');
 for(const o of s.items)dot(o,.5,'#b8ccd1');
 if(goal!==s.exit)dot(goal,1.12,'#ffcf49');
 radar.translate(s.x,s.z);radar.rotate(s.yaw);
 radar.fillStyle='#77fff5';radar.beginPath();radar.moveTo(0,-2);radar.lineTo(1.2,1.2);radar.lineTo(0,.65);radar.lineTo(-1.2,1.2);radar.fill();radar.restore();
}
function frame(now){
 const frameIntervalMs=now-last,delta=Math.min(.15,frameIntervalMs/1000);last=now;
 const held=k=>Number(keys.has(k)),forward=held('KeyW')-held('KeyS'),side=held('KeyD')-held('KeyA');
 if(playing){
  bank+=delta;
  while(bank>=S.dt){
   S.step(s,{...pending,forward,side,turn:(pending.turn||0)+(held('ArrowRight')-held('ArrowLeft'))*.075,fire:keys.has('Space')||pending.fire});
   bank-=S.dt;pending={};dirty=true;
   if(s.end){finish();break}
  }
 }
 if(dirty){renderer.paint(s,playing&&(forward||side));const v={...renderer.visualStats(),frameIntervalMs,playing};$('#view').dataset.visual=JSON.stringify(v);text('#visual-info',v.mode==='n10-contact'?(v.c20Active?'N10 C20 · UV métrico corrigido, juntas e luz de contato · '+v.c20ContactCount+' contatos':v.n10Status==='unsupported'?'C20 somente no Galpão 06.14 · Cinema preservado.':v.scanState==='fallback'?'C20 pacote indisponível · '+(v.scanError||'C18 preservado'):v.n10Status==='fallback'?'N10 indisponível · '+(v.n10Error||'Cinema preservado'):'C20 · verificando materiais locais…'):(v.mode==='n10'||v.mode==='n10-detail'||v.mode==='n10-refined'||(v.mode==='n10-weathered'||(v.mode==='n10-photographic'||v.mode==='n10-photographic-fast')))?(v.n10Status==='active'?((v.mode==='n10-detail'||v.mode==='n10-refined'||(v.mode==='n10-weathered'||(v.mode==='n10-photographic'||v.mode==='n10-photographic-fast')))?(v.detailState==='active'?((v.mode==='n10-photographic'||v.mode==='n10-photographic-fast')?(v.scanActive?(v.scanFast?'N10 C19 desempenho · mesmos materiais; dados 2K':'N10 C19 · ferro pintado CC0, aço e metal escovado'):v.scanState==='loading'?'C19 · verificando mapas independentes; C18 ativo':'C19 pacote ausente; C18 preservado · '+(v.scanError||'prepare o pacote CC0')):v.weatheredActive?'N10 C18 · pintura, abrasão, patina e bordas':v.markedActive?'N10 C17 · acabamentos industriais e pintura':'N10 C16 · adereço e superfícies')+' · '+(v.scanActive?(v.detailResolution===4096?(v.scanFast?'pintura cor 4K / normal+ARM/aço/adereço 2K':'pintura 4K / aço e adereço 2K'):'mapas 2K'):(v.detailResolution===4096?'4K':'2K'))+' · WebGL':v.detailState==='loading'?'N10 base ativo · verificando pacote de detalhe…':'Pacote de detalhe ausente: '+(v.detailError||'prepare o pacote separado')+' · N10 base preservado'):'N10 fotográfico · concreto e metal 2K, HDRI real · WebGL, não Cycles'):v.n10Status==='loading'?'Verificando sete arquivos locais N10…':v.n10Status==='unsupported'?'N10 candidato somente no Galpão 06.14 · Cinema preservado.':'N10 indisponível: '+(v.n10Error||'prepare o pacote local')+' · Cinema preservado.'):v.mode==='original'?'Comparação original · sem adaptação.':'Foco pela câmera: '+v.focusDistance.toFixed(1)+' m · '+(v.environment?'reflexo ambiental':'luz direta')+' · sem rastreamento ocular.');hud();dirty=false}
 requestAnimationFrame(frame);
}
S.zones.forEach(([name],k)=>select.add(new Option(S.id(k)+' · '+name,k)));
S.modes.forEach((label,m)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>location.hash=ref+'/'+m;$('nav').append(b)});
quality.onchange=()=>{renderer.setQuality(quality.value);dirty=true;quality.blur()};
select.onchange=()=>{location.hash=S.id(+select.value)+'/'+s.m;select.blur()};
$('#start').onclick=toggle;$('#reset').onclick=load;
for(const key of ['take','reload','drop'])$('#'+key).onclick=()=>pending[key]=true;
for(const b of [$('#fire'),...document.querySelectorAll('[data-key]')]){
 const key=b.dataset.key||'Space';
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(key);if(key==='Space')pending.fire=true};
 b.onlostpointercapture=()=>keys.delete(key);
}
stage.onpointerdown=e=>{if(!playing)return;stage.setPointerCapture(e.pointerId);drag=e.clientX};
stage.onpointermove=e=>{if(drag===null||!stage.hasPointerCapture(e.pointerId))return;pending.turn=(pending.turn||0)+(e.clientX-drag)*3.5/stage.clientWidth;drag=e.clientX};
stage.onlostpointercapture=()=>drag=null;
window.onkeydown=e=>{
 if(e.target===select||e.target===quality||e.ctrlKey||e.metaKey||e.altKey)return;
 if(['Space','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
 if(e.code==='KeyP'&&!e.repeat){toggle();return}
 if(!playing)return;
 keys.add(e.code);
 if(e.code==='KeyE')pending.take=true;if(e.code==='KeyR')pending.reload=true;if(e.code==='Space')pending.fire=true;
};
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>{if(playing)toggle()};
window.onresize=()=>{renderer.resize();dirty=true};window.onhashchange=load;load();requestAnimationFrame(frame);
})();

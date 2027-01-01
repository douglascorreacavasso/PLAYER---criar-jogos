'use strict';
(async()=>{
 const $=q=>document.querySelector(q),B=Island,mode=$('select'),canvas=$('#sky'),go=$('#start'),keys=new Set();
 await Forja.ready;
 const draw=coast(canvas),radar=$('#radar'),g=radar.getContext('2d');
 let s,run=false,x=0,z=0,turn=0,tap=false,acc=0,last=0,dirty=true;
 function stop(text){
  run=false;dirty=true;keys.clear();x=z=turn=acc=0;tap=false;
  $('#menu').hidden=false;$('#pause').hidden=radar.hidden=$('footer').hidden=true;
  $('h1').innerHTML=text||'Ilha do<br>Vento';
  $('#rule').textContent=s.end?'Eliminações '+s.kills+' · '+(s.t/60).toFixed(1)+' s':B.rules[s.m];
  go.textContent=s.end?'Repetir':s.t?'Continuar':'Planar';$('#status').textContent='';
 }
 function load(){
  const m=+location.hash.split('/')[1];s=B.start([1,2].includes(m)?m:0,Math.floor(Math.random()*10));
  mode.value=s.m;$('#campaign').href='campanhas.html#WEB-005/'+s.m;stop('');
 }
 B.modes.forEach((v,i)=>mode.add(new Option(v,i)));mode.onchange=()=>location.hash='WEB-005/'+mode.value;
 onhashchange=load;load();go.disabled=false;
 go.onclick=()=>{
  if(s.end)load();run=true;last=performance.now();$('#menu').hidden=true;
  $('#pause').hidden=radar.hidden=$('footer').hidden=false;go.blur();
 };
 function pause(){if(run)stop('Pausa')}
 $('#pause').onclick=pause;$('.pl-options').addEventListener('click',pause);onblur=pause;
 onkeydown=e=>{
  if(e.code==='Escape')pause();if(!run)return;
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  keys.add(e.code);if(e.code==='Space')tap=true;
 };
 onkeyup=e=>keys.delete(e.code);
 const pad=$('#move');
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId)){
  const r=pad.getBoundingClientRect();x=(e.clientX-r.x-r.width/2)/24;z=(e.clientY-r.y-r.height/2)/24;
 }};
 pad.onlostpointercapture=()=>x=z=0;
 let px;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);px=e.clientX};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){turn+=(e.clientX-px)*.008;px=e.clientX}};
 $('#fire').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);keys.add('fire');tap=true};
 $('#fire').onlostpointercapture=()=>keys.delete('fire');
 $('#reload').onclick=()=>keys.add('reload');
 function map(){
  g.clearRect(0,0,240,240);g.save();g.translate(120,120);
  function disc(x,z,r,c){g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,7);g.fill()}
  disc(0,0,117,'#11293edc');disc(0,0,106,'#395c57');
  g.rotate(-s.yaw);g.beginPath();g.arc(0,0,s.radius*3.8,0,7);g.strokeStyle='#a8efff';g.lineWidth=3;g.stroke();
  for(const c of s.loot)if(!c.used)disc(c.x*3.8,c.z*3.8,5,'#89ffaf');
  for(const a of s.actors)if(a.id&&a.hp>0)disc(a.x*3.8,a.z*3.8,5,'#ff9371');
  g.translate(s.p.x*3.8,s.p.z*3.8);g.rotate(s.yaw);
  g.fillStyle='white';g.beginPath();g.moveTo(0,-12);g.lineTo(8,9);g.lineTo(-8,9);g.fill();g.restore();
 }
 const held=k=>+keys.has(k),step=B.cfg.passo;
 function frame(now){
  const dt=Math.max(0,Math.min(.16,(now-last)/1000));last=now;
  if(run){
   acc+=dt;dirty=true;
   while(acc>=step&&!s.end){
    B.step(s,{x:x+held('KeyD')-held('KeyA'),z:z+held('KeyS')-held('KeyW'),turn:turn+.048*(held('ArrowRight')-held('ArrowLeft')),fire:tap||held('Space')||held('fire'),reload:held('KeyR')||held('reload')});
    keys.delete('reload');tap=false;turn=0;acc-=step;
   }
   if(s.end){
    if(s.end==='Vitória')try{localStorage.setItem('r7.medal.WEB-005-'+s.m,'1')}catch{}
    stop(s.end);
   }
  }
  if(dirty){
   draw(s,dt);map();
   $('#hud').textContent=s.alive+' vivos · '+Math.ceil(s.radius)+' m';
   $('#stats').textContent='Vida '+s.p.hp+' · Escudo '+s.p.armor;
   $('#reload').textContent=s.p.reload?'Recarga…':'Cargas '+s.p.ammo;
   $('#alert').classList.toggle('danger',run&&(s.outside||s.t-s.p.hurt<12));
   if(run)$('#status').textContent=s.air?'Pouso em '+Math.ceil(s.air/60)+' s':s.outside?'Volte ao círculo':s.lock?'Mira ativa':'';
   dirty=false;
  }
  requestAnimationFrame(frame);
 }
 onresize=()=>dirty=true;requestAnimationFrame(frame);
})().catch(e=>{document.querySelector('#rule').textContent='Erro ao abrir a ilha. Confira o WebGL.';console.error(e)});

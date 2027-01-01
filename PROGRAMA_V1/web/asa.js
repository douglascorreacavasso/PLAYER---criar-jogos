'use strict';
(()=>{
 const $=q=>document.querySelector(q),canvas=$('canvas'),g=canvas.getContext('2d'),B=Flight;
 const {width:W,height:H}=EstudoAsa,bg=new Image(),keys=new Set(),mode=$('select');
 const play=$('#play'),pulse=$('#pulse');
 let s,run=false,target=null,last=0,acc=0,pending=false,dirty=true,effects=[];
 bg.src='materials/asa.png';g.scale(2,2);
 const color=(a,b,x)=>{const m=g.createLinearGradient(-x,0,x,0);m.addColorStop(0,a);m.addColorStop(.38,b);m.addColorStop(1,a);return m};
 function shape(c,...points){
  g.beginPath();g.moveTo(points[0],points[1]);for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
  g.closePath();g.fillStyle=c;g.fill();g.lineWidth=.85;g.strokeStyle='#142735';g.stroke();
 }
 function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function ship(a,ally=false){
  g.save();g.translate(a.x,a.y);if(!ally)g.rotate(Math.PI);
  const scale=ally?1:a.boss?2.4:.68;
  g.scale(scale*(ally?1-Math.abs(a.bank||0)*.026:1),scale);
  const metal=color('#324953','#e7ecde',18),paint=ally?'#35bdda':a.boss?'#e59644':'#ed6446';
  g.shadowColor='#0009';g.shadowOffsetY=8;g.shadowBlur=8;
  shape(metal,-34,16,-9,-12,0,-38,9,-12,34,16,31,24,0,15,-31,24);
  g.shadowColor='transparent';g.shadowOffsetY=0;
  for(const f of [1,-1]){
   g.save();g.scale(f,1);
   shape(paint,7,-3,32,15,31,19,8,11);
   shape('#172f41',10,-6,17,-2,19,24,11,23);
   shape(metal,12,-12,16,-12,17,16,12,16);
   shape('#f1ae62',24,4,26,-11,29,8,29,17,24,14);
   const fire=ally?'#87efff':'#ffb575';
   shape(fire,11,24,18,24,14,Palco.motion?36+4*Math.sin(s.t*.5):34);
   if(a.boss){
    shape(metal,17,9,29,-10,41,-13,38,19,28,27);
    dot(31,6,7,'#172b3a');dot(31,6,4,'#ff974f');
   }
   g.restore();
  }
  shape(metal,-9,19,-8,-9,0,-37,8,-9,9,19,0,23);
  shape(paint,-6,13,-6,-7,0,-23,6,-7,6,13,0,18);
  shape('#102e42',-5,4,-4,-9,0,-15,4,-9,5,4,0,8);
  dot(0,-4,2.7,ally?'#baf8ff':'#ffda92');
  if(ally&&s.shield){g.strokeStyle='#9cebe0';g.lineWidth=2;g.beginPath();g.arc(0,0,43,0,7);g.stroke()}
  g.restore();
 }
 function draw(){
  const y=Palco.motion?s.t*1.18:0,n=Math.floor(y/H),dy=y%H;
  for(let i=0;i<=1;i++){
   g.save();g.translate(0,dy-H*i);if((n+i)%2){g.translate(0,H);g.scale(1,-1)}
   g.drawImage(bg,0,-.5,W,H+1);g.restore();
  }
  g.fillStyle='#08182744';g.fillRect(0,0,W,H);
  if(!s.t)for(let i=0;i<5;i++)ship({x:58+91*i,y:128+Math.abs(i-2)*29});
  for(const c of s.loot){
   dot(c.x,c.y,14,'#123d39');dot(c.x,c.y,11,'#90edbc');g.fillStyle='#154a37';g.fillRect(c.x-7,c.y-2,14,4);g.fillRect(c.x-2,c.y-7,4,14);
  }
  for(const a of s.foes)ship(a);
  if(s.hp>0)ship(s,true);
  for(const b of s.shots){
   if(b.bad){dot(b.x,b.y,8,'#561b23');dot(b.x,b.y,6,'#f68841');dot(b.x,b.y,3.6,'#fff4b4')}
   else{g.fillStyle='#239ecc';g.fillRect(b.x-3,b.y-9,6,19);g.fillStyle='#e4feff';g.fillRect(b.x-1.5,b.y-8,3,14)}
  }
  const boss=s.foes.find(a=>a.boss);
  if(boss){g.fillStyle='#20222f';g.fillRect(40,20,400,10);g.fillStyle='#ffab72';g.fillRect(40,20,4*boss.hp,10)}
  effects=effects.filter(v=>s.t-v.t<25);
  if(Palco.motion)for(const v of effects){
   const phase=(s.t-v.t)/25;
   for(const p of feedbackBurst({phase,load:.25,reduced:0,radius:50}).points){
    g.globalAlpha=p.alpha;dot(v.x+p.x,v.y+p.y,4,'#ffcf84');
   }
  }
  g.globalAlpha=1;
  $('#hp').textContent='Casco '+s.hp+'/'+s.max;
  $('#wave').textContent=s.wave===4?'Fortaleza':'Onda '+Math.max(s.wave,1)+'/3';
  $('#points').textContent=s.points+' pts';
  pulse.textContent=s.cool?'Pulso · '+Math.ceil(s.cool/60)+' s':'Pulso';pulse.disabled=!run||!!s.cool;
  $('#status').textContent=s.m===1?'Resgates '+s.saved+'/3':s.shield?'Escudo ativo':'Recorde · '+record();
 }
 function record(){
  try{const key='asa.best.'+s.m,best=Math.max(+localStorage.getItem(key)||0,s.points);if(s.end)localStorage.setItem(key,best);return best}catch{return s.points}
 }
 function halt(msg){
  run=false;pending=false;keys.clear();target=null;dirty=true;
  $('#banner').hidden=!msg;$('#banner').textContent=msg;
  play.dataset.plIcon='▶';play.textContent=s.end?'Repetir':s.t?'Continuar':'Decolar';
 }
 function load(){
  const m=+location.hash.split('/')[1];s=B.start([1,2].includes(m)?m:0);effects=[];mode.value=s.m;
  $('#rule').textContent=B.rules[s.m];$('#campaign').href='campanhas.html#WEB-004/'+s.m;halt('');
 }
 B.modes.forEach((m,i)=>mode.add(new Option(m,i)));mode.onchange=()=>location.hash='WEB-004/'+mode.value;
 onhashchange=load;load();
 function pause(){if(run)halt('Voo pausado')}
 window.onblur=pause;$('.pl-options').addEventListener('click',pause);
 play.disabled=true;
 bg.decode().then(()=>{play.disabled=false;requestAnimationFrame(frame)}).catch(()=>halt('Imagem indisponível. Reabra a biblioteca.'));
 play.onclick=()=>{
  if(run){pause();return}
  if(s.end)load();run=true;last=performance.now();acc=0;$('#banner').hidden=true;play.dataset.plIcon='Ⅱ';play.textContent='Pausar';play.blur();
 };
 pulse.onclick=()=>{pending=true;pulse.blur()};
 onkeydown=e=>{
  if(e.code==='Escape')pause();if(!run||e.target===mode)return;
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  if(e.code==='Space'&&!e.repeat)pending=true;keys.add(e.code);
 };
 onkeyup=e=>keys.delete(e.code);
 canvas.onpointerdown=e=>{if(run){canvas.setPointerCapture(e.pointerId);canvas.onpointermove(e)}};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){const r=canvas.getBoundingClientRect();target=[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height-36]}};
 canvas.onlostpointercapture=()=>target=null;
 function frame(now){
  if(run){
   acc+=Math.min(.15,(now-last)/1000);dirty=true;
   while(acc>=1/60&&!s.end){
    const held=(a,b)=>+(keys.has(a)||keys.has(b));
    const x=target?(target[0]-s.x)/5:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
    const y=target?(target[1]-s.y)/5:held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
    B.step(s,{x,y,pulse:pending});pending=false;acc-=1/60;
    for(const v of s.events)effects.push({...v,t:s.t});
   }
   if(s.end){
    record();if(s.end==='Rota liberada')try{localStorage.setItem('r7.medal.WEB-004-'+s.m,'1')}catch{}
    halt(s.end+' · '+s.points+' pts');
   }
  }
  if(dirty){draw();dirty=false}
  last=now;requestAnimationFrame(frame);
 }
})();

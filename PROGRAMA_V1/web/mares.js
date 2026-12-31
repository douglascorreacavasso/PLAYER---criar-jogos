'use strict';
(()=>{
const $=q=>document.querySelector(q),canvas=$('canvas'),c=canvas.getContext('2d'),pi=Math.PI,tau=pi*2;
const keys=new Set(),select=$('select'),modes=[...document.querySelectorAll('nav button')];
let sky,preview,s,k,m,chapter,play,ref,target,pulse,last=0,bank=0,stars,material,record;
const tasks=['Destrua o núcleo em 60 s. Alinhe a nave para acertar os disparos automáticos.','Recolha seis cápsulas verdes em 60 s. A nave está sem armas.','Sobreviva por 30 s e faça 30 rasantes antes de 60 s. Cada projétil conta uma vez.'];
const endings=['O núcleo silencia.','Os seis tripulantes desembarcam.','Os registros do voo revelam uma rota segura.'];
function clear(){target=null;keys.clear();pulse=false}
const skies=new Map();
function atmosphere(random){
 const layer=document.createElement('canvas');layer.width=960;layer.height=1080;
 const g=layer.getContext('2d');g.scale(1.5,1.5);
 const field=Float32Array.from({length:65536},()=>random());
 function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
  const f=u*u*(3-2*u),h=v*v*(3-2*v),q=(i,j)=>field[(i&255)+((j&255)<<8)];
  return (q(a,b)*(1-f)+q(a+1,b)*f)*(1-h)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*h;
 }
 function cloud(x,y){
  let val=0;
  for(let i=1;i<=32;i*=2)val+=(noise(x*i,y*i)-.5)/i**.74;
  return val;
 }
 const rgb=chapter[6].slice(1).match(/../g).map(s=>parseInt(s,16));
 const im=g.createImageData(960,1080);
 for(let y=0;y<1080;y+=2)for(let x=0;x<960;x+=2){
  const u=x/960,v=y/1080;
  const a=cloud(3*u,3*v),b=cloud(5*u+a*1.5,5*v+a);
  const dust=Math.max(0,.45+b)*Math.exp(-7*(u+v*.76-.82+a*.3)**2);
  const val=.037+.24*dust;
  for(const offset of [0,1,960,961]){
   const j=(y*960+x+offset)*4;
   im.data[j]=rgb[0]*val+5;im.data[j+1]=rgb[1]*val+8;im.data[j+2]=rgb[2]*val+18;im.data[j+3]=255;
  }
 }
 g.putImageData(im,0,0);
 // A grazing light reveals the cloud layers along the limb.
 const radius=490,cx=180+k*39,cy=1030;
 const rim=g.createRadialGradient(cx,cy,450,cx,cy,566);
 rim.addColorStop(0,chapter[6]);rim.addColorStop(.34,chapter[6]+'80');rim.addColorStop(.49,chapter[6]+'26');rim.addColorStop(1,'transparent');
 g.fillStyle=rim;g.fillRect(0,400,640,320);
 const land=g.getImageData(0,780,960,300);
 for(let j=0;j<300;j++)for(let i=0;i<960;i++){
  const u=(i/1.5-cx)/radius,v=(520+j/1.5-cy)/radius;
  const r=Math.hypot(u,v);if(r>=1)continue;
  const z=Math.sqrt(1-r*r),a=cloud(9*u,13*z),b=cloud(21*u+a,13*z+2*a);
  const lum=(.22+Math.max(0,a+.65*b))*Math.exp(-5*z)+.6*Math.exp(-29*z);
  const idx=4*(j*960+i);
  for(let c=0;c<3;c++)land.data[idx+c]=[5,10,25][c]+rgb[c]*lum;
 }
 g.putImageData(land,0,780);
 g.beginPath();g.arc(cx,cy,radius,0,2*Math.PI);g.strokeStyle=chapter[6]+'cf';g.lineWidth=1.3;g.stroke();
 return layer;
}
function reset(){
 clear();play=false;bank=0;
 const match=/^#03\.0([1-8])\/([012])$/.exec(location.hash);
 k=match?+match[1]-1:0;m=match?+match[2]:0;
 ref='03.0'+(k+1);chapter=Tide.chapters[k];s=Tide.create(k,m);select.value=k;
 preview=Tide.create(k,m);
 for(let i=0;i<156;i++)preview.step();
 modes.forEach((b,i)=>b.classList.toggle('on',i===m));
 document.body.style.setProperty('--c',chapter[6]);
 $('h1').textContent=chapter[m];$('#story').textContent=chapter[3];
 $('#campaign').href='campanhas.html#'+ref+'/'+m;
 $('#task').textContent=tasks[m];$('#rule').textContent=chapter[5];
 const profile=PILARES[ref+'-'+m];
 let seed=profile.seed;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 stars=Array.from({length:280},()=>[640*random(),720*random(),random()**3*1.55+.3]);
 if(!skies.has(k)){
  if(skies.size>=2)skies.delete(skies.keys().next().value);
  skies.set(k,atmosphere(random));
 }
 sky=skies.get(k);
 material=new Image();material.src='materials/m'+profile.material+'.webp';
 record='r7.mare.'+ref+'-'+m;
 sync();
}
function sync(){
 $('#play').textContent=s.end?'Outra vez':play?'Pausar':s.tick?'Continuar':'Iniciar';
 $('#pulse').disabled=!play||s.charge<100;
 $('#pulse').textContent='Pulso '+s.charge+'%';
 let best='';try{best=localStorage.getItem(record)}catch{}
 $('#status').textContent=(s.end==='vitória'?'Vitória em '+s.time.toFixed(1)+' s':s.end==='tempo'?'Tempo esgotado':s.end?'Nave perdida':play?'Em voo':s.tick?'Pausa':'Pronto para partir')+(best?'　·　Recorde '+best+' s':'');
}
function toggle(){if(s.end)reset();play=!play;clear();sync()}
function finish(){
 dirty=true;
 play=false;clear();
 if(s.end==='vitória'){
  $('#story').textContent=endings[m]+' '+chapter[4];
  try{
   localStorage.setItem(record,Math.min(Number(localStorage.getItem(record))||60,s.time).toFixed(2));
   localStorage.setItem('r7.medal.'+ref+'-'+m,1);
  }catch{}
 }
 sync();
}
function circle(x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function ring(x,y,r,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
}
function polygon(n,r,a,b,color){
 c.beginPath();for(let i=0;i<2*n;i++){
  const t=pi*i/n+a,v=i%2?b:r;c.lineTo(Math.cos(t)*v,Math.sin(t)*v);
 }
 c.closePath();c.fillStyle=color;c.fill();
}
function glow(x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');circle(x,y,r,g);
}
function boss(x,y,t){
 c.save();c.translate(x,y);glow(0,0,150,chapter[6]+'45');
 c.rotate(t*.32);c.setLineDash([2,6]);ring(0,0,80,chapter[7]+'ac',5);c.setLineDash([]);
 ring(0,0,74,chapter[6]+'88');ring(0,0,55,chapter[6]);
 const n=[12,2,5,4,8,6,3,7][k];
 for(let i=0;i<n;i++){
  c.rotate(tau/n);c.save();c.translate(52+5*Math.cos(2*t),0);
  c.scale(1,n>7?.7:1.2);c.rotate(.2*Math.sin(2*t)+k*.14);
  const g=c.createLinearGradient(0,-16,0,16);g.addColorStop(0,chapter[7]);g.addColorStop(.45,'#39446a');g.addColorStop(.48,'#f1ffff');g.addColorStop(.65,chapter[6]);g.addColorStop(1,'#192343');
  c.beginPath();c.moveTo(-24,0);c.lineTo(6,-15);c.lineTo(38,0);c.lineTo(8,16);c.closePath();c.fillStyle=g;c.fill();
  circle(5,0,6,'#0a1231');circle(5,0,3,chapter[7]);c.restore();
 }
 c.rotate(-t);circle(0,0,43,'#08122d');polygon(8,42,0,34,chapter[6]);polygon(8,37,0,29,'#182241');
 ring(0,0,23,chapter[7],2);glow(0,0,32,chapter[6]);polygon(4,19,0,8,'white');
 c.restore();
 if(k===1)for(const sign of [-1,1]){circle(x+sign*86,y,12,'#171537');ring(x+sign*86,y,10,chapter[sign>0?7:6],3)}
}
function ship(){
 c.save();c.translate(s.x,s.y);
 if(s.pulse)ring(0,0,18*(32-s.pulse),'#c0fffd88',4);
 if(s.immune)ring(0,0,27,'#87f7ff',2);
 glow(0,10,32,'#42cfffaa');
 for(const a of [-1,1]){
  c.save();c.scale(a,1);
  c.fillStyle='#74d8ff';c.beginPath();c.moveTo(4,-12);c.lineTo(21,14);c.lineTo(4,9);c.fill();
  c.fillStyle='#34468d';c.beginPath();c.moveTo(5,-4);c.lineTo(17,12);c.lineTo(7,7);c.fill();
  c.fillStyle='#8dffff';c.fillRect(6,10,3,10+4*Math.sin(s.time*52));c.restore();
 }
 polygon(4,16,0,8,'#ffc275');circle(0,0,7,'#081330');circle(0,0,4,'white');c.restore();
}
function draw(){
 const t=s.time;
 c.setTransform(1.5,0,0,1.5,0,0);c.fillStyle='#060c21';c.fillRect(0,0,640,720);
 c.drawImage(sky,0,0,640,720);
 if(material.naturalWidth){c.globalAlpha=.034;c.drawImage(material,0,0,640,720);c.globalAlpha=1}
 glow(120,350,490,chapter[6]+'25');glow(640,540,420,chapter[7]+'20');
 for(const [x,y,r] of stars)circle(x,(y+t*r*14)%720,r,'#dbeeff85');
 for(const [x,y,r] of stars)if(r>1.7){
  const h=(y+t*r*14)%720;glow(x,h,10,chapter[6]+'85');
  c.fillStyle='#d3e8ff96';c.fillRect(x-4,h,8,.7);c.fillRect(x,h-6,.7,12);
 }
 for(const b of s.beams){
  c.fillStyle=b.age<60?'#ff73552e':'#ff7c39ad';c.fillRect(b.x-23,0,46,720);
  c.fillStyle=b.age<60?'#ff8866':'#fff4cc';const w=b.age<60?2:30;c.fillRect(b.x-w/2,0,w,720);
 }
 for(const b of s.lasers){c.fillStyle='#8bffff';c.fillRect(b.x-2,b.y,4,21)}
 const view=s.tick?s:preview;
 boss(view.bx,view.by,view.time);
 if(!s.tick&&!play)for(const b of preview.shots)bullet(b);
 ship();
 for(const b of s.shots)bullet(b);
 if(s.pod){
  const {x,y}=s.pod;glow(x,y,36,'#41ff91');ring(x,y,19,'#7affbc',2);c.fillStyle='white';c.fillRect(x-2,y-10,4,20);c.fillRect(x-10,y-2,20,4);
 }
 c.fillStyle='#080e23e0';c.fillRect(0,0,640,39);
 c.fillStyle=chapter[6];c.fillRect(0,37,640*[s.hp/120,s.saved/6,Math.min(1,s.graze/30)][m],3);
 c.font='bold 18px system-ui';c.fillStyle='white';c.fillText('VIDA  '+s.life,18,26);
 c.textAlign='center';c.fillText(['NÚCLEO  '+Math.ceil(s.hp/1.2)+'%','RESGATE  '+s.saved+'/6','RASANTES  '+s.graze+'/30'][m],320,26);
 c.textAlign='right';c.fillText(Math.ceil(60-t)+' s',620,26);c.textAlign='left';
 if(!play){
  c.fillStyle='#060b20dc';c.fillRect(0,300,640,112);c.textAlign='center';c.fillStyle='white';c.font='34px Georgia';
  c.fillText(s.end==='vitória'?'Rota concluída':s.end==='tempo'?'Tempo esgotado':s.end?'Nave perdida':s.tick?'Pausa':chapter[m],320,350);
  c.font='18px system-ui';c.fillStyle=chapter[6];c.fillText(s.end?'Toque para repetir':s.tick?'Toque para continuar':'Toque para pilotar',320,384);c.textAlign='left';
 }
}
function bullet(b){
 const col=chapter[6+b.type%2];
 if(b.age){
  c.lineWidth=b.r*.95;c.strokeStyle=col+'80';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-b.dx*3.8,b.y-b.dy*3.8);c.stroke();
 }
 circle(b.x,b.y,b.r+1.6,'#080922');
 glow(b.x,b.y,b.r*2.2,col+'99');
 if(b.type===2){
  c.save();c.translate(b.x,b.y);polygon(5,b.r+2,s.time*2,5,col);c.restore();
 }else circle(b.x,b.y,b.r,col);
 circle(b.x,b.y,b.r*.56,'#fff8f0');
 circle(b.x-b.r*.35,b.y-b.r*.35,b.r*.26,'white');
}
function frame(now){
 const delta=Math.min(100,now-last);last=now;
 if(play){
  bank+=delta;
  while(bank>=1000/60&&play){
   const dx=target?(target.x-s.x)/4.7:+(keys.has('ArrowRight')||keys.has('KeyD'))-(keys.has('ArrowLeft')||keys.has('KeyA'));
   const dy=target?(target.y-s.y)/4.7:+(keys.has('ArrowDown')||keys.has('KeyS'))-(keys.has('ArrowUp')||keys.has('KeyW'));
   const charge=s.charge;
   s.step(dx,dy,pulse,keys.has('ShiftLeft')||keys.has('ShiftRight'));pulse=false;
   bank-=1000/60;if(s.end)finish();else if(charge!==s.charge)sync();
  }
 }
 if(play||dirty){draw();dirty=false}
 requestAnimationFrame(frame);
}
let dirty=true;
function load(){reset();dirty=true;material.onload=()=>dirty=true}
function point(e){const b=canvas.getBoundingClientRect();target={x:(e.clientX-b.left)*640/b.width,y:(e.clientY-b.top)*720/b.height-(e.pointerType==='touch'?36:0)}}
canvas.onpointerdown=e=>{if(!play)toggle();canvas.setPointerCapture(e.pointerId);point(e)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
canvas.onlostpointercapture=()=>target=null;
window.onkeydown=e=>{
 if(e.target===select&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyP'].includes(e.code))e.preventDefault();
 if(e.code==='Space'&&!e.repeat)pulse=true;
 if(e.code==='KeyP'&&!e.repeat){toggle();dirty=true}
 keys.add(e.code);
};
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{if(play){toggle();dirty=true}};
$('#play').onclick=()=>{toggle();dirty=true};
$('#reset').onclick=load;$('#pulse').onclick=()=>pulse=true;
Tide.chapters.forEach((r,i)=>select.add(new Option('03.0'+(i+1)+'　'+r[0],i)));
select.onchange=()=>{location.hash='03.0'+(+select.value+1)+'/'+m;select.blur()};
modes.forEach((b,i)=>b.onclick=()=>location.hash=ref+'/'+i);
window.onhashchange=load;load();requestAnimationFrame(frame);
})();

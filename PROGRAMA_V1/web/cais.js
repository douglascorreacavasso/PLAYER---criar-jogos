'use strict';
(async()=>{
 const $=s=>document.querySelector(s),B=Cais,go=$('#go'),body=document.body;
 const keys=new Set(),tap=new Set(),fx=$('#fx'),ctx=fx.getContext('2d');
 let s,run=false,x=0,z=0,acc=0,clock=0,last=0,impacts=[],effects=true;
 function toggle(id,fallback,apply){
  const b=$(id);let on=fallback;
  try{on=JSON.parse(localStorage.getItem('cais'+id))??fallback}catch{}
  function show(){b.setAttribute('aria-pressed',String(on));apply(on)}
  b.onclick=()=>{on=!on;show();try{localStorage.setItem('cais'+id,JSON.stringify(on))}catch{}};
  show();
 }
 toggle('#big',false,on=>body.classList.toggle('big',on));
 toggle('#motion',!matchMedia('(prefers-reduced-motion: reduce)').matches,on=>{
  effects=on;$('#motion').textContent=on?'Efeitos ✓':'Sem efeitos';impacts=[];
 });
 await Forja.ready;
 const draw=docks($('#arena'));
 function clear(){
  keys.clear();tap.clear();x=z=acc=0;
  document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'));
  $('#pad span').style.transform='';
 }
 function intro(title,story,label,menu=false){
  run=false;clear();body.classList.toggle('menu',menu);body.classList.toggle('paused',!menu);
  $('#intro').hidden=false;$('h1').textContent=title;$('#story').textContent=story;$('#go span').textContent=label;
  $('#restart').hidden=!!s.end;$('#restart').style.display=s.end?'none':'';
  $('#chapter').textContent=(s.i?'GINÁSIO  /  1 × 1':'PORTO  /  3 SETORES')+(menu?'':'   ·   '+B.modes[s.i][s.m]);
  $('#intro').scrollTop=0;
 }
 function load(){
  const [ref,m]=location.hash.slice(1).split('/'),i=ref===B.id(1)?1:0;
  s=B.start(i,+m===1?1:+m===2?2:0);impacts=[];clock=0;
  body.classList.toggle('gym',!!i);
  document.querySelectorAll('#zone button').forEach((b,j)=>{
   b.setAttribute('aria-pressed',String(i===j));b.onclick=()=>{if(i!==j)location.hash=B.id(j)+'/0'};
  });
  $('#mode').replaceChildren(...B.modes[i].map((name,j)=>{
   const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(s.m===j));
   b.onclick=()=>{location.hash=B.id(i)+'/'+j};return b;
  }));
  $('#campaign').href='campanhas.html#'+B.id(i)+'/'+s.m;
  $('#classic').href='cais_classico.html#'+B.id(i)+'/'+s.m;
  $('#enemy').textContent=i?'Desafiante':'Cobradores';$('#rule').textContent=B.rules[i][s.m];
  intro(B.zones[i][0],B.zones[i][1],'Iniciar luta',true);
  go.disabled=false;
 }
 onhashchange=load;load();
 function play(){
  if(s.end)load();clear();run=true;last=performance.now();body.classList.remove('menu','paused');$('#intro').hidden=true;go.blur();
 }
 go.onclick=play;$('#back').onclick=load;$('#restart').onclick=()=>{load();play()};
 function pause(){if(run)intro('Pausa',B.zones[s.i][0]+' · '+B.rules[s.i][s.m],'Continuar')}
 $('#pause').onclick=pause;window.onblur=()=>{pause();clear()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 const map={KeyJ:'hit',KeyK:'guard',Space:'heavy',ArrowRight:'KeyD',ArrowLeft:'KeyA',ArrowUp:'KeyW',ArrowDown:'KeyS'};
 function press(a){keys.add(a);tap.add(a);document.getElementById(a)?.classList.add('down')}
 function release(a){keys.delete(a);document.getElementById(a)?.classList.remove('down')}
 window.onkeydown=e=>{
  if(e.code==='Escape'&&!e.repeat){if(run)pause();else if(s.time&&!s.end)play();return}
  if(!run)return;
  if(map[e.code])e.preventDefault();if(!e.repeat)press(map[e.code]||e.code);
 };
 window.onkeyup=e=>release(map[e.code]||e.code);
 for(const name of ['guard','heavy','hit','pad']){
  const b=$('#'+name);
  function move(e){
   if(name!=='pad'||!b.hasPointerCapture(e.pointerId))return;
   const r=b.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=s.i?0:e.clientY-r.top-r.height/2;
   const d=Math.max(17,Math.hypot(dx,dz));x=dx/d;z=dz/d;
   $('#pad span').style.transform='translate('+x*15+'px,'+z*15+'px)';
  }
  b.onpointerdown=e=>{if(!run)return;e.preventDefault();b.setPointerCapture(e.pointerId);press(name);move(e)};
  b.onpointermove=move;
  b.onlostpointercapture=b.onpointercancel=()=>{release(name);if(name==='pad'){x=z=0;$('#pad span').style.transform=''}};
  b.onclick=e=>{if(!e.detail&&run)tap.add(name)};
 }
 function paint(project){
  const w=fx.clientWidth,h=fx.clientHeight;
  if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}
  ctx.clearRect(0,0,w,h);
  if(!effects)return;
  impacts=impacts.filter(v=>clock-v.start<.36);
  for(const v of impacts){
   const [X,Y]=project(v),u=(clock-v.start)/.36,r=Math.min(h*.13,85)*(v.strong?1:.74);
   ctx.save();ctx.translate(X,Y);ctx.scale(v.dir,1);ctx.globalAlpha=(1-u)**1.5;
   ctx.strokeStyle=v.blocked?'#a6e5ed':'#ffda99';ctx.lineWidth=3;
   if(v.blocked){
    for(const size of [.55,.75]){
     ctx.beginPath();ctx.arc(-r*.52,0,r*(size+u*.35),-.82,.82);ctx.stroke();
    }
   }
   for(let i=0;i<17;i++){
    const a=i*2.4,l=r*(.07+u*.94)*(.54+i%5*.21),len=r*(.12+.06*(i%4))*(1-u);
    ctx.save();ctx.translate(0,u*u*36);ctx.rotate(a);
    ctx.fillStyle=i%3===0?'#fff6dc':ctx.strokeStyle;
    ctx.beginPath();ctx.moveTo(l,0);ctx.lineTo(l+len*.7,1.7);ctx.lineTo(l+len,0);ctx.lineTo(l+len*.7,-1.7);ctx.fill();
    ctx.restore();
   }
   ctx.restore();
  }
 }
 function bar(id,fraction){$(id).style.width=100*Math.max(0,Math.min(1,fraction))+'%'}
 function frame(now){
  requestAnimationFrame(frame);
  if(!run)return;
  const dt=Math.max(0,Math.min(.16,(now-last)/1000));last=now;clock+=dt;acc+=dt;
  while(acc>=1/60&&!s.end){
   const held=a=>keys.has(a)||tap.has(a);
   B.step(s,{x:x+held('KeyD')-held('KeyA'),z:z+held('KeyS')-held('KeyW'),hit:held('hit'),guard:held('guard'),heavy:held('heavy')});
   if(effects)for(const c of s.contacts)impacts.push({...c,start:clock});
   tap.clear();acc-=1/60;
  }
  draw(s,dt,clock,paint);
  $('#msg').textContent=s.advance?'Avance para a direita →':s.flash;
  bar('#hp',s.p.hp/s.p.max);bar('#st',s.energy/100);
  bar('#hp2',s.foes.reduce((n,a)=>n+a.hp,0)/(s.i?s.foes[0].max:100+s.stage*17));
  $('#clock').textContent=s.i?s.wins+' — '+s.losses+'  ·  '+Math.ceil((2400-s.round)/60)+' s'+(s.m===1?'  ·  '+s.p.points+' × '+s.foes[0].points:''):'SETOR '+(s.stage+1)+'/3'+(s.m===1?' · '+Math.ceil((3300-s.time)/60)+' s':'');
  if(s.end){
   if(s.end==='Vitória')try{localStorage.setItem('r7.medal.'+B.id(s.i)+'-'+s.m,'1')}catch{}
   intro(s.end,B.zones[s.i][0]+' · '+(s.time/60).toFixed(1)+' s · '+(s.i?s.wins+' × '+s.losses+' em assaltos':'Setor '+(s.stage+1)+' de 3'),'Jogar de novo');
  }
 }
 requestAnimationFrame(frame);
})().catch(e=>{document.querySelector('#chapter').textContent='Falha ao abrir a arena. Verifique o WebGL e os arquivos locais.';console.error(e)});

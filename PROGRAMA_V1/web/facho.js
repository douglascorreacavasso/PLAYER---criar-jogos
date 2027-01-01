(()=>{
 const $=q=>document.querySelector(q),B=Beacon,m=+(location.hash.match(/WEB-012\/([012])$/)?.[1]||0);
 let s=B.start(m),pick=1,speed=1,paused=false,elapsed=0,last=0,speech=0,dirty=true,lastPortrait=-1000;
 const world=coast($('#sea'),s),portrait=valePortrait($('#face'),true);
 const buttons=s.sites.map((site,i)=>{
  const [x,y]=world.screen(site),b=document.createElement('button');
  b.style.left=x*100+'%';b.style.top=y*100+'%';
  if(m===2&&i===1)b.classList.add('upper');
  if(m===2&&i===2)b.classList.add('lower');b.onclick=()=>{pick=i;refresh()};
  $('#stage').append(b);return b;
 });
 B.modes.forEach(([name],i)=>$('select').add(new Option(name,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-012/'+e.target.value;location.reload()};
 const done=()=>['won','lost'].includes(s.state);
 function refresh(){
  dirty=true;
  const t=s.towers[pick];
  $('#site').textContent='Posto '+(pick+1)+(t?' · '+B.kinds[t.k][0]+' '+t.level:' · Construir');
  buttons.forEach((b,i)=>{
   const a=s.towers[i];
   b.setAttribute('aria-pressed',pick===i);b.setAttribute('aria-label','Posto '+(i+1)+(a?' '+B.kinds[a.k][0]:' livre'));
   b.classList.toggle('built',!!a);b.textContent=a?'':i+1;
  });
  world.refresh(s,pick,5);
  for(let k=0;k<5;k++){
   const b=$('#build'+k),cost=B.price(s,pick,k);
   b.hidden=!!t!==(k>=3);
   if(b.hidden)continue;
   b.disabled=cost>s.gold||done();
   b.innerHTML='<strong>'+(k<3?B.kinds[k][0]:k===3?'Melhorar':'Vender')+'</strong><span>'+(isFinite(cost)?(k===4?'+':'')+Math.abs(cost)+' ouro':'Máximo')+'</span><small>'+(k<3?B.kinds[k][5]:k===3?'Mais dano e alcance':'Recupera 70%')+'</small>';
   b.onpointerenter=()=>{if(k<3){world.refresh(s,pick,B.kinds[k][2]);dirty=true}};
   b.onpointerleave=()=>{world.refresh(s,pick,5);dirty=true};
   b.onclick=()=>{if(B.buy(s,pick,k))refresh()};
  }
  $('#go').disabled=done()||(!s.towers.some(Boolean)&&s.state==='ready'&&s.gold>=45);
  $('#go').textContent=done()?s.state==='won'?'Vitória':'Derrota':s.state==='ready'?'Iniciar onda '+(s.wave+1):paused?'Continuar':'Pausar';
  $('#speed').textContent=speed+'×';
  if($('#msg').textContent!==s.msg){speech=performance.now();$('#msg').textContent=s.msg}
  $('#wave').textContent='Onda '+s.wave+' / '+s.total;
  $('#hp').textContent='Luz '+s.life+' / 8';
  $('#gold').textContent=s.gold+' ouro';
  if(s.state==='won')try{localStorage.setItem('r7.medal.WEB-012-'+m,'1')}catch{}
 }
 $('#reset').onclick=()=>{s=B.start(m);pick=1;paused=false;speed=1;elapsed=0;refresh()};
 $('#zoom').onclick=()=>{
  const box=$('#viewport'),on=box.classList.toggle('zoom');
  $('#zoom').setAttribute('aria-pressed',on);$('#zoom').textContent=on?'Mapa':'Ampliar';
  const [x,y]=world.screen(s.sites[pick]);
  box.scrollTo(box.scrollWidth*x-box.clientWidth/2,box.scrollHeight*y-box.clientHeight/2);
  dirty=true;
 };
 $('#speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;refresh()};
 $('#go').onclick=()=>{if(s.state==='ready')B.launch(s);else paused=!paused;refresh()};
 $('#pulse').onclick=()=>{if(B.pulse(s))refresh()};
 document.onvisibilitychange=()=>{if(document.hidden&&s.state==='wave'){paused=true;refresh()}};
 window.onresize=()=>{dirty=true};
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(now){
  const dt=Math.min(.2,(now-last)/1000);last=now;
  const active=s.state==='wave'&&!paused,prev=s.gold+s.life*10000;
  if(active){
   elapsed+=dt*speed;
   while(elapsed>=B.step){B.tick(s);elapsed-=B.step}
   if(s.state!=='wave'||prev!==s.gold+s.life*10000)refresh();
  }
  $('#pulse').disabled=paused||!s.foes.length||s.flare>0||!active;
  const label=s.flare>0&&active?'Clarão · '+Math.ceil(s.flare)+' s':'Clarão';
  if($('#pulse').textContent!==label)$('#pulse').textContent=label;
  if(dirty||active)world.draw(s,active?dt*speed:0);
  if(dirty||now-lastPortrait>66){
   const t=(now-speech)/1000;
   portrait(m===1?1:0,still?0:now/1000,dt,(8-s.life)/10,s.state==='won'?1:.12,Math.min(1,t),still,s.msg,t);
   lastPortrait=now;
  }
  dirty=false;requestAnimationFrame(frame);
 }
 refresh();requestAnimationFrame(frame);
})();

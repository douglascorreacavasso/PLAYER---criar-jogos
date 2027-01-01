(()=>{
 const $=q=>document.querySelector(q),B=Fronts,g=Number(document.body.dataset.game);
 const [id,title,modes]=B.games[g],m=Number(location.hash.match(/\/([012])$/)?.[1]||0);
 let s=B.start(g,m),paused=g!==1,rate=1,last=0,speech=0,acc=0,stamp='',history=[],lastFace=-200,redraw=true;
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const actor=CastFronts[g===2&&m!==1?3:g];
 const draw=frontier($('#ground'),s),face=valePortrait($('#face'),g===0,actor);
 $('#identity').textContent=actor.name;
 modes.forEach((name,i)=>$('select').add(new Option(name,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash=id+'/'+e.target.value;location.reload()};
 const $new=(parent,name,fn)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=fn;$(parent).append(b);return b;
 };
 const labels=['Sentinela','Arqueira','Guarda'];
 function change(k,p){
  if(paused&&(k==='pulse'||k==='heal'))return;
  const old=g===1?structuredClone(s):null;
  if(!B.action(s,k,p))return;
  if(old)history.push(old);
  redraw=true;render();
 }
 const keys=g===0?['pulse','heal','north','south','home']:g===1?['wait','undo']:['train','watch','repair','farm','wood'];
 const controls={};
 for(const k of keys)controls[k]=$new('#actions','',()=>{
  if(k==='undo'){if(history.length){s=history.pop();render();redraw=true}return}
  if(k==='wait')return change('go',s.active.p);
  if(k==='north'||k==='south'){
   const z=k==='north'?4:10;
   return change('move',[s.units.some(u=>u.team&&u.role==='tower'&&u.z===z)?15:21,z]);
  }
  if(k==='home')return change('move',[3,4]);
  change(k);
 });
 const tiles=g===1?B.cells.map(p=>{
  const [x,z]=B.xy(p),b=$new('#stage','',()=>change('go',p));
  b.style.left=x/24*100+'%';b.style.top=z/14*100+'%';return b;
 }):[];
 if(g!==1)$('#stage').onclick=e=>{
  const r=$('#stage').getBoundingClientRect(),x=(e.clientX-r.left)*24/r.width,z=(e.clientY-r.top)*14/r.height;
  if(!g)change('move',[Math.max(2,Math.min(22,x)),z<7?4:10]);
  else change('order',Math.max(7,Math.min(20,x)));
 };
 function label(k,t,no=false){
  const b=controls[k];b.textContent=t;b.disabled=no||s.state!=='play'&&k!=='undo';
 }
 function render(){
  const done=s.state!=='play';
  const stats=!g?['Jade '+s.life[0],'Nível '+s.level,'Rubro '+s.life[1],Math.ceil(s.clock)+' s']:g===1?
   ['Turno '+Math.min(s.turn,s.limit)+' / '+s.limit,'Aliados '+s.units.filter(u=>!u.team&&u.hp).length,'Rivais '+s.units.filter(u=>u.team&&u.hp).length]:
   ['Onda '+s.wave+' / '+s.total,'Portão '+s.wall,'Trigo '+s.food,'Madeira '+s.wood];
  $('#stats').replaceChildren(...stats.map(t=>{const b=document.createElement('b');b.textContent=t;return b}));
  const status=done?s.state==='won'?'Vitória':'Derrota':!g?s.hero.hp?'Capitã · '+s.hero.hp+' de 78':'Retorno em '+Math.ceil(s.hero.respawn||6)+' s':g===1?labels[s.active.id]+' · '+s.active.hp+' de '+s.active.max:s.wave===s.total?'Última defesa':'Ataque em '+Math.ceil(s.next)+' s';
  $('#status').textContent=status;
  if($('#msg').textContent!==s.msg){speech=performance.now();$('#msg').textContent=s.msg}
  if(g===0){
   const a=s.hero;
   label('pulse',s.pulse>0?'Pulso · '+Math.ceil(s.pulse)+' s':'Pulso de jade',paused||s.pulse>0||!a.hp||!s.units.some(u=>u.team&&u.hp&&Math.hypot(u.x-a.x,u.z-a.z)<4.6));
   label('heal',s.heal>0?'Cura · '+Math.ceil(s.heal)+' s':'Curar +35',paused||s.heal>0||!a.hp||a.hp===a.max);
   for(const [k,z,name] of [['north',4,'Norte'],['south',10,'Sul']]){
    const open=!s.units.some(u=>u.team&&u.role==='tower'&&u.z===z);
    label(k,name+(open?' · Núcleo':' · Torre'),!a.hp);
   }
   label('home','Recuar',!a.hp);
  }else if(g===1){
   label('wait','Recuperar +4');label('undo','Desfazer',!history.length);
   const routes=done?{}:B.routes(s,s.active),targets=done?[]:B.targets(s,s.active);
   tiles.forEach((b,p)=>{
    const v=s.units.find(u=>u.hp&&u.p===p),move=routes[p]?.length<=4;
    b.disabled=done||!(v?v.team?targets.includes(v):!v.acted:move);
    b.className=v?v===s.active?'selected':v.team?'hostile':'friend':move?'reach':'';
    b.textContent=v?String(v.hp):'';
    b.setAttribute('aria-label','Área '+(p+1)+(v?' '+(v.team?'inimigo':labels[v.id])+' vida '+v.hp:s.rocks.includes(p)?' rochas':s.cover.includes(p)?' cobertura':' livre'));
   });
  }else{
   label('train','Guarda · 30 trigo + 8 madeira',s.food<30||s.wood<8||s.units.filter(u=>!u.team).length>=9);
   label('watch',s.watch?'Torre erguida':'Torre · 48 madeira',s.watch||s.wood<48);
   label('repair','Reparo · 22 madeira',s.wall>=100||s.wood<22);
   label('farm','Trigo · '+s.farm+'   +',s.farm===s.workers);
   label('wood','Lenha · '+(s.workers-s.farm)+'   +',!s.farm);
  }
  $('#run').textContent=paused?s.step?'Continuar':'Começar':'Pausar';$('#run').disabled=done;
  $('#speed').textContent=rate+'×';
  if(s.state==='won')try{localStorage.setItem('r7.medal.'+id+'-'+m,'1')}catch{}
 }
 $('#run').hidden=$('#speed').hidden=g===1;
 $('#run').onclick=()=>{paused=!paused;render()};
 $('#speed').onclick=()=>{rate=rate===1?2:rate===2?4:1;render()};
 $('#reset').onclick=()=>{s=B.start(g,m);rate=1;paused=g!==1;acc=0;history=[];redraw=true;render()};
 $('#zoom').onclick=()=>{
  const v=$('#viewport'),on=v.classList.toggle('zoom');
  $('#zoom').textContent=on?'Visão geral':'Ampliar';
  const a=g===0?s.hero:g===1?s.active:null;
  v.scrollTo(v.scrollWidth*(a?a.x/24:.5)-v.clientWidth/2,v.scrollHeight*(a?a.z/14:.5)-v.clientHeight/2);redraw=true;
 };
 document.onvisibilitychange=()=>{if(document.hidden&&g!==1){paused=true;render()}};
 window.onresize=()=>redraw=true;
 function frame(now){
  const dt=Math.min(.2,(now-last)/1000);last=now;
  const active=!paused&&s.state==='play';
  if(active){
   acc+=dt*rate;while(acc>=B.dt){B.tick(s);acc-=B.dt}
   const next=[s.state,s.wave,s.wall,s.food,s.wood,s.life,g===0&&s.units.some(u=>u.team&&u.hp&&Math.hypot(u.x-s.hero.x,u.z-s.hero.z)<4.6),s.hero?.hp,s.level,...[s.pulse,s.heal,s.next,s.clock,s.hero?.respawn].map(Math.ceil)].join('/');
   if(next!==stamp){render();stamp=next}
  }
  if(active||redraw)draw(s,active?dt*rate:0);
  if(redraw||now-lastFace>90){
   const t=(now-speech)/1000;
   face(actor.id,still?0:now/1000,dt,s.state==='lost'?.8:.08,s.state==='won'?1:.08,Math.min(1,t),still,s.msg,t);
   lastFace=now;
  }
  redraw=false;requestAnimationFrame(frame);
 }
 render();requestAnimationFrame(frame);
})();

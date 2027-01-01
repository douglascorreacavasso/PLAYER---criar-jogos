(()=>{
 const $=q=>document.querySelector(q),online=location.search==='?dupla';
 if(online)$('header a').remove();
 const {create,names,modes,safe,command,tick}=Boreal;
 let m=+(location.hash.match(/WEB-010\/([012])$/)?.[1]||0);
 let s=create(m),id=0,watch=0,token='',players=0,stamp='',error='',draw=borealStage($('canvas'),m);
 modes.forEach(([name],i)=>$('select').add(new Option(name,i,i===m,i===m)));
 function send(n){
  fetch('/action/'+n,{method:'POST',headers:{'X-Seat':token}}).then(r=>{if(!r.ok)error='Reconecte a sala.'}).catch(()=>error='Sem conexão.');
 }
 function reset(mode){
  if(online)return send(6+mode);
  if(mode!==m){location.hash='WEB-010/'+mode;location.reload();return}
  s=create(m);stamp='';
 }
 $('select').onchange=e=>reset(+e.target.value);
 $('#reset').onclick=()=>reset(m);
 $('#switch').onclick=()=>watch=1-watch;
 $('#pause').onclick=()=>{if(!online&&s.state==='live')s.state='paused'};
 if(online){
  $('#pause').hidden=true;
  const es=new EventSource('/events');
  es.onmessage=e=>{
   const d=JSON.parse(e.data);
   if(d.full){es.close();error='Sala cheia. Há duas pessoas conectadas.';return}
   if(token!==d.token){watch=id=d.id;token=d.token}
   s=d.state;players=d.players;error='';
   if(s.m!==m){m=s.m;$('select').value=m}
   $('select').disabled=$('#reset').disabled=!!id;
  };
  es.onerror=()=>error='Reconectando…';
 }
 function input(k){
  if(s.state!=='live'){
   if(k!==5)return;
   if(['won','lost'].includes(s.state))return reset(m);
   if(online)send(5);else s.state='live';
  }else if(online)send(k);else command(s,id,k);
 }
 function text(q,v){if($(q).textContent!==v)$(q).textContent=v}
 function ui(){
  const a=s.h[id],live=s.state==='live',end=['won','lost'].includes(s.state);
  if(stamp!==s.state){
   stamp=s.state;$('nav').replaceChildren();
   const labels=live?['1 · Oeste','2 · Centro','3 · Leste','J · Atacar','K · Curar']: [end?'Nova tentativa':s.state==='paused'?'Continuar':'Iniciar missão'];
   labels.forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=label;b.onclick=()=>input(live?i:5);$('nav').append(b);
   });
   if(s.state==='won')try{localStorage.setItem('r7.medal.WEB-010-'+m,'1')}catch{}
  }
  $('#pause').disabled=!live;
  const buttons=$('nav').children;
  if(live){
   for(let i=0;i<3;i++)buttons[i].classList.toggle('safe',safe(s)===i);
   buttons[3].disabled=!a.hp||a.cool>0;
   buttons[4].disabled=buttons[3].disabled||a.energy<2||s.h[0].hp+s.h[1].hp===200;
  }else buttons[0].disabled=online&&(players!==2||(end&&id===1));
  text('#warning',end?(s.state==='won'?'Vitória':'Derrota'):'Abrigo '+(safe(s)+1)+'  ·  '+((1-s.progress)*modes[m][3]).toFixed(1)+' s');
  text('#msg',error||(online&&players<2?'Aguardando a segunda pessoa…':s.msg));
  text('#who',(online?'Dupla':'Solo')+' · '+names[id]+'   /   Energia '+a.energy+'/4');
  text('#bag','Onda '+(s.wave+1)+' de '+(m===2?8:12));
  text('#portrait span',names[watch].toUpperCase());text('#switch','Ver '+names[1-watch]);
  document.querySelectorAll('progress').forEach((el,i)=>{
   el.max=i===2?modes[m][2]:100;el.value=i===2?s.boss:s.h[i].hp;
   if(el.previousElementSibling.textContent!==String(el.value))el.previousElementSibling.textContent=el.value;
  });
 }
 document.addEventListener('visibilitychange',()=>{if(!online&&document.hidden&&s.state==='live')s.state='paused'});
 onkeydown=e=>{
  if(e.repeat||$('dialog[open]')||e.target.tagName==='SELECT')return;
  const k=['1','2','3','j','k',' '].indexOf(e.key.toLowerCase());
  if(k>=0){e.preventDefault();if(k!==5||s.state!=='live')input(k)}
 };
 let t=0,acc=0,last=performance.now();
 function frame(now){
  const dt=Math.min(.25,(now-last)/1000);last=now;
  if(!$('dialog[open]')||online){
   acc+=dt;
   while(acc>=MemoriaVigilia.aplicacao.passo){
    if(!online)tick(s,1/60,true);
    acc-=MemoriaVigilia.aplicacao.passo;
   }
   if(s.state!=='paused')t+=dt;
   ui();draw(s,watch,Palco.motion?t:0,dt,!Palco.motion);
  }
  requestAnimationFrame(frame);
 }
 ui();requestAnimationFrame(frame);
})();

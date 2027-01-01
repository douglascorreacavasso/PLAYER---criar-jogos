(()=>{
 const $=q=>document.querySelector(q),m=+(location.hash.match(/WEB-009\/([012])$/)?.[1]||0);
 const {start,intent,move,modes,names,spells}=Amber;
 const draw=amberStage($('canvas'),m);
 let s=start(m),watch=0,time=0,phase=1,prev=performance.now(),acc=0;
 modes.forEach(([title],i)=>$('select').add(new Option(title,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-009/'+e.target.value;location.reload()};
 function inspect(i){watch=i;$('#portrait span').textContent=names[i].toUpperCase();$('#switch').textContent='Ver '+names[1-i]}
 function update(){
  const {weak,all,target,strike}=intent(s);
  const busy=phase<1;
  $('#warning').textContent=busy?'Ação em curso':s.status==='play'?'Alvo · '+(all?'Ambos':names[target])+' −'+strike+'   /   Fraqueza · '+spells[weak]:s.status==='won'?'Vitória':'Derrota';
  $('#bag').textContent='Turno '+(s.turn+1)+'　·　Energia '+s.mana+'/6';
  $('#msg').textContent=s.msg;
  document.querySelectorAll('progress').forEach((el,i)=>{
   el.max=i===2?modes[m][3]:90;el.value=i===2?s.boss:s.hp[i];el.previousElementSibling.textContent=el.value;
  });
  $('#who').textContent=s.status==='play'?names[s.actor]+'  ›  Escolha uma ação':modes[m][0];
  const labels=s.status==='play'?['Corte +1',spells[s.actor]+' −2','Barreira +2','Cura −2']:['Jogar de novo','Outra missão'];
  $('nav').replaceChildren();
  labels.forEach((l,i)=>{
   const b=document.createElement('button');b.textContent=(i+1)+' · '+l;
   b.disabled=busy||(s.status==='play'&&s.mana<2&&(i===1||i===3));
   b.onclick=()=>{
    if(s.status!=='play'){
     if(i){location.hash='WEB-009/'+(m+1)%3;location.reload()}else reset();
    }else if(move(s,i)){
     phase=Palco.motion?0:1;inspect(phase===1?s.actor:s.last.a);
     if(s.status==='won')try{localStorage.setItem('r7.medal.WEB-009-'+m,'1')}catch{}
     update();
    }
   };
   $('nav').append(b);
  });
 }
 function reset(){s=start(m);phase=1;inspect(0);update()}
 $('#reset').onclick=reset;$('#switch').onclick=()=>inspect(1-watch);
 onkeydown=e=>{if(!e.repeat&&!$('dialog[open]')&&/^[1234]$/.test(e.key))$('nav').children[+e.key-1]?.click()};
 const step=MemoriaOrla.aplicacao.passo;
 function frame(now){
  const dt=Math.min(.16,(now-prev)/1000);prev=now;
  if(!$('dialog[open]')&&!document.hidden){
   const busy=phase<1;acc+=dt;
   if(!Palco.motion&&busy)phase=1;
   while(acc>=step){
    time+=step;phase=Math.min(1,phase+step/1.35);acc-=step;
   }
   if(busy&&phase>=.56&&phase<.86&&s.last.hit.some(Boolean))inspect(s.last.hit[0]?0:1);
   if(busy&&phase===1){inspect(s.actor);update()}
   draw(s,watch,Palco.motion?time:0,phase,dt,!Palco.motion);
  }
  requestAnimationFrame(frame);
 }
 reset();requestAnimationFrame(frame);
})();

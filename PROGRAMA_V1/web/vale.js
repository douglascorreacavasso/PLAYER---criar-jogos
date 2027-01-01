(()=>{
 const $=q=>document.querySelector(q),{names,modes,start,move,reach,forest}=Valley;
 const draw=valePortrait($('canvas'));
 let m=+(location.hash.match(/WEB-051\/([012])$/)?.[1]||0),s=start(m),history=[],since=0,last=0,damage=0;
 const motionEnabled=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const world=panorama(false,m);
 let speech=performance.now();
 $('#larger').onclick=e=>e.currentTarget.setAttribute('aria-pressed',document.body.classList.toggle('large'));
 $('#back').onclick=()=>{world.close();$('#msg').textContent=s.msg};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#back').click()});
 modes.forEach(([name],i)=>$('select').add(new Option(name,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-051/'+e.target.value;location.reload()};
 function render(){
  speech=performance.now();world.close();
  const h=s.h[s.active],live=s.status==='play',legal=live?reach(s,h.p,2):[];
  $('#map').replaceChildren();
  for(let p=0;p<30;p++){
   const b=document.createElement('button'),i=s.h.findIndex(x=>x.p===p&&x.hp),e=s.e.find(x=>x.hp&&x.p===p),block=modes[m][2].includes(p);
   const name=i>=0?names[i]:e?'Invasor':block?'Rocha':forest.includes(p)?'Floresta':'Campo';
   const hp=i>=0?s.h[i].hp:e?.hp;
   b.className=[legal.includes(p)?'legal':'',p===h.p?'focus':'',e?'enemy':'',block?'block':''].join(' ');
   b.setAttribute('aria-label',String.fromCharCode(65+p%6)+(1+Math.floor(p/6))+' '+name+(hp?' vida '+hp:''));
   b.innerHTML=(hp?'<em>'+hp+'</em>':'');
   b.onclick=()=>{
    world.open(p,s);
    const go=$('#go'),can=legal.includes(p);
    go.disabled=!can;
    go.textContent=can?(p===h.p?'Manter posição':'Avançar aqui'):block?'Rocha':e?'Invasor':'Fora de alcance';
    $('#msg').textContent=block?'Rocha intransponível. Contorne pelo campo.':forest.includes(p)?'Trilha entre pinheiros. A cobertura reduz o dano.':can?'Ataque automático se houver um invasor ao alcance.':name+' · Selecione uma área demarcada para agir.';
    go.onclick=()=>play(p);$('#back').focus({preventScroll:true});
   };$('#map').append(b);
  }
  $('#round').textContent=live?'RODADA '+s.round+' / '+modes[m][4]:s.status==='won'?'VITÓRIA':'DERROTA';
  $('#team').textContent='Mira ♥ '+s.h[0].hp+'　Dário ♥ '+s.h[1].hp;
  $('#msg').textContent=s.msg;
  $('#bio strong').textContent=names[s.active];$('#bio small').textContent=s.active?'GUARDA · ALCANCE 1':'BATEDORA · ALCANCE 2';
  $('#undo').disabled=!history.length;$('#stay').disabled=!live;
  if(s.status==='won')try{localStorage.setItem('r7.medal.WEB-051-'+m,'1')}catch{}
 }
 function play(p){

  const old=structuredClone(s);
  if(!move(s,p))return;
  history.push(old);since=performance.now();damage=+(s.h.some((x,i)=>x.hp<old.h[i].hp));render();world.open(p,old);world.act(s);
 }
 $('#reset').onclick=()=>{s=start(m);history=[];damage=0;render()};
 $('#undo').onclick=()=>{if(history.length){s=history.pop();damage=0;render()}};
 $('#stay').onclick=()=>play(s.h[s.active].p);
 function frame(now){
  world.frame(now,s,motionEnabled());
  const motion=motionEnabled(),phase=motion?Math.max(0,Math.min(1,(now-since)/1150)):1;
  const effort=Math.sin(phase*Math.PI)**2;
  draw(s.active,motion?now/1000:0,(now-last)/1000,Math.min(1,effort*(damage?.98:.35)+(s.status==='lost'?.65:0)),s.status==='won'?1:!damage?effort*.62:0,phase,!motionEnabled(),s.msg,(now-speech)/1000);
  last=now;requestAnimationFrame(frame);
 }
 render();requestAnimationFrame(frame);
})();

(()=>{
 const $=q=>document.querySelector(q),{names,modes,start,move,reach,forest}=Valley;
 const draw=valePortrait($('canvas'));
 let m=+(location.hash.match(/WEB-051\/([012])$/)?.[1]||0),s=start(m),history=[],since=0,last=0,damage=0;
 const shape=body=>'<svg viewBox="0 0 80 76" aria-hidden="true">'+body+'</svg>';
 const pine='<path d="M13 62V30" stroke="#754b32" stroke-width="5"/><path d="M13 8L2 32H7L0 46H6L0 56H27L20 43H25L18 29H23Z" fill="#183e38" stroke="#93af7d"/>';
 const rock=shape('<path fill="#8c9290" d="M5 55L18 21 42 10 66 26 75 59 42 66Z"/><path d="M18 21L42 10 35 32 5 55Z" fill="#c1c3b4"/><path d="M35 32L66 26 75 59 42 66Z" fill="#555f62"/>');
 function unit(i,enemy){
  const cloth=enemy?'#b54d35':i?'#3e6497':'#128875';
  return '<ellipse cx="40" cy="64" rx="29" ry="7" fill="#122228"/><path fill="'+cloth+'" stroke="#ffd991" stroke-width="2" d="M16 57Q18 30 40 29Q62 30 64 57L40 65Z"/><path d="M29 18H51V34L40 42 29 34Z" fill="#272129"/><path d="M25 27Q25 5 40 5T55 27L44 24 40 37 36 24Z" fill="#c2cacc" stroke="#4b5156"/><path d="M40 5V23M25 26H55" stroke="#ffe099" stroke-width="3"/><path d="M49 53L71 15 71 27 53 55Z" fill="#f1edd5"/><path d="M46 44L62 55" stroke="#eabd6b" stroke-width="4"/><path d="M12 35L25 31 38 35Q38 54 25 61Q12 54 12 35Z" fill="'+cloth+'" stroke="#ffc975" stroke-width="2"/><path d="M25 36V55M18 42H32" stroke="#fff1c6" stroke-width="2"/>';
 }
 modes.forEach(([name],i)=>$('select').add(new Option(name,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-051/'+e.target.value;location.reload()};
 function render(){
  const h=s.h[s.active],live=s.status==='play',legal=live?reach(s,h.p,2):[];
  $('#map').replaceChildren();
  for(let p=0;p<30;p++){
   const b=document.createElement('button'),i=s.h.findIndex(x=>x.p===p&&x.hp),e=s.e.find(x=>x.hp&&x.p===p),block=modes[m][2].includes(p);
   const name=i>=0?names[i]:e?'Invasor':block?'Rocha':forest.includes(p)?'Floresta':'Campo';
   const hp=i>=0?s.h[i].hp:e?.hp;
   b.className=[legal.includes(p)?'legal':'',p===h.p?'focus':'',e?'enemy':'',block?'block':''].join(' ');
   b.setAttribute('aria-label',String.fromCharCode(65+p%6)+(1+Math.floor(p/6))+' '+name+(hp?' vida '+hp:''));
   b.innerHTML=block?rock:shape((forest.includes(p)?pine:'')+(i>=0||e?unit(i,!!e):''))+(hp?'<em>'+hp+'</em>':'');
   b.disabled=!legal.includes(p);b.onclick=()=>play(p);$('#map').append(b);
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
  history.push(old);since=performance.now();damage=+(s.h.some((x,i)=>x.hp<old.h[i].hp));render();
 }
 $('#reset').onclick=()=>{s=start(m);history=[];damage=0;render()};
 $('#undo').onclick=()=>{if(history.length){s=history.pop();damage=0;render()}};
 $('#stay').onclick=()=>play(s.h[s.active].p);
 function frame(now){
  const motion=Palco.motion,phase=motion?Math.max(0,Math.min(1,(now-since)/1150)):1;
  const effort=Math.sin(phase*Math.PI)**2;
  draw(s.active,motion?now/1000:0,(now-last)/1000,Math.min(1,effort*(damage?.98:.35)+(s.status==='lost'?.65:0)),s.status==='won'?1:!damage?effort*.62:0,phase,!motion);
  last=now;requestAnimationFrame(frame);
 }
 render();requestAnimationFrame(frame);
})();

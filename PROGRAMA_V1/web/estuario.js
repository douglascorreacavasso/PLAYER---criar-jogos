(()=>{
 const $=q=>document.querySelector(q),{modes,start,legal,label,act,count,ids,near}=Delta;
 const draw=valePortrait($('canvas'),true),m=+(location.hash.match(/WEB-011\/([012])$/)?.[1]||0);
 let s=start(m),picked=14,history=[],since=-3000,alarm=false,captain=m%2;
 const lands=['Enseada','Pomar','Mina','Fortim'],bonus=['Travessia · 3 comida','+1 comida por turno','+1 moeda por turno','+1 guarda a cada 3 turnos'];
 const tile=[
 '<path d="M9 42q8-6 16 0t16 0t16 0t16 0M18 51q8-6 16 0t16 0t16 0" fill="none" stroke="#9ad6d4" stroke-width="3"/>',
 '<path d="M13 56Q37 46 67 56L39 66Z" fill="#44603b"/><path d="M26 56V29M49 58V21" stroke="#794925" stroke-width="6"/><path d="M12 47L19 36H15L27 16L39 35H34L42 47Z" fill="#204735"/><path d="M32 46L40 32H36L49 11L63 32H58L68 46Z" fill="#174533"/><path d="M49 11L36 32H40L32 46H49ZM27 16L15 35H19L12 47H27Z" fill="#a9cf80"/>',
 '<path d="M7 49L32 18 46 38 58 25 75 50Z" fill="#6c5848"/><path d="M7 49L32 18 26 45 57 25 48 48Z" fill="#e6c88b"/><path d="M41 57l9-12 12 11-12 8Z" fill="#ffd475"/>',
 '<path d="M21 54V20H29V27H36V20H44V27H51V20H59V54Z" fill="#eadabe" stroke="#655141" stroke-width="3"/><path d="M34 54V43Q40 33 46 43V54Z" fill="#423c3c"/>'];
 const seal=(owner)=>'<path d="M40 12V44" stroke="#fff1cb" stroke-width="3"/><path d="M41 12L64 19 41 27Z" fill="'+(owner===1?'#7cfff1':'#ff7863')+'"/><path d="M13 42L23 33 33 42V55H13ZM33 42L48 30 64 42V56H33Z" fill="#fff1c9" stroke="#40332d" stroke-width="2"/><path d="M43 56V44H52V56Z" fill="#433a35"/>';
 const motionEnabled=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const world=panorama(true,m);
 let speech=performance.now();
 $('#larger').onclick=e=>e.currentTarget.setAttribute('aria-pressed',document.body.classList.toggle('large'));
 $('#back').onclick=()=>{world.close();$('#msg').textContent=s.msg};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#back').click()});
 modes.forEach(([name],i)=>$('select').add(new Option(name,i,m===i,m===i)));
 $('select').onchange=e=>{location.hash='WEB-011/'+e.target.value;location.reload()};
 function select(i){
  picked=i;const own=s.owner[i],seen=s.seen[i],next=near(i).some(k=>s.owner[k]===1);
  $('#info').textContent=String.fromCharCode(65+i%7)+(1+Math.floor(i/7))+' · '+(!seen?'Águas desconhecidas':(own===1?'Seu porto · ':own===2?'Rubros · ':'')+lands[s.land[i]]+' · '+bonus[s.land[i]]);
  const b=$('#action');
  b.disabled=!legal(s,i)||s.status!=='play';
  b.textContent=s.status!=='play'?'Fim da missão':legal(s,i)?label(s,i):!seen?'Explore uma região vizinha':!next?'Funde um porto vizinho':own===2?'Reúna 3 guardas':'Produza mais recursos';
  [...$('#map').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 }
 function render(){
  speech=performance.now();world.close();
  $('#map').replaceChildren();
  for(const i of ids){
   const x=i%7,y=Math.floor(i/7),b=document.createElement('button'),o=s.owner[i],l=s.land[i],seen=s.seen[i];
   b.style.left=(x+(y%2)*.5)*100/7.5+'%';b.style.top=y*3/19*100+'%';
   b.className='hex '+(o?'port'+o:!seen?'fog':'land'+l)+(legal(s,i)?' legal':'');
   b.setAttribute('aria-label',String.fromCharCode(65+x)+(y+1)+' '+(seen?lands[l]:'Desconhecido'));
   b.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true">'+(o?seal(o):seen?tile[l]:'<text x="40" y="49" fill="#bbd1c7" text-anchor="middle" font-size="32">?</text>')+(legal(s,i)?'<path d="M40 3L77 22V58L40 77L3 58V22Z" stroke="#ffdc94" stroke-width="3" fill="none"/>':'')+'</svg>';
   b.onclick=()=>{select(i);if(seen)world.open(i,s)};$('#map').append(b);
  }
  $('#round').textContent=s.status==='play'?'TURNO '+s.turn+' / '+modes[m][2]:s.status==='won'?'VITÓRIA':'DERROTA';
  $('#team').textContent='Portos '+count(s,1)+' · Rubros '+count(s,2);
  $('#msg').textContent=s.msg===modes[m][1]?'Selecione uma ilha para ver o terreno. O contorno dourado indica uma ação disponível.':s.msg;
  $('#goal').textContent=modes[m][1];
  $('#stock').textContent='Comida '+s.food+'　 Moedas '+s.coins+'　 Guardas '+s.guard;
  $('#undo').disabled=!history.length;
  $('#bio strong').textContent=captain?'Dário':'Mira';
  $('#bio small').textContent='CONSELHO NAVAL';
  select(picked);
  if(s.status==='won')try{localStorage.setItem('r7.medal.WEB-011-'+m,'1')}catch{}
 }
 $('#action').onclick=()=>{
  const old=structuredClone(s);
  if(!act(s,picked))return;
  history.push([old,picked]);since=performance.now();alarm=count(s,2)>count(old,2);
  render();
 };
 $('#reset').onclick=()=>{s=start(m);picked=14;history=[];since=-3000;render()};
 $('#undo').onclick=()=>{if(history.length){[s,picked]=history.pop();since=-3000;render()}};
 $('#switch').onclick=()=>{captain=1-captain;render()};
 function frame(now){
  world.frame(now,s,motionEnabled());
  const t=motionEnabled()?now/1000:0,phase=motionEnabled()?Math.min(1,Math.max(0,(now-since)/1350)):1;
  const q=Math.sin(Math.PI*phase)**2;
  draw(captain,t,.016,s.status==='lost'?.85:alarm?q*.96:q*.15,s.status==='won'?1:alarm?0:q*.85,phase,!motionEnabled(),s.msg,(now-speech)/1000);
  requestAnimationFrame(frame);
 }
 render();requestAnimationFrame(frame);
})();

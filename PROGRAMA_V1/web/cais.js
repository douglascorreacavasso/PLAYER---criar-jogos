'use strict';
(async()=>{
 const $=s=>document.querySelector(s),B=Cais,zone=$('#zone'),mode=$('#mode'),go=$('#go');
 await Forja.ready;
 const draw=docks($('canvas')),keys=new Set(),tap=new Set();
 let s,run=false,x=0,z=0;
 B.zones.forEach(([name],i)=>zone.add(new Option(B.id(i)+' · '+name,i)));

 function intro(title,story,label){
  run=false;$('#intro').hidden=false;$('h1').textContent=title;$('p').textContent=story;go.textContent=label;
 }
 function load(){
  const [ref,m]=location.hash.slice(1).split('/'),i=Math.max(0,B.zones.findIndex((_,j)=>B.id(j)===ref));
  s=B.start(i,+m===1?1:+m===2?2:0);zone.value=i;mode.replaceChildren();
  B.modes[i].forEach((name,j)=>mode.add(new Option(name,j)));mode.value=s.m;
  $('#view').style.backgroundPosition=s.i?'center, center bottom':'center, center top';
  $('#campaign').href='campanhas.html#'+B.id(i)+'/'+s.m;
  $('#chapter').textContent=s.i?'GINÁSIO • 1 × 1':'PORTO • 3 SETORES';
  $('#enemy').textContent=s.i?'Desafiante':'Cobradores';
  intro(B.zones[i][0],B.zones[i][1]+' '+B.rules[i][s.m],'Entrar');
  go.disabled=false;
 }
 zone.onchange=mode.onchange=()=>location.hash=B.id(+zone.value)+'/'+mode.value;
 onhashchange=load;load();
 go.onclick=()=>{if(s.end)load();tap.clear();run=true;$('#intro').hidden=true;go.blur()};
 function pause(){if(run)intro('Pausa',B.zones[s.i][1],'Continuar')}
 $('#pause').onclick=pause;
 window.onblur=()=>{pause();keys.clear();tap.clear();x=z=0};
 const map={KeyJ:'hit',KeyK:'guard',Space:'heavy',ArrowRight:'KeyD',ArrowLeft:'KeyA',ArrowUp:'KeyW',ArrowDown:'KeyS'};
 window.onkeydown=e=>{
  if(e.code==='Escape')pause();
  if(e.target.tagName==='SELECT'&&!run)return;
  if(map[e.code])e.preventDefault();
  const action=map[e.code]||e.code;keys.add(action);if(!e.repeat)tap.add(action);
 };
 window.onkeyup=e=>keys.delete(map[e.code]||e.code);
 for(const name of ['guard','heavy','hit','pad']){
  const b=$('#'+name);let X,Z;
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);X=e.clientX;Z=e.clientY;keys.add(name);tap.add(name);b.classList.add('down')};
  b.onpointermove=e=>{if(name==='pad'&&b.hasPointerCapture(e.pointerId)){x=(e.clientX-X)/27;z=(e.clientY-Z)/27}};
  b.onlostpointercapture=()=>{keys.delete(name);b.classList.remove('down');if(name==='pad')x=z=0};
 }
 let last=performance.now(),acc=0,clock=0;
 function frame(now){
  const dt=Math.min(.16,(now-last)/1000);last=now;
  if(run){
   acc+=dt;
   while(acc>=1/60&&!s.end){
    const held=a=>keys.has(a)||tap.has(a);
    B.step(s,{x:x+held('KeyD')-held('KeyA'),z:z+held('KeyS')-held('KeyW'),hit:held('hit'),guard:held('guard'),heavy:held('heavy')});
    tap.clear();acc-=1/60;
   }
   if(s.end){
    if(s.end==='Vitória')try{localStorage.setItem('r7.medal.'+B.id(s.i)+'-'+s.m,'1')}catch{}
    intro(s.end,B.modes[s.i][s.m]+' · '+(s.time/60).toFixed(1)+' s','Jogar de novo');
   }
  }
  if(run||!s.time)clock+=dt;
  draw(s,dt,clock);
  $('#msg').textContent=run?(s.advance?'Avance para a direita →':s.flash):'';
  $('#hp').max=s.p.max;$('#hp').value=s.p.hp;$('#st').value=s.energy;
  $('#hp2').value=s.foes.reduce((n,a)=>n+a.hp,0)/(s.i?s.foes[0].max:100+s.stage*17);
  $('#clock').textContent=s.i?s.wins+' — '+s.losses+'  •  '+Math.ceil((2400-s.round)/60)+' s'+(s.m===1?'  •  '+s.p.points+' × '+s.foes[0].points:''):'SETOR '+(s.stage+1)+'/3'+(s.m===1?' • '+Math.ceil((3300-s.time)/60)+' s':'');
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})().catch(e=>{document.querySelector('h1').textContent='Falha ao abrir a arena. Verifique o WebGL e os arquivos locais.';console.error(e)});

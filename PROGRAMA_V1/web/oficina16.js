(()=>{
 const $=q=>document.querySelector(q),B=Doca16,art=Porto16($('canvas')),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const cells=[],undo=[],select=$('select');
 let s,r,playing=false,speed=1,time=0,elapsed=0,last=0;
 const label=i=>i===s.stops.length-1?'Entrega':B.names[i];
 function init(id,restore=false){
  s=B.create(id);select.value=id;undo.length=0;art.staticScene(s);
  if(restore)try{
   const saved=JSON.parse(localStorage.getItem('doca16.'+id));
   if(saved){for(const i of saved.path.slice(1))if(!B.link(s,i))break;
    if(s.stops.slice(1,-1).includes(saved.boost))s.boost=saved.boost}
  }catch{}
  edit();
 }
 function draw(){art.draw(s,r,reduce.matches?0:time,reduce.matches||(!playing&&r?.status!=='won')?1:elapsed/B.period)}
 function edit(note){
  playing=false;r=null;elapsed=0;
  try{localStorage.setItem('doca16.'+s.id,JSON.stringify({path:s.path,boost:s.boost}))}catch{}
  update(note);draw();
 }
 function change(){
  undo.push({path:[...s.path],boost:s.boost});
 }
 function build(i){
  if(r)return;
  if(s.path.includes(i)){
   if(i!==s.path.at(-1)){change();s.path.length=s.path.indexOf(i)+1;edit()}
   return;
  }
  const error=B.check(s,i);
  if(error){$('#hint').textContent=error;return}
  change();B.link(s,i);edit();
 }
 for(let i=0;i<30;i++){
  const e=document.createElement('button');e.onclick=()=>build(i);
  $('#grid').append(e);cells.push(e);
 }
 function update(note){
  const won=r?.status==='won',lost=r?.status==='lost',end=won||lost;
  $('h2').textContent=won?'Pedido entregue':lost?'Prazo encerrado':s.name;
  $('#story').textContent=won?['O farol voltou a guiar os barcos.','O guincho já descarrega os barcos.','A eclusa abriu antes da maré alta.'][s.id]+' Escolha outra missão no topo.':s.story;
  $('#stats').innerHTML=['Esteiras','Pulsos','Entregas'].map((x,i)=>'<div>'+x+'<b>'+[s.max+1-s.path.length,(r?.tick||0)+' / '+s.limit,(r?.done||0)+' / '+s.goal][i]+'</b></div>').join('');
  $('#route').innerHTML=s.stops.map((i,k)=>'<span class="'+(s.path.includes(i)?'done':i===B.next(s)?'target':'')+'">'+(k+1)+' · '+label(k)+(s.path.includes(i)?' ✓':'')+'</span>').join('');
  const stuck=!cells.some((_,i)=>!B.check(s,i));
  $('#hint').textContent=note||(won?'Linha concluída em '+r.tick+' pulsos.':lost?'Revise a rota ou acelere a máquina mais lenta.':r?
   (r.jam>=0?'Fila em '+String.fromCharCode(65+r.jam%6)+(1+Math.floor(r.jam/6))+'. '+(B.station(s,r.jam)>0?label(B.station(s,r.jam))+' em processamento.':'Esteira ocupada.'):
    r.arrival?'Peça entregue.':playing?'Linha em movimento.':'Linha pausada.'):
   B.complete(s)?'Rota pronta. Produza ou teste um pulso por vez.':stuck?'Sem saída. Toque em um trecho anterior para encurtar a rota.':'Toque nas setas verdes até '+(B.station(s,B.next(s))===s.stops.length-1?'a entrega':'a estação')+' '+(B.station(s,B.next(s))+1)+'.');
  $('#rate').textContent='Meta média de 1 peça a cada '+s.interval.toLocaleString('pt-BR',{maximumFractionDigits:1})+' pulsos. '+(r?r.blocked+' esperas na fila.':'Toque na rota para recuar.');
  $('#play').disabled=!B.complete(s);$('#play').textContent=end?'Editar':playing?'Pausar':r?'Retomar':'Produzir';
  $('#undo').textContent=r?'Editar rota':'↶ Desfazer';$('#undo').disabled=!r&&!undo.length;
  $('#step').disabled=playing||end||!B.complete(s);
  if(!r){
   $('#boost').replaceChildren();
   for(const i of s.stops.slice(1,-1)){
    const e=document.createElement('button');
    e.textContent=label(B.station(s,i))+' · '+B.delay(s,i)+(B.delay(s,i)===1?' pulso':' pulsos');
    e.setAttribute('aria-pressed',s.boost===i);e.onclick=()=>{change();s.boost=s.boost===i?-1:i;edit()};
    $('#boost').append(e);
   }
  }
  for(const e of $('#boost').children)e.disabled=!!r;
  cells.forEach((e,i)=>{
   const k=B.station(s,i),text=String.fromCharCode(65+i%6)+(1+Math.floor(i/6))+' · '+(k>=0?label(k):s.path.includes(i)?'Esteira':B.check(s,i)||'Estender');
   e.title=text;e.setAttribute('aria-label',text);e.disabled=!!r;
  });
 }
 function pulse(){
  r??=B.run(s);B.step(s,r);
  if(r.status!=='running')playing=false;
  if(r.status==='won')try{localStorage.setItem('r7.medal.WEB-016-'+s.id,'1')}catch{}
  update();draw();
 }
 $('#undo').onclick=()=>{if(!r)Object.assign(s,undo.pop());edit()};
 $('#reset').onclick=()=>{change();s.path=[s.stops[0]];s.boost=-1;edit()};
 $('#play').onclick=()=>{
  if(r&&r.status!=='running')return edit();
  r??=B.run(s);playing=!playing;if(!playing)elapsed=B.period;update();draw();
 };
 $('#step').onclick=()=>{elapsed=0;pulse();if(!playing){elapsed=B.period;draw()}};
 $('#fast').onclick=e=>{speed=4/speed;e.target.textContent='Ritmo '+speed+'×';e.target.setAttribute('aria-pressed',speed===4)};
 $('#text').onclick=e=>{e.target.textContent=document.body.classList.toggle('big')?'A−':'A+'};
 B.levels.forEach(([n],i)=>select.add(new Option(n,i)));
 select.onchange=()=>{location.hash='WEB-016/'+select.value;init(+select.value,true)};
 const id=Number(location.hash.split('/')[1]);init(B.levels[id]?id:0,true);
 function frame(now){
  const dt=Math.min(.09,(now-last)/1000);
  if(dt>=1/60-.001){
   last=now;
   if(playing||r?.status==='won'&&elapsed<B.period){
    elapsed+=dt*speed;time+=dt;
    if(!playing){elapsed=Math.min(elapsed,B.period);draw()}
    else if(elapsed>=B.period){elapsed-=B.period;pulse()}
    else if(!reduce.matches)draw();
   }
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})();

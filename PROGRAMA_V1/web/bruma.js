(()=>{
 const $=q=>document.querySelector(q),B=Voo17,pad=[...$('#pad').children],keys=new Set(),pointers=new Map(),select=$('select');
 let s,auto=false,last=0,elapsed=0,view;
 try{view=Costa17($('canvas'))}catch(error){$('#status').textContent='Ative a aceleração gráfica para abrir o voo 3D.';console.error(error);return}
 function init(id){
  s=B.start(id);auto=false;select.value=id;elapsed=0;clear();view.setup(s);render();
 }
 const round=Math.round;
 function render(){
  const a=s.gates[s.n],dx=a?.x-s.x,dy=a?.y-s.y,wind=B.gustAt(s);
  const ready=s.status==='ready',fly=s.status==='fly',pause=s.status==='pause',end=!ready&&!pause&&!fly;
  $('#alt').textContent=round(s.y)+' m';
  $('#wind').textContent=Math.abs(wind)<.5?'Calmo':(wind>0?'→ ':'← ')+round(Math.abs(wind))+' m/s';
  $('#guide').textContent=end?s.score+' pts':(Math.abs(dx)>5?(dx>0?'→ ':'← '):'')+(Math.abs(dy)>5?(dy>0?'↑ ':'↓ '):'')+Math.ceil(a.z-s.z)+(innerWidth<480?' m':' m até o arco');
  $('#mission').textContent=s.name+' · '+round(s.v*3.6)+' km/h';
  $('#score').textContent='Arcos '+s.hit+'/'+s.gates.length+' · Meta '+s.need+(end?'':' · Restam '+(s.gates.length-s.n));
  $('#status').textContent=ready?s.story:pause?'Voo pausado':end?(auto?'Demonstração · ':'')+s.event:
   (auto?'Demonstração · ':'')+(s.time<s.until?s.event:Math.abs(s.x)>85?'Volte ao centro do canal':s.y<15?'Suba agora':s.y>109?'Reduza a altitude':'Atravesse os arcos dourados');
  $('#play').textContent=fly?'Pausar':pause?'Retomar':end?'Novo voo':'Voar';
  $('#demo').disabled=fly||pause;
  view.draw(s);
 }
 function clear(){keys.clear();pointers.clear();for(const b of pad)b.classList.remove('active')}
 function toggle(){
  select.blur();
  if(['lost','won'].includes(s.status))init(s.id);
  s.status=s.status==='fly'?'pause':'fly';last=performance.now();clear();render();
 }
 $('#play').onclick=toggle;$('#demo').onclick=()=>{init(s.id);auto=true;toggle()};
 $('#reset').onclick=()=>init(s.id);
 $('#text').onclick=e=>{e.target.textContent=document.body.classList.toggle('big')?'A−':'A+';render()};
 B.routes.forEach(([name],i)=>select.add(new Option(name,i)));
 select.onchange=()=>{select.blur();location.hash='WEB-017/'+select.value;init(+select.value)};
 function input(i){
  if(auto||s.status!=='fly')return;
  pad[i].classList.add('active');
 }
 function pressed(i){return keys.has(i)||[...pointers.values()].includes(i)}
 pad.forEach((b,i)=>{
  b.oncontextmenu=e=>e.preventDefault();
  b.onpointerdown=e=>{e.preventDefault();if(s.status==='ready')toggle();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,i);input(i)};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{pointers.delete(e.pointerId);if(!pressed(i))b.classList.remove('active')};
 });
 function key(e){
  if(e.target===select&&e.type==='keydown'&&e.code.startsWith('Arrow'))return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat&&e.type==='keydown')toggle();return}
  const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyA','KeyW','KeyS','KeyD'].indexOf(e.code)%4;
  if(i<0)return;
  e.preventDefault();
  if(e.type==='keydown'){if(s.status==='ready')toggle();keys.add(i);input(i)}
  else{keys.delete(i);if(!pressed(i))pad[i].classList.remove('active')}
 }
 window.onkeydown=window.onkeyup=key;
 window.onblur=()=>{clear();if(s.status==='fly')toggle()};
 window.onresize=render;
 function frame(now){
  if(s.status==='fly'){
   elapsed+=Math.max(0,Math.min(.2,(now-last)/1000));
   while(elapsed>=B.dt&&s.status==='fly'){
    B.step(s,...(auto?B.guide(s):[+pressed(3)-pressed(0),+pressed(1)-pressed(2)]));elapsed-=B.dt;
   }
   if(s.status==='won'&&!auto)try{localStorage.setItem('r7.medal.WEB-017-'+s.id,'1')}catch{}
   render();
  }
  last=now;requestAnimationFrame(frame);
 }
 const id=Number(location.hash.split('/')[1]);init(B.routes[id]?id:0);requestAnimationFrame(frame);
})();

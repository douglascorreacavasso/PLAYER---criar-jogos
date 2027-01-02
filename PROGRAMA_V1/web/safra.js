(()=>{
 const $=q=>document.querySelector(q),B=Garden15,m=+(location.hash.match(/WEB-015\/([012])$/)?.[1]||0);
 const mode=B.modes[m],history=[],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let s=B.start(m),tool=4,dirty=true,last=0;
 const view=farmView($('canvas'),s);
 const art=[
 '<path fill="#df4861" d="M15 10Q3 7 5 18Q6 23 15 25L18 29L19 25Q28 21 25 15Q23 9 15 10Z"/><path fill="#64a645" d="M15 12Q3 10 6 4Q11 2 15 8Q15 1 21 2L19 9Q26 4 27 9L17 13Z"/><path stroke="#ffb7b7" d="M9 15L10 18"/>',
 '<path fill="#ed892b" d="M3 29Q5 17 14 8Q25 7 24 18Q14 27 3 29Z"/><path fill="#79ab45" d="M19 9Q17 1 22 2L23 7Q27 1 30 4L26 10Q32 11 30 15L23 14Z"/><path d="M10 15L14 18M15 24L12 22"/>',
 '<path fill="#e44d31" d="M16 9Q3 6 3 18T16 29Q28 29 29 18T16 9Z"/><path fill="#65a549" d="M15 9L13 2L17 3L18 8L26 6L21 11L24 15L16 12L10 16L11 11L6 7Z"/><path stroke="#ffb4a2" d="M8 16L8 20"/>',
 '<path fill="#85cbd0" d="M9 14H26V27H9L2 13L5 12L11 19ZM25 16Q34 19 25 24M13 14V9Q17 2 22 9V14"/><path fill="#edf8dd" d="M17 18L14 23Q17 27 20 23Z"/>',
 '<path d="M8 16Q16-6 24 16" stroke="#f2d492" stroke-width="3"/><circle fill="#d55437" cx="12" cy="14" r="5"/><circle fill="#94bc4a" cx="21" cy="14" r="5"/><path fill="#e6a952" d="M3 15H29L25 28H7ZM5 19H27M6 23H26M12 16L13 28M20 16L19 28"/>'
 ];
 const icon=i=>'<svg viewBox="0 0 32 32" aria-hidden="true">'+art[i]+'</svg>';
 const label=i=>String.fromCharCode(65+i%4)+(1+Math.floor(i/4));
 const tools=[...B.crops.map(a=>a[0]),'Regar','Colher'];
 const buttons=tools.map((name,k)=>{
  const b=document.createElement('button');
  b.innerHTML=icon(k)+'<span>'+name+'</span><small>'+(k<3?B.crops[k][1]+' moedas':k===3?'1 de água':'Vender')+'</small>';
  b.onclick=()=>{tool=k;select()};$('#tools').append(b);return b;
 });
 const beds=s.beds.map((_,i)=>{
  const b=document.createElement('button');b.onclick=()=>act(tool,i);$('#beds').append(b);return b;
 });
 function select(){
  const live=s.state==='play';
  buttons.forEach((b,k)=>{b.disabled=!live;b.setAttribute('aria-pressed',tool===k)});
  $('#tip').textContent=tool<3?tools[tool]+' · '+B.cycles[tool]+' dias com água · Venda por '+B.crops[tool][2]+' moedas.':tool===3?'Sol consome 1 de umidade e calor consome 2. A chuva rega tudo.':'Toque em um canteiro pronto para colher e vender.';
  beds.forEach((b,i)=>{
   const a=s.beds[i],ready=B.ready(a),left=B.cycles[a.k]-a.age;
   const status=a.k<0?'':ready?'Colher':(a.wet||B.today(s)==='R'?'Úmido':'Seco')+' '+left;
   b.disabled=!live;
   b.className=(B.reason(s,tool,i)?'':'legal ')+(ready?'ripe':a.wet||B.today(s)==='R'?'wet':'');
   b.innerHTML=status?'<span>'+status+'</span>':'';
   b.title=label(i)+' · '+(a.k<0?'Livre':tools[a.k]+' · '+(ready?'Pronto para colher':status+' dia(s) restantes'));
   b.setAttribute('aria-label',b.title);
  });
 }
 const sun='<circle cx="12" cy="12" r="5" fill="#ffba47"/><path d="M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4"/>';
 const cloud='<path fill="#80b5c3" d="M6 15C-2 13 1 5 7 6C10 0 19 2 18 8C25 7 25 15 19 15Z"/><path d="M7 18L5 22M13 18L11 22M19 18L17 22"/>';
 function render(target){
  const live=s.state==='play';
  $('#cash').textContent=s.cash+' moedas';$('#energy').textContent='Energia '+s.energy+' / 7';$('#tank').textContent='Água '+s.tank+' / '+(s.pump?7:4);
  $('#day').textContent='Dia '+s.day+' de '+mode[4].length;
  $('#sky').innerHTML='<svg viewBox="0 0 24 24">'+(B.today(s)==='R'?cloud:sun)+'</svg>'+B.weather[B.today(s)];
  $('#forecast').textContent=mode[4][s.day]?'Amanhã · '+B.weather[mode[4][s.day]]:'Último dia de entrega';
  $('#title').textContent=live?mode[0]:s.state==='won'?'Cesta entregue':'Prazo encerrado';
  $('#story').textContent=live?mode[1]:s.msg;
  $('#orders').innerHTML=mode[2].map((n,k)=>n?'<div>'+icon(k)+tools[k]+'<b>'+s.stock[k]+' / '+n+'</b></div>':'').join('')+(mode[3]?'<div>Reserva<b>'+s.cash+' / '+mode[3]+'</b></div>':'');
  $('#pump').textContent=s.pump?'Cisterna ampliada':'Cisterna +3 · 9 moedas';
  $('#pump').disabled=!!B.reason(s,'pump');$('#next').disabled=!live;
  $('#next').textContent=s.day===mode[4].length?'Fechar temporada':'Encerrar dia';
  $('#msg').textContent=live?s.msg:s.state==='won'?'Missão concluída. Escolha outra história no topo.':'Desfaça uma ação ou reinicie a temporada.';
  $('#undo').disabled=!history.length;
  if(s.state==='won')try{localStorage.setItem('r7.medal.WEB-015-'+m,'1')}catch{}
  select();view.update(s,target);dirty=true;
 }
 function act(k,i){
  const problem=B.reason(s,k,i);
  if(problem){$('#msg').textContent=problem;$('#tip').textContent=Number.isInteger(i)?beds[i].title:problem;return}
  history.push(structuredClone(s));B.act(s,k,i);render(i);
 }
 B.modes.forEach(([name],i)=>$('select').add(new Option(name,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-015/'+e.target.value;location.reload()};
 $('#next').onclick=()=>act('sleep');$('#pump').onclick=()=>act('pump');
 $('#reset').onclick=()=>{history.length=0;s=B.start(m);tool=4;render()};
 $('#undo').onclick=()=>{if(history.length){s=history.pop();render()}};
 function center(){
  const v=$('#view');v.scrollTo((v.scrollWidth-v.clientWidth)/2,(v.scrollHeight-v.clientHeight)*.6);dirty=true;
 }
 $('#zoom').onclick=()=>{$('#zoom').textContent=$('#view').classList.toggle('zoom')?'Visão geral':'Ampliar';center()};
 window.onresize=center;
 function frame(now){
  if(dirty||!reduce.matches&&now-last>=32){view.draw(reduce.matches?0:now/1000,reduce.matches);last=now;dirty=false}
  requestAnimationFrame(frame);
 }
 render();center();requestAnimationFrame(frame);
})();

(()=>{
 const B=Bay14,$=q=>document.querySelector(q),m=+(location.hash.match(/WEB-014\/([012])$/)?.[1]||0);
 const mode=B.modes[m],history=[];
 let s=B.start(m),tool=1,info,dirty=true,last=-1;
 const world=bayView($('canvas'),s),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const icons=[
 'M3 22L8 2H16L21 22ZM12 4V7M12 11V14M12 18V21',
 'M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21M16 6V3H19V9',
 'M4 4H20L23 10Q22 14 18 11Q15 14 12 11Q9 14 6 11Q2 14 1 10ZM4 13V21H20V13M9 21V15H14V21M8 4L6 10M16 4L18 10M12 4V10',
 'M12 2Q4 11 4 14A8 8 0 0 0 20 14Q20 11 12 2ZM8 14Q8 17 11 18',
 'M12 21V9M12 15L8 11M12 12L16 9M8 16Q1 16 4 9Q2 5 8 5Q12 0 16 5Q22 5 20 9Q23 16 16 16M4 21H20',
 'M4 6L8 2L15 9L12 12ZM14 10L20 4L22 6L16 12L19 15L15 19L12 16L6 22L3 19L10 12'
 ];
 const buttons=B.tools.map(([name,cost],k)=>{
  const b=document.createElement('button');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'+name+'<small>'+(cost?cost+' moedas':'Reembolso')+'</small>';
  b.onclick=()=>{tool=k;select()};
  $('#tools').append(b);return b;
 });
 const tiles=B.cells.map(i=>{
  const b=document.createElement('button');
  b.onclick=()=>{
   const err=B.reason(s,i,tool,info);
   if(err){$('#tip').textContent=B.label(i)+' · '+err;return}
   history.push(structuredClone(s));B.build(s,i,tool);render();
  };
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&s.state==='play')$('#tip').textContent=b.title};
  b.onpointerleave=()=>$('#tip').textContent=B.tools[tool][2]+($('#view').scrollWidth>$('#view').clientWidth?' Arraste o mapa para ver a outra margem.':'');
  $('#tiles').append(b);return b;
 });
 function select(){
  $('#tip').textContent=B.tools[tool][2]+($('#view').scrollWidth>$('#view').clientWidth?' Arraste o mapa para ver a outra margem.':'');
  buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',i===tool);b.disabled=s.state!=='play'});
  tiles.forEach((b,i)=>{
   const err=B.reason(s,i,tool,info),k=s.map[i];
   const name=k===6?'Prefeitura':k===-1?B.river(i)?'Rio':'Terreno':k===0&&B.river(i)?'Ponte':B.tools[k][0];
   b.className=(err?'':'ready ')+(info.issues.includes(i)?'fault':'');
   b.disabled=s.state!=='play';
   b.title=B.label(i)+' · '+name+' · '+(err|| (tool===5?'Receber '+Math.floor(B.price(k,i)/2):B.tools[tool][0]+' por '+B.price(tool,i)));
   b.setAttribute('aria-label',b.title);
  });
 }
 function render(){
  info=B.survey(s);
  const a=info,goal=m?100:80,done=s.state!=='play';
  $('#budget').textContent=s.cash+' moedas';
  $('#people').textContent=s.pop+' moradores';
  $('#month').textContent='Mês '+s.month+' de '+mode[1];
  $('#goal').textContent=done?s.state==='won'?'Cidade próspera':s.cash<0?'Sem verba':'Prazo encerrado':mode[0];
  $('#story').textContent=done?s.msg:mode[3]+' Mantenha saldo mensal positivo ou zero, drenagem suficiente e todos os lotes ligados.';
  const rows=[['População',s.pop,goal],['Água',a.pumps.length*60,a.houses.length*20],['Empregos',a.jobs*20,a.houses.length*20],['Drenagem',a.parks.length*3,a.rain]];
  if(m===1)rows.push(['Casas a leste',a.east,2]);
  $('#metrics').innerHTML=rows.map(([name,n,d])=>'<div><div class="line"><span>'+name+'</span><b>'+(d?n+' / '+d:'Sem chuva')+'</b></div><div class="track"><div class="'+(n<d?'bad':'')+'" style="width:'+Math.min(100,d?100*n/d:100)+'%"></div></div></div>').join('');
  $('#report').innerHTML=done?'Saldo final de <b>'+s.cash+' moedas</b>':'Receita '+a.income+' · Despesa '+a.costs+'<br><b>Saldo mensal '+(a.net>=0?'+':'')+a.net+'</b><br>Previsão de '+a.residents+' moradores';
  $('#msg').textContent=done?(s.state==='won'?'Missão concluída. Escolha outra missão no topo.':'Desfaça uma decisão ou reinicie.'):(s.month===1&&!history.length?'Escolha uma obra e toque em um lote destacado.':s.msg);
  $('#next').disabled=done;
  $('#next').textContent=done?'Encerrado':'Avançar mês';$('#undo').disabled=!history.length;
  select();world.update(s,info);dirty=true;
  if(s.state==='won')try{localStorage.setItem('r7.medal.WEB-014-'+m,'1')}catch{}
 }
 B.modes.forEach(([n],i)=>$('select').add(new Option(n,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-014/'+e.target.value;location.reload()};
 $('#next').onclick=()=>{history.push(structuredClone(s));B.next(s);render()};
 $('#undo').onclick=()=>{if(history.length){s=history.pop();render()}};
 $('#reset').onclick=()=>{s=B.start(m);history.length=0;tool=1;render()};
 $('#zoom').onclick=()=>{
  const v=$('#view'),x=(v.scrollLeft+v.clientWidth/2)/v.scrollWidth,y=(v.scrollTop+v.clientHeight/2)/v.scrollHeight;
  $('#zoom').textContent=v.classList.toggle('zoom')?'Visão geral':'Ampliar';
  v.scrollTo(v.scrollWidth*x-v.clientWidth/2,v.scrollHeight*y-v.clientHeight/2);dirty=true;
 };
 window.onresize=()=>dirty=true;
 function frame(now){
  if(dirty||!motion.matches&&now-last>=30){
   world.draw(motion.matches?0:now/1000);dirty=false;last=now;
  }
  requestAnimationFrame(frame);
 }
 render();requestAnimationFrame(frame);
})();

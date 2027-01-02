(()=>{
 const $=q=>document.querySelector(q),B=Frota48,sel=$('select'),history=[],ports=[],lines=[];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let s,selected=0,zoom=false,departure=null,time=0,last=0,view;
 try{view=Ilhas48($('canvas'))}catch(e){$('#report').textContent='Ative a aceleração gráfica para ver as ilhas.';console.error(e);return}
 const signed=n=>(n>0?'+':'')+n;
 function init(id){
  s=B.start(id);sel.value=id;history.length=0;selected=0;zoom=false;departure=null;
  refresh('Os números no mapa mostram a fila. Cada barca leva seis pessoas. Use − para liberar uma barca e + para destiná-la a outra ilha.');
 }
 function choose(i){selected=i;refresh()}
 function button(parent,txt,fn,label){
  const b=document.createElement('button');b.onclick=fn;b.textContent=txt;
  b.setAttribute('aria-label',label);parent.append(b);return b;
 }
 B.lines.forEach(([name],i)=>{
  ports.push(button($('#ports'),name,()=>choose(i),name));
  const row=document.createElement('div');row.className='line';$('#lines').append(row);
  const title=button(row,name,()=>choose(i),name);
  const minus=button(row,'−',()=>act('minus',i),'Retirar barca de '+name);
  const n=document.createElement('b');row.append(n);
  const plus=button(row,'+',()=>act('plus',i),'Enviar barca a '+name);
  lines.push({title,minus,n,plus});
 });
 function draw(){
  const p=departure===null?null:Math.min(1,(performance.now()-departure)/1400);
  view.draw(s,time,selected,zoom,p);
 }
 function refresh(note){
  const end=s.state!=='play',busy=departure!==null,lock=end||busy;
  const f=B.forecast(s),free=B.free(s),total=B.sum(s.sent);
  $('#stats').innerHTML='<span>Dia '+Math.min(s.days,s.day+1)+' / '+s.days+'</span><span>Caixa '+s.cash+'</span><span>'+(end?'Fim':B.rough(s)?'Ressaca':'Mar calmo')+'</span>';
  $('h2').textContent=end?s.state==='won'?'Contrato cumprido':'Contrato perdido':s.name;
  $('#story').textContent=s.story;
  $('#goals').innerHTML='<span>Embarques '+total+(total>=s.goal?' ✓':'/'+s.goal)+'</span><span>Reserva '+s.reserve+'</span><span>Mínimo por ilha '+s.min+'</span>';
  lines.forEach(({title,minus,n,plus},i)=>{
   const name=B.lines[i][0],q=s.queue[i],label=name+' · fila '+q+' · '+s.sent[i]+' embarques';
   ports[i].textContent=name+' '+q;ports[i].setAttribute('aria-label',label);
   title.innerHTML='<span>'+name+'<small>Fila '+q+'</small></span><span>'+s.sent[i]+(s.sent[i]>=s.min?' ✓':' / '+s.min)+'</span>';
   for(const b of [title,ports[i]])b.setAttribute('aria-pressed',selected===i);
   title.setAttribute('aria-label',label);
   minus.disabled=lock||!s.assigned[i];plus.disabled=lock||!free||s.assigned[i]===2;
   n.textContent=s.assigned[i];
  });
  const [name,fare,base]=B.lines[selected],row=f.rows[selected];
  $('#detail').textContent=end?name+' · '+s.sent[selected]+' embarques':name+' · Bilhete '+fare+' · Viagem '+(base+(B.rough(s)?4:0))+' por barca · Saldo '+signed(row.net);
  $('#fleet').textContent='Livres '+free+' / '+s.fleet;
  $('#buy').disabled=lock||s.cash<B.price||s.fleet===8;
  $('#budget').innerHTML=end?'Caixa final '+s.cash:'<span>Receita '+f.sales+'</span><span>Custo '+f.cost+'</span><span>Saldo '+signed(f.net)+'</span>';
  $('#send').disabled=lock;$('#send').textContent=busy?'Em travessia…':end?'Fim da temporada':'Partir · '+f.boarded+' passageiros';
  $('#undo').disabled=busy||!history.length;
  $('#map').classList.toggle('zoom',zoom);$('#zoom').textContent=zoom?'Voltar':'Ampliar';
  $('#report').textContent=end?(s.state==='won'?'Todas as ilhas atendidas. Escolha outra missão no topo.':'Metas pendentes · '+[s.cash<s.reserve?'reserva':'',total<s.goal?'embarques':'',...B.lines.map(([n],i)=>s.sent[i]<s.min?n:'')].filter(Boolean).join(', ')+'. Desfaça a última partida para tentar de novo.'):
   busy?'Barcas a caminho do porto central…':note||name+' · Fila '+s.queue[selected]+' · Embarcam '+row.boarded+' · Ficam '+row.left+(B.rough(s)?'. Ressaca acrescenta 4 por barca.':'.');
  draw();
 }
 function act(k,i){
  if(departure!==null)return;
  const prev=structuredClone(s);if(!B.act(s,k,i))return;
  history.push(prev);if(Number.isInteger(i))selected=i;
  if(s.state==='won')try{localStorage.setItem('r7.medal.WEB-048-'+s.id,'1')}catch{}
  refresh(k==='buy'?'Barca comprada por 36. Use + para escolher a linha.':k==='send'?'Última partida · '+(B.sum(s.sent)-B.sum(prev.sent))+' embarques · Saldo '+signed(s.cash-prev.cash)+'.':null);
 }
 $('#send').onclick=()=>{if(reduce.matches)act('send');else{departure=performance.now();refresh()}};
 $('#undo').onclick=()=>{if(history.length){s=history.pop();refresh()}};
 $('#buy').onclick=()=>act('buy');
 $('#zoom').onclick=()=>{zoom=!zoom;refresh()};
 $('#text').onclick=e=>{e.target.textContent=document.body.classList.toggle('big')?'A−':'A+';draw()};
 $('#reset').onclick=()=>init(s.id);
 B.levels.forEach(([name],i)=>sel.add(new Option(name,i)));
 sel.onchange=()=>{location.hash='WEB-048/'+sel.value;init(+sel.value)};
 window.onresize=draw;
 const id=Number(location.hash.split('/')[1]);init(B.levels[id]?id:0);
 function frame(now){
  if(departure!==null&&now-departure>=1400){departure=null;act('send')}
  else if((!reduce.matches||departure!==null)&&now-last>=40){time=now/1000;last=now;draw()}
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})();

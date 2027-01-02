(()=>{
 const $=q=>document.querySelector(q),B=Trilha18,sel=$('select'),history=[],buttons=[],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let s,k=0,zoom=false,motion=null,view,last=0;
 try{view=Bosque18($('canvas'))}catch(error){$('#report').textContent='Ative a aceleração gráfica para abrir a floresta.';console.error(error);return}
 const labels=['Lenha','Pedra','Fibra','Ração','Depósito',...B.recipes.map(r=>r[0])];
 function init(id){s=B.start(id);k=0;sel.value=id;history.length=0;zoom=false;motion=null;refresh()}
 function draw(){
  const now=performance.now(),p=motion?Math.min(1,(now-motion.start)/motion.duration):1;
  view.draw(s,reduce.matches?0:now/1000,motion?.route||[s.pos],p,zoom);
 }
 function refresh(){
  const live=s.status==='play',busy=!!motion,p=B.plan(s,k);
  $('#stats').innerHTML=['Turno '+Math.min(s.turn+(live?1:0),s.limit)+'/'+s.limit,'Energia '+s.energy,'Calor '+s.heat,live?(B.rain(s)?'Chuva':'Seco'):'Fim'].map(a=>'<b>'+a+'</b>').join('');
  $('h2').textContent=live?s.name:s.status==='won'?'Missão cumprida':'Expedição encerrada';
  $('#goals').textContent='Meta · '+B.goals[s.id].map(i=>B.recipes[i][0]+(s.made.includes(i)?' ✓':'')).join(' · ');
  $('#bag').innerHTML=s.bag.map((n,i)=>'<span>'+labels[i]+' <b>'+n+'</b></span>').join('');
  buttons.forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===k);b.disabled=busy||!live;
   const done=j>=5?s.made.includes(j-5):s.taken.includes(j);
   b.textContent=labels[j]+(done?' ✓':j<3?' +'+(j===0&&s.made.includes(0)?4:2):'');
  });
  const desc=k>=5?B.recipes[k-5][3]:['Colha galhos na mata.','Recolha pedras na pedreira.','Corte fibras junto ao rio.','Recupere 8 de energia uma vez.','Receba 2 lenhas, 2 pedras e 1 fibra uma vez.'][k];
  const recipe=k>=5?B.recipes[k-5][1].map((a,i)=>a?a+' '+B.names[i]:'').filter(Boolean).join(' + ')+'. ':'';
  $('#detail').textContent=live?recipe+desc+' '+(p.error||'Custo · '+p.energy+' energia e '+p.cold+' calor.'):'Use Desfazer para rever a última ação ou escolha outra expedição.';
  $('#go').textContent=busy?'A caminho…':!live?'Fim da trilha':k<5?'Buscar '+labels[k].toLowerCase():'Fazer '+labels[k].toLowerCase();
  $('#go').disabled=busy||!!p.error;
  $('#forecast').textContent=live?'Próximos turnos · '+(s.weather.slice(s.turn+1,s.turn+4).split('').map(v=>v==='1'?'Chuva':'Seco').join(' · ')||'Última ação'):s.name;
  $('#report').textContent=busy?'Percorrendo a trilha até '+B.sites[p.to][0]+'…':s.msg;
  $('#undo').disabled=busy||!history.length;
  $('#zoom').textContent=zoom?'Mapa':'Aproximar';draw();
 }
 labels.forEach((label,j)=>{
  const b=document.createElement('button');b.onclick=()=>{k=j;refresh()};buttons.push(b);$(j<5?'#gather':'#recipes').append(b);
 });
 function finish(){
  motion=null;history.push(structuredClone(s));B.act(s,k);
  if(s.status==='won')try{localStorage.setItem('r7.medal.WEB-018-'+s.id,'1')}catch{}
  refresh();
 }
 $('#go').onclick=()=>{
  const p=B.plan(s,k);if(motion||p.error)return;
  if(reduce.matches||p.route.length===1)return finish();
  motion={route:p.route,start:performance.now(),duration:700*(p.route.length-1)};refresh();
 };
 $('#undo').onclick=()=>{s=history.pop();refresh()};
 $('#reset').onclick=()=>init(s.id);
 $('#zoom').onclick=()=>{zoom=!zoom;refresh()};
 $('#text').onclick=e=>{e.target.textContent=document.body.classList.toggle('big')?'A−':'A+';draw()};
 B.levels.forEach(([name],i)=>sel.add(new Option(name,i)));
 sel.onchange=()=>{location.hash='WEB-018/'+sel.value;init(+sel.value)};
 window.onresize=draw;
 const id=Number(location.hash.split('/')[1]);init(B.levels[id]?id:0);
 function frame(now){
  if(motion&&now-motion.start>=motion.duration)finish();
  else if((motion||!reduce.matches)&&now-last>=40){last=now;draw()}
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})();

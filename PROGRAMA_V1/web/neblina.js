(()=>{
 const $=q=>document.querySelector(q),B=Trilha18,sel=$('select'),history=[],buttons=[],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let s,k,pending,zoom=false,motion=null,view,last=0,audio,enabled=true,timer;
 const names=B.items.map(i=>i[0]),resources=[0,1,2,11];
 const iconPaths=[
 '<path fill="#ba6b35" d="M3 17 17 3l6 6L9 23z"/><circle fill="#ffd190" cx="6" cy="20" r="5"/><circle fill="#995733" cx="6" cy="20" r="2"/>',
 '<path fill="#b6c9c5" d="m1 17 5-11 10-4 8 12-4 8H6z"/><path fill="#66828b" d="m1 17 12-5 3-10 8 12-4 8H6z"/><path fill="#879ba0" d="m13 12 11 2-4 8z"/>',
 '<path fill="#93ce6d" d="M11 23Q-2 17 2 4Q16 7 11 23M12 23Q8 3 23 1Q25 16 12 23"/>',
 '<path fill="#d37850" d="m2 18 3-12 9-4 9 6-4 13-11 2z"/><path fill="#ffcf89" d="m5 6 9-4 9 6-10 3z"/><path fill="#954530" d="m13 11 10-3-4 13-11 2z"/>'
 ];
 const icon=i=>'<svg aria-hidden="true" viewBox="0 0 26 26">'+iconPaths[i]+'</svg>';
 function unlock(){
  if(!enabled||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
 }
 function sound(done){
  if(!enabled||!audio)return;
  const now=audio.currentTime;
  for(const hz of done?[710,1170,1810]:[330,740]){
   const osc=audio.createOscillator(),g=audio.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(hz,now);
   osc.frequency.exponentialRampToValueAtTime(hz*(done?.97:.47),now+.095);
   g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.0001,now+(done?.66:.17));
   osc.connect(g).connect(audio.destination);osc.start(now);osc.stop(now+.7);
  }
 }
 function init(id){
  view?.dispose();s=B.start(id);pending=null;k=B.goals[id][0];sel.value=id;history.length=0;zoom=false;motion=null;$('#reward').hidden=true;
  try{view=Bosque18($('canvas'),id)}catch(error){$('#report').textContent='Ative a aceleração gráfica para abrir a floresta.';console.error(error);return}
  refresh();
 }
 function draw(){
  const now=performance.now(),p=motion?Math.min(1,(now-motion.start)/motion.duration):1;
  view.draw(s,reduce.matches?0:now/1000,motion?.route||[s.pos],p,zoom);
  for(const pin of $('#pins').children){
   const [x,y]=view.project(+pin.dataset.site);
   pin.style.left=x+'%';pin.style.top=y+'%';
  }
 }
 function pick(i){
  if(motion||s.status!=='play')return;
  if(B.items[i][1])pending=i;else if(B.items[k][1]&&!B.has(s,k))pending=k;
  k=i;zoom=false;refresh();
 }
 function refresh(){
  const live=s.status==='play',busy=!!motion,p=B.plan(s,k),[name,cost,site,desc]=B.items[k];
  $('#stats').innerHTML=['Turno '+Math.min(s.turn+(live?1:0),s.limit)+'/'+s.limit,'Energia '+s.energy,'Calor '+s.heat,live?(B.rain(s)?'Chuva':'Seco'):'Fim'].map(a=>'<b>'+a+'</b>').join('');
  $('h2').textContent=live?(s.id+1)+'/5 · '+s.name:s.status==='won'?'Missão cumprida':'Expedição encerrada';
  $('#goals').textContent=B.goals[s.id].map(i=>names[i]+(B.has(s,i)?' ✓':'')).join(' · ');
  $('#bag').innerHTML=s.bag.map((n,i)=>'<span>'+icon(i)+B.names[i]+' <b>'+n+'</b></span>').join('');
  buttons.forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===k);b.disabled=busy||!live;
   const done=B.has(s,j)||s.taken.includes(j),i=resources.indexOf(j);
   b.innerHTML=(i>=0?icon(i):'')+names[j]+(done?' ✓':i>=0?' +'+B.yieldOf(s,j):'');
  });
  const pins=$('#pins'),list=$('#cost');pins.replaceChildren();list.replaceChildren();
  function shortcut(i,txt,container,siteId){
   const b=document.createElement('button');b.innerHTML=txt;b.onclick=()=>pick(i);b.disabled=busy||!live;
   if(siteId!==undefined)b.dataset.site=siteId;container.append(b);
  }
  const needs=[];
  if(live&&cost)cost.forEach((n,i)=>{
   if(!n)return;
   if(n>s.bag[i])needs.push(resources[i]);
   shortcut(resources[i],icon(i)+B.names[i]+' '+s.bag[i]+'/'+n+(n<=s.bag[i]?' ✓':''),list);
  });
  for(const i of p.missing||[])shortcut(i,'→ '+names[i],list);
  if(!busy&&live&&!zoom){
   if(!cost&&!p.error)needs.push(k);
   for(const j of needs){
    const i=resources.indexOf(j);
    shortcut(j,(i>=0?icon(i):'')+names[j],pins,B.items[j][2]);
   }
  }
  $('#detail').textContent=live?desc+' '+(p.error||'Custo · '+p.energy+' energia e '+p.cold+' calor.'):'Use Desfazer para rever a última ação ou escolha outra expedição.';
  $('#go').textContent=busy?'A caminho…':!live?(s.status==='won'&&s.id<4?'Próxima fase →':'Jogar novamente'):cost?'Construir · '+name:'Buscar '+name.toLowerCase();
  $('#go').disabled=busy||live&&!!p.error;
  $('#forecast').textContent=live?s.biome+' · Próximos turnos · '+(s.weather.slice(s.turn+1,s.turn+4).split('').map(v=>v==='1'?'Chuva':'Seco').join(' · ')||'Última ação'):s.name;
  $('#report').textContent=busy?'Percorrendo a trilha até '+B.sites[p.to][0]+'…':s.msg;
  $('#undo').disabled=busy||!history.length;
  $('#zoom').textContent=zoom?'Mapa':'Aproximar';draw();
 }
 for(const [id,ids] of [['gather',B.gather],['recipes',B.recipes]])for(const j of ids){
  const b=document.createElement('button');b.id='item'+j;b.onclick=()=>pick(j);buttons[j]=b;$('#'+id).append(b);
 }
 function finish(){
  motion=null;history.push(structuredClone(s));B.act(s,k);sound(!!B.items[k][1]||s.status==='won');
  const reward=$('#reward');reward.hidden=false;
  reward.textContent=s.status==='lost'?'Expedição encerrada':B.items[k][1]?'✓ '+names[k]:s.msg;
  clearTimeout(timer);timer=setTimeout(()=>reward.hidden=true,1550);
  if(s.status==='won')try{localStorage.setItem('r7.medal.WEB-018-'+s.id,'1')}catch{}
  if(!B.items[k][1]&&pending!=null&&!B.has(s,pending))k=pending;
  else if(B.items[k][1]||s.taken.includes(k)){pending=null;k=B.goals[s.id].find(i=>!B.has(s,i))??k}
  refresh();
 }
 $('#go').onclick=()=>{
  unlock();
  if(s.status!=='play'){change(s.status==='won'&&s.id<4?s.id+1:s.id);return}
  const p=B.plan(s,k);if(motion||p.error)return;
  $('#reward').hidden=true;
  if(reduce.matches||p.route.length===1)return finish();
  motion={route:p.route,start:performance.now(),duration:620*(p.route.length-1)};refresh();
 };
 $('#undo').onclick=()=>{pending=null;s=history.pop();$('#reward').hidden=true;refresh()};
 $('#reset').onclick=()=>init(s.id);
 $('#zoom').onclick=()=>{zoom=!zoom;refresh()};
 $('#text').onclick=e=>{e.target.textContent=document.body.classList.toggle('big')?'A−':'A+';draw()};
 $('#audio').onclick=e=>{enabled=!enabled;e.target.textContent=enabled?'Som ligado':'Som desligado';e.target.setAttribute('aria-pressed',enabled);unlock();sound(false)};
 B.levels.forEach(([name],i)=>sel.add(new Option(name,i)));
 function change(i){location.hash='WEB-018/'+i;init(i)}
 sel.onchange=()=>change(+sel.value);
 window.onresize=draw;
 const id=Number(location.hash.split('/')[1]);init(B.levels[id]?id:0);
 function frame(now){
  if(motion&&now-motion.start>=motion.duration)finish();
  else if((motion||!reduce.matches)&&now-last>=40){last=now;draw()}
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})();

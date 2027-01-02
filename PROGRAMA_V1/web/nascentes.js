(()=>{
 const $=s=>document.querySelector(s),B=Vila19,levels=$('header select'),plot=$('#plot'),undo=[],buttons={},reduce=matchMedia('(prefers-reduced-motion: reduce)'),sound=efeitos19($);
 let s,selected=0,tool='canal',turn=0,zoom=false,last=0,view;
 try{view=Terracos19($('canvas'))}catch(error){$('#report').textContent='Ative a aceleração gráfica para abrir o mapa 3D.';console.error(error);return}
 const key=id=>'r7.vila19.v1.'+id;
 function save(){
  try{localStorage.setItem(key(s.id),JSON.stringify(s))}catch{$('#report').textContent+=' Não foi possível salvar neste navegador.'}
 }
 function init(id,load=true){
  s=B.start(id);levels.value=id;undo.length=0;
  if(load)try{
   const a=JSON.parse(localStorage.getItem(key(id)));
   if(a?.id===id&&a.cells?.length===30&&a.cells.every(c=>Number.isInteger(c.h)&&c.h>=0&&c.h<=3&&Object.hasOwn(B.names,c.t))&&a.bag.length===2&&a.bag.every(Number.isFinite))s=a;
  }catch{}
  selected=[7,4,13,8][id];tool=id===2?'dig':'canal';turn=0;zoom=false;
  view.build(s);refresh('Toque no mapa ou escolha o lote na lista. Confirme a obra no botão dourado.');
 }
 function draw(){view.draw(reduce.matches?0:performance.now()/1000,selected,turn,zoom)}
 function refresh(note){
  const cfg=B.levels[s.id],free=s.id===3,net=B.network(s),a=s.cells[selected],p=B.plan(s,tool,selected);
  const label=B.coord(selected),[name,w,r,tip]=B.tools[tool];
  $('h2').textContent=net.won?'Vila abastecida':cfg[0];$('#story').textContent=cfg[1];
  $('#goals').innerHTML=['Pomares','Casas','Moinhos'].map((n,i)=>'<span>'+n+' <b>'+net.scores[i]+(!free&&cfg[3][i]?' / '+cfg[3][i]:'')+'</b></span>').join('');
  $('#bag').textContent=free?'Materiais ilimitados':'Madeira '+s.bag[0]+' · Pedra '+s.bag[1];
  $('#zoom').textContent=zoom?'Mapa':'Ampliar';
  plot.value=selected;
  $('#info').textContent=B.names[a.t]+' · Altura '+a.h+(net.wet.has(selected)?' · Com água':B.isWater(a.t)?' · Seco':a.t==='orchard'?net.gardens.has(selected)?' · Irrigado':' · Seco':a.t==='home'?net.homes.has(selected)?' · Atendida':' · Sem pomar':'');
  for(const [k,b] of Object.entries(buttons))b.setAttribute('aria-pressed',k===tool);
  const costs=(p.cost||[0,0]).map((v,i)=>v?(v<0?'+':'')+Math.abs(v)+' '+['madeira','pedra'][i]:'').filter(Boolean).join(' · ');
  const built=({house:'home',mill:'mill',canal:'canal',orchard:'orchard',tree:'tree',tower:'tower',path:'path'})[tool]===a.t;
  $('#detail').textContent=built?(net.won?'Objetivos cumpridos. Continue a construir ou escolha o próximo cenário.':B.names[a.t]+' concluído. Escolha outro lote ou ferramenta.'):(costs&&!free?costs+'. ':'')+tip+(p.error?' '+p.error:'');
  $('#apply').textContent=(tool==='house'&&p.next?B.names[p.next]:name)+' em '+label;$('#apply').disabled=!!p.error;
  $('#undo').disabled=!undo.length;$('#next').hidden=!net.won;
  $('#report').textContent=note||(net.won?'Sua vila foi salva.':tool==='house'?'A casa precisa de um pomar irrigado ao lado, com diferença de até um nível.':'A água passa pelos lados dos lotes. Comece ao lado da nascente.');
  draw();
  const pins=$('#pins');pins.replaceChildren();
  if(!zoom)s.cells.forEach((c,i)=>{
   const pick=tool==='harvest'&&(c.t==='tree'||c.t==='rock')||p.missing?.[0]&&c.t==='tree'||p.missing?.[1]&&c.t==='rock';
   const eligible=tool==='mill'&&!B.plan(s,tool,i).error;
   const active=i===selected;
   if(!pick&&!eligible&&c.t!=='spring')return;
   const [x,y]=view.at(i),b=document.createElement('span');
   b.style.left=Math.max(12,Math.min(88,x))+'%';b.style.top=Math.max(6,y-(c.t==='spring'?10:7))+'%';b.className=active?'focus':c.t==='spring'?'source':'resource';
   b.textContent=c.t==='spring'?'Nascente':eligible?'Queda':c.t==='tree'?'Madeira':'Pedra';pins.append(b);
  });
 }
 function select(i){if(i<0||i>=30)return;selected=i;refresh()}
 function apply(){
  const was=B.network(s),prev=structuredClone(s);if(!B.act(s,tool,selected))return;
  undo.push(prev);if(undo.length>120)undo.shift();
  const net=B.network(s),finished=net.won&&!was.won;view.build(s);sound(finished||['house','mill','tower'].includes(tool));
  const delta=net.wet.size-was.wet.size;
  refresh(finished?'Contrato concluído! Continue a construir ou avance.':B.coord(selected)+' · '+B.names[s.cells[selected].t]+(delta?' · '+(delta>0?'+':'')+delta+' na rede de água.':' · Obra registrada.'));
  save();if(finished)try{localStorage.setItem('r7.medal.WEB-019-'+s.id,'1')}catch{}
 }
 for(const k of ['harvest','dig','raise','tree','canal','orchard','house','mill','path','tower','erase']){
  const b=document.createElement('button');b.id=k;b.textContent=B.tools[k][0];b.onclick=()=>{tool=k;refresh()};
  $(['harvest','dig','raise','tree'].includes(k)?'#land':'#works').append(b);buttons[k]=b;
 }
 for(let i=0;i<30;i++)plot.add(new Option('Lote '+B.coord(i),i));
 plot.onchange=()=>select(+plot.value);
 $('canvas').onclick=e=>select(view.pick(e));
 $('canvas').onkeydown=e=>{
  const dirs=[-6,1,6,-1],j=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
  const d=j<0?0:dirs[(j-turn+4)%4];
  if(d&&B.near(selected).includes(selected+d)){select(selected+d);e.preventDefault()}
  if(e.key==='Enter')apply();
 };
 $('#apply').onclick=apply;$('#rotate').onclick=()=>{turn=(turn+1)%4;refresh()};
 $('#zoom').onclick=()=>{zoom=!zoom;refresh()};
 $('#text').onclick=e=>{e.target.textContent=document.body.classList.toggle('big')?'A−':'A+';refresh()};
 $('#undo').onclick=()=>{s=undo.pop();view.build(s);refresh('Ação desfeita.');save()};
 $('#reset').onclick=()=>{const prev=structuredClone(s);init(s.id,false);undo.push(prev);refresh('Mapa reiniciado. Desfazer recupera a vila anterior.');save()};
 B.levels.forEach(([name],id)=>levels.add(new Option(name,id)));
 function change(id){location.hash='WEB-019/'+id;init(id)}
 levels.onchange=()=>change(+levels.value);$('#next').onclick=()=>change(s.id+1);
 window.onresize=()=>refresh();
 const id=Number(location.hash.split('/')[1]);init(B.levels[id]?id:0);
 function frame(now){if(!reduce.matches&&now-last>=40){last=now;draw()}requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
})();

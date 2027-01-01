'use strict';
(()=>{
 const $=s=>document.querySelector(s),book=$('#book'),names=['Lia','Caio'],memory=MemoriaMargens.aplicacao;
 let m,path,state,found,start,last=0,cache=[{},{}],segments=[];
 studio();
 $('#stage').insertAdjacentHTML('beforeend','<div id="air">● NO AR</div>');
 function load(){
  m=Number(location.hash.match(/^#WEB-053\/([012])$/)?.[1]||0);
  path='';found=[];
  try{
   const save=JSON.parse(localStorage.getItem('margens.v1.'+m));
   if(save&&typeof save.path==='string'&&/^[01]{0,6}$/.test(save.path))path=save.path;
   if(Array.isArray(save?.found))found=Drama.stories[m].ends.map(s=>s.split('|')[0]).filter(s=>save.found.includes(s));
  }catch{}
  render();
 }
 function render(){
  state=Drama.read(m,path);
  const s=Drama.stories[m],end=state.ending;
  if(end&&!found.includes(end))found.push(end);
  try{
   localStorage.setItem('margens.v1.'+m,JSON.stringify({path,found}));
   if(end)localStorage.setItem('r7.medal.WEB-053-'+m,'1');
  }catch{}
  $('#clock').textContent=s.time+' · '+(end?'FINAL':(path.length+1)+'/'+memory.decisoes);
  $('#who').textContent=end||names[state.actor].toUpperCase()+'  /  '+s.title;
  $('#line').textContent=state.line;
  $('#trust').textContent='Vínculo '+(state.trust>0?'+':'')+state.trust+'  ·  '+found.length+'/4 finais';
  $('#undo').disabled=!path.length;
  $('nav').replaceChildren();
  (state.choices||['Outro percurso','Próximo episódio']).forEach((label,j)=>{
   const b=document.createElement('button');
   b.innerHTML='<b>'+(j+1)+'</b>'+label;
   b.onclick=()=>{
    if(end&&j)location.hash='WEB-053/'+((m+1)%3);
    else{path=end?'':path+j;render()}
   };
   $('nav').append(b);
  });
  segments=end?[]:[[1-state.actor,state.journal.at(-1)],[state.actor,state.line]].filter(x=>x[1]).map(([id,text])=>[id,[...text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.,?!]/g,'    ')]]);
  start=performance.now();
 }
 function frame(now){
  const motion=Palco.motion,t=motion?now/1000:0;
  let elapsed=motion?Math.max(0,(now-start)/1000):20,who=state.actor,letters=[];
  for(const [id,text] of segments){
   who=id;
   if(elapsed<(text.length+4)/16){letters=text;break}
   elapsed-=(text.length+4)/16;
  }
  const reply=letters.length&&who!==state.actor;
  const caption=reply?state.journal.at(-1):state.line;
  if($('#line').textContent!==caption){
   $('#who').textContent=names[who].toUpperCase()+'  /  '+Drama.stories[m].title;
   $('#line').textContent=caption;
  }
  const pos=elapsed*16,c=letters[Math.floor(pos)]||' ';
  for(let actor=0;actor<2;actor++){
   const active=+(actor===who&&!!letters.length);
   const sound=!active||c===' '?0:/[bmp]/.test(c)?1:c==='a'?2:/[ei]/.test(c)?3:/[ou]/.test(c)?4:5;
   const mood=Math.max(-1,Math.min(1,state.trust*.24+(state.ending?Math.sign(state.trust)*.6:path?(path.endsWith('1')?-.38:.24):-.5)+(actor===state.actor?-.12:.16)));
   const stress=Math.min(1,.4-mood*.36+path.length*.06);
   const d={actor,time:t,stress,active,mood,elapsed:letters.length?elapsed:10,phase:pos%1,sound};
   const p={...acting(d),...blocking(d),...blinkCycle(d)};
   if(!motion)Object.assign(p,{y:0,lean:0,lid:0,tilt:mood*2,drop:0,gaze:2});
   for(const k in p)cache[actor][k]=motion?guardBlend({prev:cache[actor][k]??p[k],target:p[k],seconds:(now-last)/1000,rate:['lid','jaw','chin','round'].includes(k)?56:memory.resposta/2}).guard:p[k];
   pose(actor,cache[actor]);
  }
  last=now;requestAnimationFrame(frame);
 }
 function show(html){$('#book div').innerHTML=html;book.showModal()}
 $('#chapters').onclick=()=>{
  show('<h2>Episódios</h2>'+Drama.stories.map((s,i)=>'<button aria-current="'+(m===i)+'">'+s.time+' · '+s.title+'</button>').join(' ')+'<p><a href="campanhas.html#WEB-053/'+m+'">Campanha</a></p>');
  document.querySelectorAll('#book div button').forEach((b,i)=>b.onclick=()=>{book.close();location.hash='WEB-053/'+i});
 };
 $('#undo').onclick=()=>{path=path.slice(0,-1);render()};
 $('#reset').onclick=()=>{path='';render()};
 $('#log').onclick=()=>show('<h2>'+Drama.stories[m].title+'</h2>Você responde por '+names[1-state.actor]+'. As cinco primeiras decisões definem o vínculo. A última escolhe o rumo.<ol>'+state.journal.map(x=>'<li>'+x+'</li>').join('')+'</ol>Finais descobertos · '+(found.join(', ')||'nenhum'));
 onkeydown=e=>{if(!e.repeat&&!$('dialog[open]')&&['1','2'].includes(e.key))$('nav').children[+e.key-1].click()};
 onhashchange=load;load();requestAnimationFrame(frame);
})();

'use strict';
(()=>{
 const $=q=>document.querySelector(q),B=Ramal,mode=$('select'),portraitView=portrait($('#actor')),book=$('#book');
 let m,path,state;
 const key=()=> 'r7.ramal.1.'+m;
 function render(focus=true){
  state=B.read(m,path);
  const story=B.stories[m],s=state,[name,role]=B.cast[s.actor];
  try{
   localStorage.setItem(key(),JSON.stringify(path));
   if(s.end){localStorage.setItem('r7.medal.WEB-007-'+m,'1');localStorage.setItem(key()+'.final.'+path[4],'1')}
  }catch{}
  $('#name').textContent=name;$('#role').textContent=role;
  $('#scene').textContent=s.end?'DESFECHO　/　'+(path[4]+1):'ESCOLHA　0'+(path.length+1)+'　/　05';
  $('#rel').textContent='Confiança '+(s.trust>0?'+':'')+s.trust;
  $('h1').textContent=s.end||story.title;$('#speech').textContent=s.text;
  portraitView(s.actor,s.text,s.end ? .6 : Math.max(-1,Math.min(1,s.trust/2-.25)),!!s.end);
  const clues=story.facts.filter((v,j)=>s.mask&(1<<j));
  $('#trace').textContent=(clues.length?'Pistas • '+clues.join(' · '):'Você responde pela estação. Cada decisão muda o que a equipe aceita fazer.')+(path.length===4?(s.unlocked?' · Alternativa especial disponível.':' · Outra saída exige as duas pistas e confiança +2.'):'');
  $('#undo').disabled=!path.length;
  const answers=$('#answers');answers.replaceChildren();
  if(s.end){
   let count=0;
   try{for(let n=0;n<3;n++)count+=Number(!!localStorage.getItem(key()+'.final.'+n))}catch{}
   $('#trace').textContent=count?count+' de 3 finais descobertos nesta história.':'Fim da história.';
  }
  const options=s.end?['Explorar outro final','Próxima história']:s.options;
  options.forEach((v,i)=>{
   const button=document.createElement('button'),num=document.createElement('span');
   num.textContent=String(i+1);button.append(num,document.createTextNode(v));
   button.onclick=()=>{
    if(s.end){if(i===1){location.hash='WEB-007/'+((m+1)%3);return}path.pop()}
    else path.push(i);
    render();
   };
   answers.append(button);
  });
  if(focus){
   answers.firstChild.focus({preventScroll:true});
   if(innerWidth<=690)window.scrollTo(0,0);
  }
 }
 function load(){
  const n=+location.hash.split('/')[1];m=[1,2].includes(n)?n:0;mode.value=m;
  try{path=JSON.parse(localStorage.getItem(key()))||[];if(!Array.isArray(path)||path.length>5)throw Error();B.read(m,path)}catch{path=[]}
  $('#campaign').href='campanhas.html#WEB-007/'+m;render(false);
 }
 function show(reset){
  $('#ok').hidden=!reset;
  $('#book h2').textContent=reset?'Recomeçar esta história?':'Diário da estação';
  const entries=$('#entries');entries.replaceChildren();
  for(const line of reset?['O percurso atual será apagado. Os finais conquistados serão mantidos.']:state.history.map(r=>r.speaker+' — '+r.text+'\n→ '+r.choice).concat([state.end||B.cast[state.actor][0],state.text])){
   const p=document.createElement('p');p.textContent=line;entries.append(p);
  }
  book.showModal();$('#close').focus();book.scrollTop=0;
 }
 $('#undo').onclick=()=>{path.pop();render()};
 $('#diary').onclick=()=>show(false);$('#reset').onclick=()=>show(true);
 $('#ok').onclick=()=>{book.close();path=[];render()};
 $('#close').onclick=()=>book.close();
 window.addEventListener('keydown',e=>{
  if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&e.target!==mode&&/^[123]$/.test(e.key))$('#answers').children[+e.key-1]?.click();
 });
 B.stories.forEach((s,i)=>mode.add(new Option(s.title,i)));
 mode.onchange=()=>{location.hash='WEB-007/'+mode.value;mode.blur()};
 onhashchange=load;load();
})();

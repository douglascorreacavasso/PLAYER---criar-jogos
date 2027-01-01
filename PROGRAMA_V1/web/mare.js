'use strict';
(()=>{
 const B=TidesHouse,$=q=>document.querySelector(q),mode=$('select'),art=$('#art'),log=$('#log'),choices=$('#choices');
 let s,c,confirming=false;
 const key=()=> 'r7.mare.v1.'+s.m;
 function save(){try{localStorage.setItem(key(),JSON.stringify(s))}catch{}}
 function button(host,label,click){
  const b=document.createElement('button');b.textContent=label;b.onclick=click;host.append(b);return b;
 }
 function draw(text,focus){
  const active=document.activeElement?.id;
  log.textContent=text;confirming=false;
  art.style.backgroundPosition=s.room?'center bottom':'center top';
  art.setAttribute('aria-label',B.places[s.room]);
  for(const [i,id] of ['#dock','#shop'].entries()){
   $(id).classList.toggle('active',s.room===i);$(id).setAttribute('aria-pressed',String(s.room===i));
  }
  $('#bag').replaceChildren();$('#notes').replaceChildren();choices.replaceChildren();art.replaceChildren();
  const finished=s.ending>=0;
  let count=0;
  c[2].forEach(([spot,need,item,name,note],j)=>{
   if(!(s.state&(1<<j)))return;
   if(j>=2)count++;
   const b=button($(j<2?'#bag':'#notes'),name,()=>{
    if(j>=2||s.solved){log.textContent=note;return}
    s.item=s.item===j?-1:j;
    draw(s.item<0?'Objeto guardado.':name+' em mãos. Escolha um ponto para usar ou toque novamente no objeto para guardar.');
   });
   b.id='entry'+j;
   if(j<2)b.title=note;
   if(j<2)b.setAttribute('aria-pressed',String(j===s.item));
  });
  $('#count').textContent='CADERNO　'+count+' / '+B.goal;
  B.spots.forEach(([name,x,y],id)=>{
   if(B.rooms(id)!==s.room)return;
   const j=c[2].findIndex(a=>a[0]===id),done=j>=0&&!!(s.state&(1<<j));
   const b=button(art,'',()=>{
    const before=s.state,result=B.act(s,id);
    draw(name+' · '+result,before!==63&&s.state===63);
   });
   b.id='spot'+id;b.className='pin'+(done?' done':'');b.title=name;b.disabled=s.solved;
   b.style.left=x+'%';b.style.top=y+'%';
   b.setAttribute('aria-label',name+(done?' · investigado':''));
   const span=document.createElement('span');span.textContent=done?'✓':id%5+1;b.append(span);
  });
  $('#guide').disabled=s.solved;
  if(s.state===63){
   if(!s.solved){
    const title=document.createElement('strong');title.textContent=c[3];title.style.width='100%';choices.append(title);
    c[4].forEach((v,i)=>button(choices,v,()=>{
     if(i!==c[5]){log.textContent='Essa hipótese não combina com o caderno. '+c[2][5][4];return}
     s.solved=true;draw('Você desvendou o mistério. Como termina a história?',true);
    }));
   }else if(!finished){
    c[6].forEach((v,i)=>button(choices,v,()=>{
     s.ending=i;try{localStorage.setItem('r7.medal.WEB-006-'+s.m,'1')}catch{}
     draw(c[7][i],true);
    }));
   }else{
    log.textContent='Fim · '+c[7][s.ending];
    button(choices,'Outro desfecho',()=>{s.ending=-1;draw('Escolha outro destino.',true)});
    button(choices,'Próximo caso',()=>location.hash='WEB-006/'+((s.m+1)%3));
   }
  }
  if(focus)choices.querySelector('button')?.focus();
  else if(active)document.getElementById(active)?.focus({preventScroll:true});
  save();
 }
 function load(){
  const m=+location.hash.split('/')[1];s=B.init([1,2].includes(m)?m:0);
  try{
   const old=JSON.parse(localStorage.getItem(key()));
   if(old?.m===s.m&&Number.isInteger(old.state)&&old.state>=0&&old.state<=63&&[0,1].includes(old.room))s=old;
  }catch{}
  c=B.cases[s.m];mode.value=s.m;
  $('#campaign').href='campanhas.html#WEB-006/'+s.m;
  $('#case').textContent='MISTÉRIO　0'+(s.m+1);$('h1').textContent=c[0];$('#story').textContent=c[1];
  draw(s.state?'Investigação retomada. Consulte o caderno.':'Toque nos pontos para investigar. Selecione um objeto da bolsa e depois o local onde quer usá-lo.');
 }
 B.cases.forEach(([name],i)=>mode.add(new Option(name,i)));
 mode.onchange=()=>location.hash='WEB-006/'+mode.value;
 for(const [i,id] of ['#dock','#shop'].entries())$(id).onclick=()=>{
  s.room=i;draw(B.places[i]+(s.item<0?' · Examine os pontos.':' · Em mãos: '+c[2][s.item][3]));
  if(Palco.motion)art.animate([{opacity:.6},{opacity:1}],{duration:300});
 };
 $('#guide').onclick=()=>{s.item=-1;draw(B.hint(s))};
 $('#reset').onclick=()=>{
  if(confirming)return;
  confirming=true;log.textContent='Apagar o progresso deste caso?';choices.replaceChildren();
  button(choices,'Apagar e reiniciar',()=>{s=B.init(s.m);draw('Caso reiniciado.')});
  button(choices,'Cancelar',()=>draw('Progresso mantido.')).focus();
 };
 onhashchange=load;load();
})();

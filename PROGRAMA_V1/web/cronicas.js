'use strict';
(()=>{
const $=q=>document.querySelector(q),A=Archive,select=$('select');
const text=(q,t)=>$(q).textContent=t;
function choice(parent,label,fn,on=false){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;
 b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));$(parent).append(b);return b;
}
let k,m,c,ref,order,stage,answer,misses,ending,focus;
const time=t=>String(Math.floor(t/60)).padStart(2,'0')+'h'+String(t%60).padStart(2,'0');
function reset(){
 const match=/^#05\.0([1-8])\/([012])$/.exec(location.hash);
 k=match?+match[1]-1:0;m=match?+match[2]:0;
 c=A.cases[k];ref='05.0'+(k+1);select.value=k;order=[];stage=0;answer=-1;misses=0;ending=null;focus=null;
 const p=PRISMA[k],art=$('#art');
 art.style.backgroundPosition=(k%2)*100+'% '+Math.floor(k/2)*100/3+'%';
 art.style.filter='brightness('+p.gain+') contrast('+p.contrast+')';
 art.setAttribute('aria-label',c[1]+' · '+c[2]);
 text('figcaption',c[1]);text('#place',ref+'　/　'+c[2].toUpperCase());text('h1',c[0]);
 $('#campaign').href='campanhas.html#'+ref+'/'+m;
 $('nav').replaceChildren();
 A.modes.forEach((name,i)=>choice('nav',name,()=>location.hash=ref+'/'+i,i===m));
 render();
}
function render(note=''){
 $('#cards').replaceChildren();$('#answers').replaceChildren();
 const cap=m===1?4:2;
 text('#note',note);text('blockquote',stage?c[11]:'“'+c[3]+'”');
 $('#action').disabled=false;
 if(!stage){
  text('#question',[c[5],'O que aconteceu primeiro? Reconstrua os quatro registros na ordem em que ocorreram.',c[10]][m]);
  text('#progress',[(order.length+'/2 provas · Marque as duas mais relevantes e escolha sua hipótese.'),'Sequência · '+(order.map(i=>time(c[4][i][0])).join(' → ')||'Toque para ordenar.'),order.length+'/2 provas · Escolha o par que desmente o depoimento.'][m]);
  c[4].forEach(([t,title,body],i)=>{
   const n=order.indexOf(i);
   const b=choice('#cards','',()=>{
    if(n>=0)order.splice(n,1);
    else if(order.length<cap)order.push(i);
    else{text('#note','Desmarque um registro antes de escolher outro.');return}
    focus=i;render();
   },n>=0);
   const stamp=document.createElement('b'),label=document.createElement('strong'),desc=document.createElement('span');
   stamp.textContent=time(t);label.textContent=(n<0?'':(n+1)+' · ')+title;desc.textContent=body;
   b.append(stamp,label,desc);
  });
  if(!m)c[6].forEach((name,i)=>choice('#answers',name,()=>{answer=i;focus=null;render();$('#answers').children[i].focus({preventScroll:true})},answer===i));
  if(focus!==null)$('#cards').children[focus].focus({preventScroll:true});
  text('#action','Conferir');$('#action').disabled=order.length!==cap||(!m&&answer<0);
 }else if(stage===1){
  text('#question','Agora que você conhece a história, quem deve ouvi-la?');
  text('#progress','Caso resolvido · '+(misses?'Revisões '+misses:'Primeira tentativa'));
  ['Publicar no jornal da cidade','Devolver o relato em particular'].forEach((label,i)=>choice('#answers',label,()=>{
   ending=i;stage=2;
   try{localStorage.setItem('r7.medal.'+ref+'-'+m,'1');localStorage.setItem('r7.vespera.'+ref+'-'+m+'-'+ending,'1')}catch{}
   render();
  }));
  text('#action','Rever as provas');
 }else{
  text('#question',c[12+ending]);text('#progress',ending?'Final privado':'Final público');
  text('#action','Próxima história →');
  choice('#answers','Rever a decisão',()=>{stage=1;render()});
 }
}
$('#action').onclick=()=>{
 if(stage===2){location.hash='05.0'+(1+(k+1)%8)+'/'+m;return}
 if(stage===1){stage=0;render();return}
 const r=A.state(k,m,order,m===0?answer:0);
 if(r.solved){stage=1;render();return}
 misses++;
 const error=m===0?(r.sufficient?'As provas estão certas. Verifique a hipótese.':'Esses dois registros não explicam juntos a conclusão.'):m===1?'O horário na posição '+(r.errors[0]+1)+' é anterior ao da posição precedente.':'Compare os dois acontecimentos mencionados no depoimento.';
 text('#note',error);
};
A.cases.forEach((c,i)=>select.add(new Option('05.0'+(i+1)+' · '+c[0],i)));
select.onchange=()=>location.hash='05.0'+(+select.value+1)+'/'+m;
$('#reset').onclick=reset;window.onhashchange=reset;reset();
})();

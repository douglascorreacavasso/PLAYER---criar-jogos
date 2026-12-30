'use strict';
(()=>{
const games=[
 ['Estuário','Encontre os pares de flores marinhas com o menor número de tentativas.'],
 ['Maré móvel','A cada erro, a fileira da primeira carta desliza uma casa para a direita. Complete antes de 90 s.'],
 ['Duelo de bordo','Dois jogadores locais. Quem acerta marca um ponto e joga de novo. Um erro troca a vez.'],
 ['Porto Circular','Recolha toda a cidade. Comece pelos arbustos, cresça e alcance as torres.'],
 ['Reserva verde','Recolha carros e prédios sem passar pelo centro das copas. Três árvores absorvidas encerram a missão.'],
 ['Corrida das docas','Dispute o porto com dois rivais por 75 s. Engolir um rival transfere os pontos. Empates dividem a vitória.']
];
function deck(mode,n,random=Math.random){
 const cards=Array.from({length:2*n},(_,i)=>i%n);
 for(let i=cards.length-1;i;i--){
  const j=Math.floor(random()*(i+1));
  [cards[i],cards[j]]=[cards[j],cards[i]];
 }
 const d={cards,cols:n===10?5:4,open:[],found:new Set(),turn:0,points:[0,0],tries:0,time:0,end:''};
 d.pick=i=>{
  if(d.end||d.open.length>=2||d.found.has(i)||d.open.includes(i)||!Number.isInteger(i)||i<0||i>=cards.length)return;
  d.open.push(i);
  if(d.open.length===2){d.tries++;d.delay=.65}
 };
 d.step=dt=>{
  if(d.end)return;
  d.time+=dt;
  if(mode===1&&d.time>=90){d.end='Tempo esgotado';return}
  if(d.open.length!==2||(d.delay-=dt)>0)return;
  const [a,b]=d.open;
  d.open=[];
  if(cards[a]===cards[b]){
   d.points[d.turn]++;d.found.add(a);d.found.add(b);
   if(d.found.size===cards.length)d.end=mode!==2?'Coleção completa':d.points[0]===d.points[1]?'Empate':'Vitória de J'+(d.points[0]>d.points[1]?1:2);
  }else if(mode===2)d.turn=1-d.turn;
  else if(mode===1){
   const row=a-a%d.cols,slots=[];
   for(let j=row;j<row+d.cols;j++)if(!d.found.has(j))slots.push(j);
   const values=slots.map(j=>cards[j]);
   slots.forEach((j,k)=>cards[j]=values[(k+slots.length-1)%slots.length]);
  }
 };
 return d;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fits=(a,b)=>dist(a,b)+b.r<=a.r-.25;
function city(mode){
 const items=[],actors=[];
 for(let y=0;y<4;y++)for(let x=0;x<6;x++){
  const X=60+x*120,Y=45+y*120;
  const add=(dx,dy,type,r,value)=>items.push({x:X+dx,y:Y+dy,type,r,value,id:items.length});
  add(-32,-23,'tree',7,1);add(30,29,'tree',7,1);
  add(-27,28,'car',9,2);add(29,-22,'car',9,2);
  add(0,0,'tower',13+((x+y)%4)*5,8);
 }
 for(const [x,y] of [[360,225],[120,105],[600,345]].slice(0,mode===5?3:1))
  actors.push({x,y,r:13,points:0,alive:true});
 const s={items,actors,time:0,trees:0,end:''};
 function grow(a,v){a.points+=v;a.r=Math.min(mode===4?29:65,13+Math.sqrt(a.points)*3)}
 s.step=(dt,dx=0,dy=0)=>{
  if(s.end)return;
  s.time+=dt;
  const player=actors[0];
  for(const a of actors){
   if(!a.alive)continue;
   let vx=dx,vy=dy;
   if(a!==player){
    let best=Infinity;
    for(const t of items){
     if(t.gone||t.r+.25>a.r)continue;
     const cost=dist(a,t)/Math.sqrt(t.value);
     if(cost<best){best=cost;vx=t.x-a.x;vy=t.y-a.y}
    }
    if(best===Infinity){vx=player.x-a.x;vy=player.y-a.y}
   }
   const speed=dt*(a===player?135:91)/Math.max(1,Math.hypot(vx,vy));
   a.x=Math.max(0,Math.min(720,a.x+vx*speed));
   a.y=Math.max(0,Math.min(450,a.y+vy*speed));
   for(const t of items)if(!t.gone&&fits(a,t)&&(mode!==4||t.type!=="tree"||dist(a,t)<5)){
    t.gone=true;
    if(mode===4&&t.type==='tree'){
     if(++s.trees===3){s.end='Reserva perdida';return}
    }else grow(a,t.value);
   }
  }
  for(const a of actors)for(const b of actors)if(a.alive&&b.alive&&a!==b&&fits(a,b)){
   grow(a,b.points);b.points=0;b.alive=false;
  }
  if(!player.alive)s.end='Porto perdido';
  else if(items.every(t=>t.gone||(mode===4&&t.type==='tree'))||(mode===5&&s.time>=75))
   s.end=actors.some(a=>a.points>player.points)?'Fim da disputa':'Vitória';
 };
 return s;
}
if(typeof module!=='undefined'&&module.exports){module.exports={deck,city,fits};return}
const $=q=>document.querySelector(q),field=$('#field'),size=$('#size'),keys=new Set();
let ctx,mode,state,cursor=0,target=null,frame,last,acc,key;
function rect(x,y,w,h,c,r=0){
 ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function dot(x,y,r,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function line(x,y,u,v,c,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();
}
function label(t,x,y,font,c){
 ctx.font=font;ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(t,x,y);
}
function surface(w,h,paint){
 const canvas=document.createElement('canvas'),old=ctx;
 canvas.width=w*2;canvas.height=h*2;ctx=canvas.getContext('2d');ctx.scale(2,2);
 paint();ctx=old;return canvas;
}
function grain(w,h,n){
 let seed=17;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<n;i++)rect(rand()*w,rand()*h,rand()*2+.3,.65,rand()>.5?'#ffffff1e':'#08161722');
}
const felt=surface(720,450,()=>{
 const g=ctx.createRadialGradient(360,200,50,360,225,415);
 g.addColorStop(0,'#297970');g.addColorStop(1,'#0c3137');rect(0,0,720,450,g);
 for(let x=-450;x<720;x+=6)line(x,0,x+450,450,'#dfffff07');
 grain(720,450,41000);
});
const faces=Array.from({length:11},(_,i)=>surface(80,96,()=>{
 const back=i===10,gold='#ebc784',ink='#163549';
 rect(0,0,80,96,gold,8);rect(1,1,78,94,back?'#17475d':'#fff0ce',7);
 rect(4,4,72,88,back?gold:ink,5);rect(5,5,70,86,back?'#10394d':'#fff0ce',4);
 ctx.save();ctx.translate(40,48);
 if(back){
  for(let k=-3;k<=3;k++)for(let j=-4;j<=4;j++)dot(k*9,j*9,1,'#77b1aa');
  for(let k=0;k<16;k++){
   ctx.rotate(Math.PI/8);ctx.beginPath();ctx.moveTo(0,-(k%4===0?29:19));ctx.lineTo(-4,0);ctx.lineTo(4,0);ctx.fillStyle=k%2?gold:'#5aada8';ctx.fill();
  }
  dot(0,0,7,ink);dot(0,0,4,gold);
 }else{
  const color=['#c7533c','#03847c','#455fa1','#b37727','#984874'][i%5];
  for(let k=0;k<i+3;k++){
   ctx.rotate(2*Math.PI/(i+3));ctx.beginPath();ctx.ellipse(0,-14,Math.min(10,30/(i+3)),14,0,0,7);
   ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=.7;ctx.stroke();
   line(0,-7,0,-24,'#ffe4ab',1);dot(0,-21,1.3,'#fff1d4');
  }
  dot(0,0,8,ink);dot(0,0,6,gold);dot(0,0,3,color);
  label('ABCDEFGHIJ'[i],-25,-28,'bold 12px Georgia',ink);label('ABCDEFGHIJ'[i],25,37,'bold 12px Georgia',ink);
 }
 ctx.restore();grain(80,96,900);
}));
function cardPos(d,i){
 return [360+(i%d.cols-d.cols/2)*108+14,225+(Math.floor(i/d.cols)-d.cards.length/d.cols/2)*108+6];
}
function paintDeck(d,preview){
 ctx.drawImage(felt,0,0,720,450);
 d.cards.forEach((v,i)=>{
  const [x,y]=cardPos(d,i);
  if(!preview&&cursor===i)rect(x-4,y-4,88,104,'#fff7bd',11);
  rect(x+2,y+4,80,96,'#001a2680',9);
  ctx.drawImage(faces[preview?i%3===1?10:v:d.found.has(i)||d.open.includes(i)?v:10],x,y,80,96);
  if(d.found.has(i))dot(x+68,y+12,5,'#14977e');
 });
}
const roads=surface(720,450,()=>{
 rect(0,0,720,450,'#485462');
 for(let y=0;y<4;y++)for(let x=0;x<6;x++){
  const X=x*120,Y=y*120-15;
  rect(X+10,Y+10,100,100,'#253e49',10);rect(X+9,Y+8,100,100,'#efe1bd',10);
  rect(X+13,Y+12,92,92,(x+y)%3?'#b5c69a':'#97ba90',8);
  for(let k=0;k<7;k++){
   rect(X+39+k*6,Y+112,3,14,'#fffbe39a');rect(X+112,Y+39+k*6,14,3,'#fffbe39a');
  }
  for(let k=0;k<120;k+=16){rect(X+k,Y-1,9,1,'#ffcf78');rect(X-1,Y+k,1,9,'#ffcf78')}
 }
 grain(720,450,32000);
});
function paintCity(s){
 ctx.drawImage(roads,0,0,720,450);
 s.actors.forEach((a,i)=>{
  if(!a.alive)return;
  dot(a.x,a.y,a.r+3,['#ffcc64','#f57875','#779aff'][i]);dot(a.x,a.y,a.r,'#0b1522');
  dot(a.x,a.y+2,a.r*.76,'#040912');
 });
 for(const t of s.items){
  if(t.gone)continue;
  const {x,y,r,id}=t;
  if(t.type==='tree'){
   dot(x+3,y+3,7,'#25453570');dot(x,y,7,'#155951');dot(x-1,y-2,5,'#36835a');dot(x-2,y-4,3,'#8bbf55');
  }else if(t.type==='car'){
   rect(x-7,y-3,16,9,'#334451',3);rect(x-8,y-5,16,9,id%2?'#dc6147':'#ffcb60',3);
   rect(x-5,y-4,10,7,'#234154',2);rect(x-3,y-5,5,8,'#fff1c8',1);
  }else{
   const w=16+(r-13)*.68,h=r*.62;
   rect(x-w/2+4,y-5,w,w,'#17364650',2);
   rect(x-w/2,y-w/2-h,w,w+h,'#884f45',2);
   for(let j=0;j<h;j+=5)for(let k=2;k<w-2;k+=5)rect(x-w/2+k,y+w/2-j-4,3,3,'#ffdfa1');
   rect(x-w/2,y-w/2-h,w,w,'#fff2d1',2);
   rect(x-w/2+2,y-w/2-h+2,w-4,w-4,['#c56c54','#538b91','#e6a452'][id%3]);
   rect(x-4,y-h-3,8,7,'#444f58');rect(x-5,y-h-4,8,6,'#d6ded0');
  }
 }
}
function draw(){
 ctx=field.getContext('2d');ctx.setTransform(2,0,0,2,0,0);
 const s=state,sec=Math.floor(s.time);
 let hud;
 if(mode<3){
  paintDeck(s,false);
  hud=mode===2?'J1 '+s.points[0]+' × '+s.points[1]+' J2　•　Vez de J'+(s.turn+1):s.found.size/2+'/'+s.cards.length/2+' pares　•　'+s.tries+(s.tries===1?' tentativa':' tentativas')+'　•　'+(mode===1?90-sec:sec)+' s';
 }else{
  paintCity(s);
  hud=s.actors[0].points+' pts　•　'+(mode===5?'Rivais '+s.actors.slice(1).map(a=>a.points).join(' / ')+'　•　'+(75-sec)+' s':s.items.filter(t=>!t.gone&&(mode!==4||t.type!=='tree')).length+' restantes　•　'+(mode===4?s.trees+'/3 árvores':sec+' s'));
 }
 Pillars.paint(ctx);
 if($('#score').textContent!==hud)$('#score').textContent=hud;
 if(s.end){
  rect(0,0,720,450,'#001620ba');label(s.end,360,224,'bold 36px Georgia','#ffeac3');
  label('Reiniciar para jogar outra vez',360,264,'18px system-ui','#a2eacc');
  if(['Vitória','Coleção completa'].includes(s.end)){
   Pillars.finish();
   const value=mode<3?s.tries:mode===5?s.actors[0].points:Math.ceil(s.time);
   try{
    const prev=Number(localStorage.getItem(key));
    if(!prev||(mode===5?value>prev:value<prev))localStorage.setItem(key,value);
    label('Recorde · '+localStorage.getItem(key)+(mode<3?' tentativas':mode===5?' pontos':' s'),360,310,'16px system-ui','#ffce79');
   }catch{}
  }
 }
}
function point(e){
 const b=field.getBoundingClientRect();
 return {x:(e.clientX-b.left)*720/b.width,y:(e.clientY-b.top)*450/b.height};
}
field.onpointerdown=e=>{
 const p=point(e);field.focus();
 if(mode>=3){field.setPointerCapture(e.pointerId);target=p;return}
 state.cards.forEach((_,i)=>{
  const [x,y]=cardPos(state,i);
  if(p.x>=x&&p.x<x+80&&p.y>=y&&p.y<y+96){cursor=i;state.pick(i)}
 });
};
field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))target=point(e)};
field.onlostpointercapture=()=>target=null;
const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
field.onkeydown=e=>{
 const dir=directions[e.key];
 if(!dir&&![' ','Enter'].includes(e.key))return;
 e.preventDefault();
 if(mode>=3){keys.add(e.key);return}
 if(dir)cursor=(cursor+dir[0]+dir[1]*state.cols+state.cards.length)%state.cards.length;
 else if(!e.repeat)state.pick(cursor);
};
field.onkeyup=e=>keys.delete(e.key);
field.onblur=()=>{keys.clear();target=null};
function tick(now){
 acc+=Math.min(.15,(now-last)/1000);last=now;
 while(acc>=1/60){
  let x=0,y=0;
  for(const k of keys)if(directions[k]){x+=directions[k][0];y+=directions[k][1]}
  if(target&&dist(target,state.actors[0])>2){x=target.x-state.actors[0].x;y=target.y-state.actors[0].y}
  state.step(1/60,x,y);acc-=1/60;
 }
 draw();if(!state.end)frame=requestAnimationFrame(tick);
}
function start(i){
 Pillars.mount((i<3?'CARD-012-':'NEW-001-')+i%3);
 cancelAnimationFrame(frame);mode=i;cursor=0;keys.clear();target=null;
 key='player.r7.'+i+(i<3?'.'+size.value:'');
 state=i<3?deck(i,+size.value):city(i);
 $('main').hidden=true;$('#play').hidden=false;size.hidden=i>=3;
 $('#help').textContent=games[i][0]+' · '+(i<3?'Toque ou use setas e Enter. ':'Arraste ou use setas. ')+games[i][1];
 field.focus();acc=0;last=performance.now();frame=requestAnimationFrame(tick);
}
$('#reset').onclick=size.onchange=()=>start(mode);
$('#back').onclick=()=>{cancelAnimationFrame(frame);$('main').hidden=false;$('#play').hidden=true};
games.forEach(([name,desc],i)=>{
 const article=document.createElement('article');
 const cv=surface(720,450,()=>i<3?paintDeck(deck(i,i===0?8:i===1?10:6),true):paintCity(city(i)));
 article.append(cv);
 for(const [tag,text] of [['small',i<3?'CARD-012　/　MEMÓRIA':'NEW-001　/　CIDADE'],['h2',name],['p',desc],['button','Jogar →']]){
  const el=document.createElement(tag);el.textContent=text;article.append(el);
  if(tag==='button')el.onclick=()=>start(i);
 }
 $('section').append(article);
});
if(/^#[0-5]$/.test(location.hash))start(Number(location.hash.slice(1)));
})();

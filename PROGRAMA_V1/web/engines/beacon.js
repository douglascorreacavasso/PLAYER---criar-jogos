const Beacon=(()=>{
 const node=typeof module==='object';
 const {sentry:score,mortar:impact}=node?require('./aim12'):globalThis;
 const step=(node?require('../data/memoria_farol'):MemoriaFarol).aplicacao.passo;
 // Coordinates in metres on a 24 x 16 coastal shelf.
 const modes=[
 ['Maré baixa','Os saqueadores seguem a estrada do sal. Defenda a luz até o último barco partir.',
 [[0,5],[6,5],[6,12],[13,12],[13,5],[18,5],[18,10],[22,10]],[[3,7],[8,7],[9,10],[15,10],[15,3],[20,7]],3],
 ['Vento norte','Os corredores descem da serra. Use gelo nas curvas para manter o comboio seguro.',
 [[0,11],[4,11],[4,5],[10,5],[10,11],[16,11],[16,4],[21,4],[21,9]],[[2,8],[6,7],[8,10],[12,8],[14,4],[18,7]],4],
 ['Última luz','A guarda de ferro segue em formação. O morteiro atravessa a blindagem. Não deixe a chama morrer.',
 [[0,4],[5,4],[5,11],[10,11],[10,5],[15,5],[15,12],[20,12],[20,6],[22,6]],[[3,8],[7,6],[8,9],[12,8],[17,9],[18,4]],5]];
 const kinds=[['Balista',45,5,10,.55,'Alvo único'],['Gelo',55,4.3,6,.76,'Retarda grupos'],['Morteiro',75,5.8,22,1.63,'Dano em área']];
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function start(m){
  const [title,msg,path,sites,total]=modes[m],ends=[0];
  path.slice(1).forEach((b,i)=>ends.push(ends[i]+dist(path[i],b)));
  return {m,title,msg,path,sites,total,ends,length:ends.at(-1),gold:125,life:8,wave:0,state:'ready',foes:[],shots:[],towers:sites.map(()=>null),wait:0,kills:0,flare:0,time:0};
 }
 function point(s,d){
  const j=s.ends.findIndex(x=>x>d);
  if(j<1)return s.path.at(-1);
  const a=s.path[j-1],b=s.path[j],t=(d-s.ends[j-1])/(s.ends[j]-s.ends[j-1]);
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 }
 function price(s,i,k){
  const t=s.towers[i];
  if(!t)return kinds[k]?.[1]??Infinity;
  return k===4?-Math.floor(t.paid*.7):k===3&&t.level<3?35*t.level:Infinity;
 }
 function buy(s,i,k){
  const cost=price(s,i,k);
  if(!s.sites[i]||!['ready','wave'].includes(s.state)||cost>s.gold)return false;
  s.gold-=cost;
  const t=s.towers[i];
  if(k===4)s.towers[i]=null;
  else if(t){t.level++;t.paid+=cost}
  else s.towers[i]={k,level:1,paid:cost,cd:0};
  return true;
 }
 function launch(s){
  if(s.state!=='ready')return false;
  s.wave++;s.state='wave';s.wait=0;s.left=5+2*s.wave;s.flare=0;
  s.msg=s.wave===s.total?'Última onda! O capitão vem pela retaguarda.':'Avistamos invasores. Use o clarão para deter o avanço.';
  return true;
 }
 function pulse(s){
  if(s.state!=='wave'||s.flare>0||!s.foes.length)return false;
  s.flare=14;for(const e of s.foes){e.hp-=8;e.slow=2}
  return true;
 }
 const range=t=>kinds[t.k][2]+(t.level-1)*.48;
 function tick(s){
  if(s.state!=='wave')return;
  s.time+=step;s.wait-=step;s.flare=Math.max(0,s.flare-step);
  if(s.left&&s.wait<=0){
   const boss=s.wave===s.total&&s.left===1;
   const heavy=boss||s.left%(s.m===2?2:4)===0;
   const fast=!heavy&&(s.m===1||s.left%3===0);
   const hp=(20+s.wave*9+s.m*6)*(boss?4:heavy?1.58:1);
   s.foes.push({boss,heavy,fast,hp,max:hp,d:0,pos:s.path[0],slow:0,speed:heavy?2.45:fast?4.45:3.2});
   s.left--;s.wait=s.m===2?.66:.86;
  }
  for(const e of s.foes){
   if(e.hp<=0)continue;
   e.slow=Math.max(0,e.slow-step);e.v=e.speed*(e.slow?.54:1);e.d+=e.v*step;e.pos=point(s,e.d);
   if(e.d>=s.length)s.life=Math.max(0,s.life-(e.boss?4:e.heavy?2:1));
  }
  s.foes=s.foes.filter(e=>e.d<s.length);
  s.towers.forEach((t,i)=>{
   if(!t||(t.cd-=step)>0)return;
   const origin=s.sites[i];let best=-1,target;
   for(const e of s.foes){
    if(e.hp<=0)continue;
    const {score:n}=score({distance:dist(origin,e.pos)/32,reach:range(t)/32,progress:e.d/s.length,armor:+e.heavy});
    if(n>best){best=n;target=e}
   }
   if(!target)return;
   const k=t.k,span=k===2?.55:.17;
   s.shots.push({k,origin,target,end:point(s,target.d+span*target.v),age:0,span,damage:kinds[k][3]*(1+(t.level-1)*.78)});
   t.cd=kinds[k][4];
  });
  for(const a of s.shots){
   if(a.age<a.span&&a.k!==2)a.end=a.target.pos;
   a.age+=step;
   if(a.done||a.age<a.span)continue;
   a.done=true;
   for(const e of s.foes){
    const radius=dist(e.pos,a.end)/(a.k===2?2.6:1.9);
    if(a.k===0?e!==a.target:radius>1)continue;
    if(a.k===1)e.slow=Math.max(e.slow,1.6);
    e.hp-=a.damage*(a.k===2?impact({phase:1,radius}).power:e.heavy?.57:1);
   }
  }
  s.shots=s.shots.filter(a=>a.age<a.span+.21);
  s.foes=s.foes.filter(e=>{if(e.hp>0)return true;s.gold+=e.heavy?6:4;s.kills++;return false});
  if(!s.life){s.state='lost';s.msg='A luz se apagou. Tente concentrar o fogo nas curvas.'}
  else if(!s.left&&!s.foes.length){
   s.shots=[];s.gold+=22;s.state=s.wave===s.total?'won':'ready';
   s.msg=s.state==='won'?['Os barcos cruzaram a barra. A luz ainda brilha.','O comboio chegou ao porto com as velas intactas.','A guarda recuou. A última família está a salvo.'][s.m]:'A costa está livre por enquanto. Reforce as torres.';
  }
 }
 return {modes,kinds,start,price,buy,launch,pulse,range,tick,point,step,dist};
})();
if(typeof module==='object')module.exports=Beacon;

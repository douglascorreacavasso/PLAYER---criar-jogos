const Fronts=(()=>{
 const node=typeof module==='object',M=node?require('./trinca'):globalThis;
 const dt=(node?require('../data/memoria_trinca'):MemoriaTrinca).aplicacao.passo;
 const games=[
 ['WEB-013','Marés de Jade',['O canal','A contracorrente','Coração de coral']],
 ['WEB-047','Passo dos Grifos',['A travessia','O desfiladeiro','As ruínas']],
 ['WEB-050','Vila do Cobre',['A colheita','As fundições','O último sino']]];
 const xy=p=>[3+(p%7)*2.78+(Math.floor(p/7)%2)*1.39,2.35+Math.floor(p/7)*2.36];
 const cells=Array.from({length:35},(_,p)=>p);
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const near=cells.map(p=>cells.filter(q=>q!==p&&distance(xy(p),xy(q))<2.9));
 function unit(s,team,x,z,hp,role='soldier'){
  const u={id:s.seq++,team,x,z,hp,max:hp,role,cd:0,swing:0,dir:team?-1:1};
  s.units.push(u);return u;
 }
 function start(g,m){
  const s={g,m,state:'play',units:[],fx:[],seq:0,time:0,turn:1,limit:12-m,msg:'',step:0};
  if(g===0){
   Object.assign(s,{life:[125,90+m*25],wave:0,pulse:0,heal:0,level:1,xp:0,revive:0,clock:125});
   for(const side of [0,1]){
    for(const z of [4,10])unit(s,side,side?17:7,z,70+side*m*23,'tower');
    const h=unit(s,side,side?20:4,side?10:4,side?56+8*m:78,'hero');
    h.goal=[side?2:4,h.z];if(!side)s.hero=h;
   }
   s.msg=['Os corsários fecharam o canal. Abra uma rota e destrua o núcleo rubro.','O rival recebe reforços ao norte. Procure a rota mais fraca.','Duas torres blindadas guardam o coral. Derrube uma e ataque por essa rota.'][m];
  }else if(g===1){
   s.rocks=[[3,10,24,31],[8,10,17,22,26],[2,11,16,18,25,32]][m];
   s.cover=[7,9,12,15,19,23,27,30].filter(p=>!s.rocks.includes(p));
   for(const [j,p] of [14,0,28,20,6,34,...(m?[13]:[]),...(m===2?[33]:[])].entries()){
    const u=unit(s,+(j>=3),...xy(p),j<3?[21,16,17][j]:9+m,j===1||j===4?'archer':'soldier');
    Object.assign(u,{p,range:u.role==='archer'?2:1,atk:j<3?[8,6,7][j]:4,acted:false});
   }
   s.active=s.units[0];s.msg=['A caravana precisa da passagem. Vença a patrulha antes do anoitecer.','Os batedores fecharam a ravina. Reúna os três aliados sob cobertura.','O último destacamento guarda as ruínas. Use os arqueiros para apoiar o avanço.'][m];
  }else{
   Object.assign(s,{wood:26,food:25,farm:4,workers:6,wall:72,max:100,wave:0,next:14,remaining:0,spawn:0,total:3+m,watch:false,order:14,clock:0});
   unit(s,0,8,7,28);
   s.msg=['A mina reabriu. Proteja a vila enquanto o minério segue para o porto.','A fundição atraiu saqueadores. Reforce a muralha e guarneça a estrada.','O sino tocou pela última vez. Mantenha o portão de pé até a evacuação.'][m];
  }
  return s;
 }
 function hit(s,a,b,n,cover=0){
  const damage=M.clash({power:n/20,cover}).damage;
  b.hp=Math.max(0,b.hp-damage);a.swing=.34;a.dir=b.x<a.x?-1:1;
  s.fx.push({x:a.x,z:a.z,u:b.x,v:b.z,team:a.team,age:0});
  if(!b.hp&&s.g===0&&!a.team){
   s.xp++;s.level=Math.min(4,1+Math.floor(s.xp/3));
  }
 }
 function finish(s,win){
  s.state=win?'won':'lost';
  s.msg=win?['O canal está livre. A frota pode voltar para casa.','O passo foi retomado. A caravana atravessou a serra.','O sino voltou a tocar. Os moradores estão a salvo.'][s.g]:['O canal foi tomado. Tente acompanhar a onda aliada.','A patrulha fechou o passo. Mantenha o grupo unido.','O portão cedeu. Reforce a defesa antes da próxima onda.'][s.g];
 }
 function walk(u,x,z,speed){
  const d=Math.hypot(x-u.x,z-u.z);
  u.speed=d>.04?speed:0;
  if(!d)return;
  if(Math.abs(x-u.x)>.02)u.dir=Math.sign(x-u.x);
  const f=Math.min(1,speed*dt/d);u.x+=(x-u.x)*f;u.z+=(z-u.z)*f;
 }
 function closest(s,u,range){
  let best=null;
  for(const v of s.units)if(v.hp&&u.team!==v.team){
   const d=Math.hypot(u.x-v.x,u.z-v.z);
   if(d<=range){best=v;range=d}
  }
  return best;
 }
 function arena(s){
  s.clock-=dt;s.wave-=dt;s.heal-=dt;s.pulse-=dt;
  if(s.wave<=0){
   s.wave=6-s.m*.4;
   for(const t of [0,1])for(const z of [4,10])unit(s,t,t?21:3,z,21+t*s.m*2);
   if(s.m)unit(s,1,22,4.72,17+5*s.m);
  }
  for(const u of s.units){
   const hero=u.role==='hero',tower=u.role==='tower',t=u.team;
   if(!u.hp){
    if(hero&&(u.respawn=(u.respawn??6)-dt)<=0){
     u.x=t?21:3;u.z=t?10:4;u.hp=u.max;u.respawn=6;
     u.goal=[t?2:3,u.z];
    }
    continue;
   }
   const range=tower?4.1:hero?2.85:1.45;
   const lane=u.z<7?4:10;
   const target=closest(s,u,range);

   const end=t?2:22,base=Math.abs(u.x-end)<2.6&&!s.units.some(v=>v.team!==t&&v.role==='tower'&&v.hp&&v.z===lane);
   const moving=hero&&!t&&Math.hypot(u.goal[0]-u.x,u.goal[1]-u.z)>.06;
   u.speed=0;
   if(moving){
    const blocked=u.goal[0]>16&&s.units.some(v=>v.team&&v.hp&&v.role==='tower'&&v.z===lane);
    if(Math.abs(u.goal[1]-u.z)>.04){
     const guarded=s.units.some(v=>v.hp&&v.team&&v.role==='tower'&&v.z===u.goal[1]);
     const cross=u.x<9.5?4:u.x<17.5||guarded?15:20;
     if(Math.abs(cross-u.x)>.04)walk(u,cross,u.z,5.6);
     else walk(u,cross,u.goal[1],5.6);
    }else if(!blocked||u.x<15.8)walk(u,blocked?Math.min(15.9,u.goal[0]):u.goal[0],u.goal[1],5.6);
    else u.goal=[u.x,u.z];
   }
   else if(target||base){
    if(u.cd<=0){
     const n=tower?9+t*s.m:hero?t?7+s.m:11+s.level*2:4;
     if(target)hit(s,u,target,n,target.role==='tower'?.42:0);
     else{s.life[1-t]=Math.max(0,s.life[1-t]-n);u.swing=.34;u.dir=t?-1:1}
     u.cd=tower?1.05:.85;
    }
   }else if(!tower&&(t||!hero))walk(u,end,u.z,hero?2.65:1.7);
   if(hero&&t&&u.hp<14&&u.x>9&&!target)walk(u,22,u.z,3);
  }
  // Split coincident squads along the width of each lane.
  const troops=s.units.filter(u=>u.hp&&u.role==='soldier');
  for(let i=0;i<troops.length;i++)for(let j=0;j<i;j++){
   const a=troops[i],b=troops[j];
   if(a.team!==b.team||Math.abs(a.x-b.x)>.82||Math.abs(a.z-b.z)>.74)continue;
   const center=a.z<7?4:10,sign=a.z>b.z?1:-1;
   a.z=Math.max(center-.8,Math.min(center+.8,a.z+sign*dt));
   b.z=Math.max(center-.8,Math.min(center+.8,b.z-sign*dt));
  }
  s.units=s.units.filter(u=>u.hp||u.role==='hero');
  if(s.life.includes(0)||s.clock<=0)finish(s,s.life[1]===0&&s.life[0]>0);
 }
 function routes(s,u,occupied=true){
  const paths={[u.p]:[u.p]},queue=[u.p];
  for(const p of queue)for(const q of near[p]){
   if(q in paths||s.rocks.includes(q)||occupied&&s.units.some(v=>v.hp&&v.p===q))continue;
   paths[q]=paths[p].concat(q);queue.push(q);
  }
  return paths;
 }
 function targets(s,u){
  const paths=routes(s,u,false);
  return s.units.filter(v=>v.hp&&v.team!==u.team&&paths[v.p]?.length<=u.range+1).sort((a,b)=>a.hp-b.hp);
 }
 function travel(u,path){
  u.p=path.at(-1);u.route=path.slice(1).map(xy);[u.x,u.z]=xy(u.p);
 }
 function strike(s,u,v){
  if(v)hit(s,u,v,u.atk,s.cover.includes(v.p)?.8:0);
 }
 function endTurn(s){
  for(const u of s.units.filter(x=>x.team&&x.hp)){
   if(!targets(s,u).length){
    const paths=routes(s,u);
    const best=Object.values(paths).sort((a,b)=>a.length-b.length).find(a=>targets(s,{...u,p:a.at(-1)}).length);
    if(best)travel(u,best.slice(0,3));
   }
   strike(s,u,targets(s,u)[0]);
  }
  for(const u of s.units)u.acted=false;
  s.turn++;
  if(s.turn>s.limit||!s.units.some(u=>!u.team&&u.hp))finish(s,false);
 }
 function tactic(s,p){
  const a=s.active,v=s.units.find(u=>u.hp&&u.p===p);
  if(v&&!v.team&&v!==a&&!v.acted){s.active=v;return true}
  if(v?.team){
   if(!targets(s,a).includes(v))return false;
   strike(s,a,v);
  }else if(p===a.p){
   a.hp=Math.min(a.max,a.hp+4);
  }else{
   const path=routes(s,a)[p];if(!path||path.length>4)return false;
   travel(a,path);strike(s,a,targets(s,a)[0]);
  }
  a.acted=true;
  if(!s.units.some(u=>u.team&&u.hp)){finish(s,true);return true}
  if(!s.units.some(u=>!u.team&&u.hp&&!u.acted))endTurn(s);
  s.active=s.units.find(u=>!u.team&&u.hp&&!u.acted);
  if(s.state==='play')s.msg='Mova até três áreas. Ao parar, a unidade ataca o inimigo mais ferido ao alcance.';
  return true;
 }
 function village(s){
  if(s.step%60===0){
   s.food=M.reserve({stock:s.food/200,workers:s.farm/8}).total;
   s.wood=M.reserve({stock:s.wood/200,workers:(s.workers-s.farm)/8}).total;
  }
  s.next-=dt;s.spawn-=dt;
  if(s.next<=0&&s.wave<s.total){
   s.wave++;s.next=17;s.remaining=2+s.wave+Math.floor(s.m/2);s.spawn=0;
   s.msg='Ataque '+s.wave+' de '+s.total+'! Defenda o portão.';
  }
  if(s.remaining&&s.spawn<=0){
   unit(s,1,23,6.3+(s.remaining%3)*.7,18+2*s.wave+2*s.m);s.spawn=1.04;s.remaining--;
  }
  for(const u of s.units){
   if(!u.hp)continue;
   const tower=u.role==='tower',v=closest(s,u,tower?6:1.65);u.speed=0;
   if(v){
    if(u.cd<=0){hit(s,u,v,tower?13:u.team?5:10);u.cd=tower?.9:1}
   }else if(u.team){
    if(u.x>5.8)walk(u,5.5,u.z,2.1);
    else if(u.cd<=0){s.wall=Math.max(0,s.wall-7);u.cd=1;u.swing=.34}
   }else if(!tower){
    const enemy=closest(s,u,4.7);
    walk(u,enemy?enemy.x:s.order-(u.id%3)*.84,enemy?enemy.z:6.3+(u.id%3)*.7,3.25);
   }
  }
  s.units=s.units.filter(u=>u.hp);
  if(!s.wall)finish(s,false);
  else if(s.wave===s.total&&!s.remaining&&!s.units.some(u=>u.team))finish(s,true);
 }
 function action(s,k,p){
  if(s.state!=='play')return false;
  if(s.g===1)return tactic(s,p);
  if(s.g===0){
   const a=s.hero;if(!a.hp)return false;
   if(k==='move'&&p[0]>=2&&p[0]<=22&&[4,10].includes(p[1]))a.goal=p;
   else if(k==='pulse'&&s.pulse<=0){
    for(const u of s.units)if(u.hp&&u.team&&Math.hypot(u.x-a.x,u.z-a.z)<4.6)hit(s,a,u,20,u.role==='tower'?.35:0);
    s.pulse=6;
   }else if(k==='heal'&&s.heal<=0&&a.hp<a.max){a.hp=Math.min(a.max,a.hp+35);s.heal=12}
   else return false;
   return true;
  }
  if(k==='train'&&s.food>=30&&s.wood>=8&&s.units.filter(u=>!u.team).length<9){
   s.food-=30;s.wood-=8;unit(s,0,5,7,38);
  }else if(k==='watch'&&!s.watch&&s.wood>=48){s.watch=true;s.wood-=48;unit(s,0,9,5,99,'tower')}
  else if(k==='repair'&&s.wood>=22&&s.wall<100){s.wood-=22;s.wall=Math.min(100,s.wall+32)}
  else if(k==='farm'&&s.farm<s.workers)s.farm++;
  else if(k==='wood'&&s.farm>0)s.farm--;
  else if(k==='order'&&p>=7&&p<=20)s.order=p;
  else return false;
  return true;
 }
 function tick(s){
  if(s.state!=='play')return;
  s.time+=dt;s.step++;
  s.fx=s.fx.filter(f=>(f.age+=dt)<.34);
  for(const u of s.units){u.cd-=dt;u.swing=Math.max(0,u.swing-dt)}
  if(!s.g)arena(s);else if(s.g===2)village(s);
 }
 return {games,dt,xy,cells,near,start,tick,action,routes,targets};
})();
if(typeof module==='object')module.exports=Fronts;

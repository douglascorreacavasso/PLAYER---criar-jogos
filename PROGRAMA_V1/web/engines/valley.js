const Valley=(()=>{
 const modes=[
 ['A ponte','A muralha caiu. Elimine os invasores antes que cheguem ao vale.',[2,8,20,26],[5,17],10],
 ['Os pinheiros','Os arqueiros ocupam a trilha. Use os pinheiros para reduzir o dano.',[7,9,19,21],[4,16,28],12],
 ['Último portão','A guarda de ferro chegou. Derrube os três capitães em dez rodadas.',[3,10,22,27],[5,11,29],10]];
 const names=['Mira','Dário'],forest=[1,6,14,15,23,25];
 const dist=(a,b)=>Math.abs(a%6-b%6)+Math.abs(Math.floor(a/6)-Math.floor(b/6));
 function start(m){
  return {m,round:1,active:0,status:'play',msg:modes[m][1],h:[{p:12,hp:10},{p:24,hp:12}],e:modes[m][3].map((p,i)=>({p,hp:m===2?7:6,range:m===1&&i!==1?2:1}))};
 }
 function flood(s,p,steps=30,terrainOnly=false){
  const block=new Set([...modes[s.m][2],...[...s.h,...s.e].filter(x=>x.hp).map(x=>x.p)]);
  if(terrainOnly){block.clear();for(const rock of modes[s.m][2])block.add(rock)}
  const routes={[p]:[p]},cells=[p],cost={[p]:0};
  for(const x of cells)if(cost[x]<steps)for(const y of [x+1,x-1,x+6,x-6]){
   if(y<0||y>=30||dist(x,y)!==1||block.has(y)||y in cost)continue;
   cells.push(y);routes[y]=routes[x].concat(y);cost[y]=cost[x]+1;
  }
  return {cells,routes};
 }
 const reach=(s,p,steps)=>flood(s,p,steps).cells;
 const path=(s,a,b)=>flood(s,a).routes[b]||[];
 const inRange=(s,a,b,r)=>dist(a,b)<=r&&flood(s,a,r,true).cells.includes(b);
 const alive=units=>units.filter(x=>x.hp);
 const nearest=(p,units)=>alive(units).sort((a,b)=>dist(p,a.p)-dist(p,b.p)||a.hp-b.hp)[0];
 function move(s,to){
  if(s.status!=='play')return false;
  const i=s.active,h=s.h[i];
  if(!reach(s,h.p,2).includes(to))return false;
  s.events=[];const route=path(s,h.p,to);
  const waited=to===h.p;
  h.p=to;
  const range=i?1:2,target=nearest(to,s.e.filter(x=>inRange(s,to,x.p,range)));
  const hurt=target?(i?5:3):0;
  s.events.push({id:i,route,hit:target?.p});
  if(target)target.hp=Math.max(0,target.hp-hurt);
  if(waited&&!hurt)h.hp=Math.min(i?12:10,h.hp+2);
  s.msg=names[i]+(hurt?' acertou o inimigo (−'+hurt+').':waited?' recuperou forças.':' avançou.');
  if(!alive(s.e).length){s.status='won';s.msg=['A ponte está livre. A caravana pode passar.','A trilha voltou aos guardas.','O portão resistiu até a chegada da cavalaria.'][s.m];return true}
  if(!i&&s.h[1].hp){s.active=1;return true}
  let loss=0;
  for(const enemy of alive(s.e)){
   if(!alive(s.h).length)break;
   const {cells,routes}=flood(s,enemy.p);
   const aim=p=>nearest(p,s.h.filter(x=>inRange(s,p,x.p,enemy.range)));
   const goal=cells.find(aim);
   const route=goal===undefined?[enemy.p]:routes[goal].slice(0,2);
   enemy.p=route.at(-1);
   const victim=aim(enemy.p);
   s.events.push({id:2+s.e.indexOf(enemy),route,hit:victim?.p});
   if(victim){
    const hit=forest.includes(victim.p)?1:2;
    victim.hp=Math.max(0,victim.hp-hit);loss+=hit;
   }
  }
  if(loss)s.msg+=' Contra-ataque (−'+loss+').';
  if(!alive(s.h).length||s.round===modes[s.m][4]){s.status='lost';s.msg='A guarda recuou. Tente aproximar os dois aliados.';return true}
  s.round++;s.active=s.h[0].hp?0:1;return true;
 }
 return {modes,names,dist,start,path,inRange,reach,move,forest};
})();
if(typeof module==='object')module.exports=Valley;

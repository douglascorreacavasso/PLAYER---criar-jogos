const assert=require('node:assert/strict'),fs=require('fs');
const {start,reach,move,modes,dist}=require('../web/engines/valley');
let seed=1;
const results=modes.map(([title],m)=>{
 let wins=0,losses=0,route,checks=0;
 for(let j=0;j<300;j++){
  const s=start(m),path=[];
  while(s.status==='play'){
   const i=s.active,p=s.h[i].p,options=reach(s,p,2);
   assert(!move(s,-1));assert(!move(s,s.e.find(x=>x.hp).p));
   const rank=x=>Math.abs(Math.min(...s.e.filter(e=>e.hp).map(e=>dist(x,e.p)))-(i?1:2));
   options.sort((a,b)=>rank(a)-rank(b));
   const to=options[j<30?0:Math.floor((seed=seed*16807%2147483647)/2147483647*options.length)];
   assert(move(s,to));
   for(const {route,hit,id} of s.events){
    assert(route.length<=(id<2?3:2));
    route.forEach((x,j)=>{assert(!modes[m][2].includes(x));if(j)assert.equal(dist(x,route[j-1]),1)});
    if(hit!==undefined)assert(require('../web/engines/valley').inRange(s,route.at(-1),hit,id<2?(id?1:2):s.e[id-2].range));
   }checks++;path.push(to);
   const occupied=[...s.h,...s.e].filter(x=>x.hp).map(x=>x.p);
   assert.equal(occupied.length,new Set(occupied).size);assert(path.length<=24);
  }
  if(s.status==='won'){wins++;if(!route||route.length>path.length)route=path}else losses++;
  assert(!move(s,0));
 }
 assert(wins&&losses,title);return {title,wins,losses,checks,route};
});
console.log(results);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/vale.json',JSON.stringify(results,null,2)+'\n');

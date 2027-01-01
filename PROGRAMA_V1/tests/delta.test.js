const assert=require('node:assert/strict'),fs=require('fs');
const {modes,start,ids,near,legal,act}=require('../web/engines/delta');
for(const i of ids)for(const j of near(i))assert(near(j).includes(i));
let seed=901;
const results=modes.map(([title],m)=>{
 let wins=0,losses=0,route,checks=0;
 for(let n=0;n<400;n++){
  const s=start(m),path=[];
  while(s.status==='play'){
   const choices=ids.filter(i=>legal(s,i));
   const rank=i=>s.owner[i]===2?-40:s.owner[i]===1?9:!s.seen[i]?14:m===2?-i%7*2+Math.abs(2-Math.floor(i/7))*.4:s.land[i]===2?-2:0;
   choices.sort((a,b)=>rank(a)-rank(b));
   const i=choices[n<80?0:Math.floor((seed=seed*16807%2147483647)/2147483647*choices.length)];
   assert(!act(s,-1));assert(act(s,i));path.push(i);checks++;
   assert(Math.min(s.food,s.coins,s.guard)>=0);assert(path.length<=modes[m][2]);
  }
  if(s.status==='won'){wins++;if(!route||path.length<route.length)route=path}else losses++;
  assert(!act(s,14));
 }
 assert(wins&&losses,title);return {title,wins,losses,checks,route};
});
console.log(results);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/estuario.json',JSON.stringify(results,null,2)+'\n');

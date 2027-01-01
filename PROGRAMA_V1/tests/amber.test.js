const assert=require('node:assert/strict'),fs=require('fs');
const {start,modes,move,intent}=require('../web/engines/amber');
const results=modes.map(([title],m)=>{
 let wins=0,losses=0,checks=0;
 const seen=new Set();
 let route;
 function walk(s,path=[]){
  assert(s.hp.every(v=>v>=0&&v<=90)&&s.mana>=0&&s.mana<=6);
  if(s.status!=='play'){
   assert(!move(s,0));if(s.status==='won'){wins++;if(!route||path.length<route.length)route=path}else losses++;return;
  }
  if(s.turn>=9)return;
  const hash=[s.hp,s.turn,s.actor,s.boss,s.mana].join();
  if(seen.has(hash))return;
  seen.add(hash);
  for(let i=0;i<4;i++){
   const x=structuredClone(s);
   if(move(x,i)){checks++;if(x.last.stop)assert.deepEqual(x.last.hit,[0,0]);walk(x,[...path,i+1])}
   else assert.deepEqual(x,s);
  }
 }
 walk(start(m));
 const s=start(m);
 assert(route,title);
 for(const key of route)assert(move(s,key-1));
 assert.equal(s.status,'won');assert(wins&&losses);
 return {title,checks,wins,losses,route};
});
console.log(results);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/orla.json',JSON.stringify(results,null,2)+'\n');

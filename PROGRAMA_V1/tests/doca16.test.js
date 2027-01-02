const B=require('../web/engines/doca16'),assert=require('node:assert/strict');
const results=B.levels.map((_,m)=>{
 const s=B.create(m),stats={name:s.name,routes:0,tests:0,wins:0,byMachine:[0,0,0]};
 assert(!B.link(s,s.rocks[0]));assert(!B.link(s,s.stops.at(-1)));
 function visit(){
  if(B.complete(s)){
   stats.routes++;
   for(let k=0;k<s.stops.length-1;k++){
    s.boost=k?s.stops[k]:-1;
    const r=B.run(s);stats.tests++;
    while(r.status==='running'){
     B.step(s,r);
     assert.equal(r.done+r.items.length,r.sent);
     assert.equal(new Set(r.items.map(p=>p.pos)).size,r.items.length);
     r.items.forEach((p,i)=>{assert.equal(p.id,r.done+i+1);assert(p.pos>=0&&p.pos<s.path.length-1)});
    }
    if(r.status==='won'){
     stats.wins++;stats.byMachine[k]++;
     if(!stats.path||stats.path.length>s.path.length)Object.assign(stats,{path:[...s.path],boost:s.boost,ticks:r.tick});
    }
   }
   return;
  }
  for(let i=0;i<30;i++)if(B.link(s,i)){visit();s.path.pop()}
 }
 visit();console.log(stats);assert(stats.wins>0);
 return stats;
});
if(process.argv.includes('--save'))require('fs').writeFileSync('experiencias/oficina16.json',JSON.stringify(results,null,2)+'\n');

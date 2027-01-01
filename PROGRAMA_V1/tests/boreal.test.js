const assert=require('node:assert/strict'),fs=require('fs');
const {create,tick,safe,command,modes}=require('../web/engines/boreal');
const results=modes.map(([title],m)=>{
 const run=(bot,idle)=>{
  const s=create(m);s.state='live';
  for(let i=0;i<3000&&s.state==='live';i++){
   if(!idle)for(let j=0;j<(bot?1:2);j++){
    command(s,j,safe(s));command(s,j,3);
    assert(!command(s,j,3));
   }
   tick(s,1/60,bot);
   assert(s.h.every(a=>a.hp>=0&&a.hp<=100&&a.energy<=4&&a.x>=0&&a.x<=2));
  }
  assert.equal(s.state,idle?'lost':'won');return s.wave;
 };
 const a=create(m);a.state='live';a.h[1].hp=0;
 assert(command(a,0,4)&&a.h[1].hp===36);assert(!command(a,1,9));
 return {title,solo:run(true,false),duo:run(false,false),idle:run(false,true)};
});
console.log(results);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/vigilia.json',JSON.stringify(results,null,2)+'\n');

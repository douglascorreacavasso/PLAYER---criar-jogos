const assert=require('node:assert/strict'),fs=require('fs');
const {create,modes,play,tick}=require('../web/engines/lunar');
const {passo}=require('../web/data/memoria_sal').aplicacao;
const results=modes.map(([title],m)=>{
 const failed=create(m);play(failed,0);
 for(let i=0;i<1800;i++)tick(failed,passo);
 assert.equal(failed.status,'lost');
 const guard=create(m);play(guard,0);guard.clock=.2;play(guard,1);
 for(let i=0;i<20;i++)tick(guard,passo);
 assert.equal(guard.hp,100);
 const hp=[];
 for(let route=0;route<9;route++){
  const s=create(m);play(s,0);
  for(let i=0;i<6000;i++){
   if(s.status==='loot')play(s,s.level===1?route%3:Math.floor(route/3));
   if(!s.action&&!s.guard){
    if(s.clock<.5)play(s,1);
    else if(s.clock>1.03)play(s,s.energy>=60?2:0);
   }
   tick(s,passo);
   if(s.status==='won')break;
  }
  assert.equal(s.status,'won');hp.push(s.hp);
 }
 return {title,hp,defeat:failed.status,guard:guard.hp};
});
console.log(results);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/sal.json',JSON.stringify(results,null,2)+'\n');

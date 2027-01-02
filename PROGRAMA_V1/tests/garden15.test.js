const B=require('../web/engines/garden15'),assert=require('node:assert/strict'),fs=require('fs');
let seed=321;
const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
const results=B.modes.map(([name,,goal,,forecast],m)=>{
 let wins=0,best=Infinity,plan=null;
 for(let j=0;j<200;j++){
  const s=B.start(m),actions=[];
  function play(k,i){
   if(B.act(s,k,i))actions.push([k,i]);
   assert(s.energy>=0&&s.cash>=0&&s.tank>=0&&s.day<=forecast.length);
   for(const b of s.beds)assert(b.wet>=0&&b.wet<=2&&(b.k<0||b.age<=B.cycles[b.k]));
  }
  while(s.state==='play'){
   const ids=s.beds.map((_,i)=>i);
   for(const i of ids)if(B.ready(s.beds[i]))play(4,i);
   if(j>140&&s.day===1)play('pump');
   const order=j===0?[2,1,0]:[[2,1,0],[1,2,0],[0,1,2]][rand(3)];
   for(const i of ids)if(!s.beds[i].wet)play(3,i);
   for(const k of order){
    let need=goal[k]-s.stock[k]-s.beds.filter(b=>b.k===k).length;
    for(const i of ids){
     if(need<=0||s.energy<(B.today(s)==='R'?1:2))break;
     if(s.beds[i].k>=0||s.cash<B.crops[k][1]||j>0&&rand(230)<j)continue;
     play(k,i);need--;play(3,i);
    }
   }
   if(j>0&&rand(225)<j)play('sleep');
   play('sleep');
   assert(actions.length<120);
  }
  if(s.state==='won'){wins++;if(actions.length<best){plan=actions;best=actions.length}}
  assert(!B.act(s,4,0));
 }
 console.log(name,wins,plan?.length);assert(wins&&wins<200);
 return {name,wins,losses:200-wins,plan};
});
const s=B.start(0),copy=structuredClone(s);
assert(!B.act(s,2,0));assert(!B.act(s,3,99));assert.deepEqual(s,copy);
B.act(s,'sleep');assert.equal(s.beds[2].age,2);B.act(s,'sleep');assert.equal(s.beds[2].age,3);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/safra.json',JSON.stringify(results,null,2)+'\n');

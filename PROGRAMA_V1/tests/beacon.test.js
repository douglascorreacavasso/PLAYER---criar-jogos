const assert=require('node:assert/strict'),B=require('../web/engines/beacon'),fs=require('fs');
let seed=13;
const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
const results=B.modes.map(([title],m)=>{
 const s=B.start(m);let clearance=100;
 for(const site of s.sites)for(let d=0;d<=s.length;d+=.05)clearance=Math.min(clearance,B.dist(B.point(s,d),site));
 assert(clearance>1.65);
 assert(B.buy(s,0,0));assert(B.buy(s,0,3));assert(B.buy(s,0,4));assert.equal(s.gold,101);
 let wins=0,losses=0,plan,best=-1;
 for(let j=0;j<100;j++){
  const x=B.start(m),moves=[];
  while(x.state==='ready'){
   const choices=[];
   for(let z=0;z<22&&j;z++){
    const i=rand(6),k=x.towers[i]?3:rand(3);
    if(B.buy(x,i,k))choices.push([i,k]);
   }
   moves.push(choices);assert(B.launch(x));assert(!B.launch(x));
   for(let n=0;x.state==='wave';n++){
    assert(n<6000);B.tick(x);
    if(j&&x.foes.length>=5)B.pulse(x);
    assert(x.gold>=0&&x.life>=0);
   }
  }
  if(!j)assert.equal(x.state,'lost');
  if(x.state==='won'){wins++;if(x.life>best){plan=moves;best=x.life}}else losses++;
 }
 console.log({title,wins,losses,best,plan:JSON.stringify(plan)});
 assert(wins&&losses);
 return {title,wins,losses,best,plan,clearance:+clearance.toFixed(2)};
});
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/farol.json',JSON.stringify(results,null,2)+'\n');

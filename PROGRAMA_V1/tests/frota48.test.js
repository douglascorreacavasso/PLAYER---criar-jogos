const B=require('../web/engines/frota48'),assert=require('node:assert/strict');
let seed=16;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const results=B.levels.map((_,id)=>{
 const stats={id,wins:0,tests:1000};let best=-1;
 for(let k=0;k<1000;k++){
  const s=B.start(id),plan=[];let total=B.sum(s.queue);
  assert(!B.act(s,'buy'));assert(!B.act(s,'plus',3));
  const limit=3+k%4;
  while(s.state==='play'){
   const actions=[];function doIt(...a){assert(B.act(s,...a));actions.push(a)}
   if(s.fleet<limit&&s.cash>=B.price&&s.day<s.days-1)doIt('buy');
   const target=[0,0,0,0],toss=k<500?.9:10;
   for(let n=0;n<s.fleet;n++){
    const rank=target.map((v,i)=>v===2?-Infinity:Math.min(6,s.queue[i]-6*v)*2+Math.min(8,s.min-s.sent[i]-6*v)*.25+toss*rand());
    const idx=rank.indexOf(Math.max(...rank));if(rank[idx]<0)break;
    target[idx]++;
   }
   target.forEach((v,i)=>{while(s.assigned[i]>v)doIt('minus',i)});
   target.forEach((v,i)=>{while(s.assigned[i]<v)doIt('plus',i)});
   const f=B.forecast(s),cash=s.cash;
   assert(f.boarded<=s.fleet*6);assert(f.sales-f.cost===f.net);
   doIt('send');plan.push(actions);
   assert.equal(s.cash,cash+f.net);
   if(s.state==='play')total+=B.sum(B.demand(id,s.day));
   assert.equal(B.sum(s.queue)+B.sum(s.sent),total);
  }
  assert(!B.act(s,'send'));
  if(s.state==='won'){
   stats.wins++;const score=s.cash+B.sum(s.sent)-plan.flat().length*3;
   if(score>best){best=score;Object.assign(stats,{cash:s.cash,sent:s.sent,plan})}
  }
 }
 const idle=B.start(id);while(idle.state==='play')B.act(idle,'send');assert.equal(idle.state,'lost');
 console.log(id,stats.wins,stats.cash,stats.sent);assert(stats.wins);
 return stats;
});
if(process.argv.includes('--save'))require('fs').writeFileSync('experiencias/barcas.json',JSON.stringify(results,null,2)+'\n');

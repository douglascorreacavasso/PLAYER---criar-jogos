const B=require('../web/engines/voo17'),assert=require('node:assert/strict');
const results=B.routes.map((_,id)=>{
 let wins=0,worst=999;
 for(let k=0;k<200;k++){
  const s=B.start(id);s.status='fly';s.x=k%13-6;s.y+=k%9-4;
  let keys=[0,0];
  for(let i=0;i<3600&&s.status==='fly';i++){
   if(i%(1+k%18)===0)keys=B.guide(s).map(v=>k%2?Math.round(v*2)/2:v);
   B.step(s,...keys);assert(Number.isFinite(s.x+s.y+s.v));
  }
  assert.equal(s.status,'won');wins++;worst=Math.min(worst,s.score);
 }
 for(const [x,y] of [[0,0],[1,0],[0,1],[0,-1]]){
  const s=B.start(id);s.status='fly';for(let i=0;i<3600;i++)B.step(s,x,y);
  assert.equal(s.status,'lost');
 }
 return {name:B.routes[id][0],wins,worst,negative:4};
});
console.log(results);
if(process.argv.includes('--save'))require('fs').writeFileSync('experiencias/bruma.json',JSON.stringify(results,null,2)+'\n');

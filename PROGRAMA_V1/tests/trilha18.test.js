const B=require('../web/engines/trilha18'),assert=require('node:assert/strict');
const plans=[[0,0,1,2,7,0,8],[0,1,5,0,2,9,4,10],[2,6,0,1,5,0,2,3,7,0,1,8,2,9,4,10]];
const data=plans.map((plan,id)=>{
 const s=B.start(id);assert(!B.act(s,4));assert(!B.act(s,10));
 for(const k of plan){
  const p=B.plan(s,k);assert(!p.error,p.error+JSON.stringify(s));B.act(s,k);
  assert.equal(p.route.at(-1),s.pos);
  assert(s.bag.every(n=>n>=0&&n<=16));
 }
 assert.equal(s.status,'won');
 let seed=180+id,failures=0;
 for(let trial=0;trial<1000;trial++){
  const t=B.start(id);
  while(t.status==='play'){
   const choices=[];
   for(let k=0;k<11;k++){
    const p=B.plan(t,k);
    if(p.error){const before=JSON.stringify(t);assert(!B.act(t,k));assert.equal(JSON.stringify(t),before);continue}
    assert.equal(p.route[0],t.pos);
    if(!t.made.includes(4))assert(p.route.every(v=>v<=5));
    for(let j=1;j<p.route.length;j++){
     const edge=p.route.slice(j-1,j+1).sort().join('');
     assert(['01','02','03','04','05','58','68','78'].includes(edge));
    }
    choices.push(k);
   }
   if(!choices.length)break;
   const k=choices[(seed=seed*16807%2147483647)%choices.length];
   assert(B.act(t,k));assert(t.bag.every(n=>n>=0&&n<=16));
  }
  if(t.status==='lost')failures++;
 }
 assert(failures>0);console.log(s.name,s.energy,s.heat,failures);
 return {plan,id,energy:s.energy,heat:s.heat,randomTrials:1000,failures};
});
if(process.argv.includes('--save'))require('fs').writeFileSync('experiencias/neblina.json',JSON.stringify(data,null,2)+'\n');

const f=B.start(0);f.bag=[2,2,0];assert(B.act(f,8));assert(f.made.includes(3));
for(let i=0;i<3;i++)assert(B.act(f,0));
assert(!f.made.includes(3));

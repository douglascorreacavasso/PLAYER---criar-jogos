const B=require('../web/engines/trilha18'),assert=require('node:assert/strict');
const kit=[0,1,2,12,1,5,0,0,2],house=[14,15,7],mine=[9,11,13],tower=[11,1,0,2,16];
const plans=[
 [0,1,2,14,0,15,0,7,0,1,1,8],
 [...kit,9,11,10],
 [2,6,...kit,1,...house,8,0,3,2,9,4,11,10],
 [...kit,1,3,...mine,...tower],
 [2,6,...kit,1,...house,8,0,0,2,1,3,...mine,...tower]
];
let seed=123;
const data=plans.map((plan,id)=>{
 const s=B.start(id);let failures=0;
 for(const k of plan){
  const p=B.plan(s,k);
  if(p.error){console.log(id,k,p.error,s.turn,s.bag,s.heat,s.energy);break}
  B.act(s,k);
 }
 console.log(id,s.turn,s.status,s.msg,s.bag,s.heat,s.energy);
 for(let trial=0;trial<600;trial++){
  const t=B.start(id);
  while(t.status==='play'){
   const choices=[];
   for(let k=0;k<B.items.length;k++){
    const p=B.plan(t,k);
    if(p.error){const before=JSON.stringify(t);assert(!B.act(t,k));assert.equal(JSON.stringify(t),before);continue}
    assert.equal(p.route[0],t.pos);
    if(!B.has(t,9))assert(!p.route.some(v=>[6,7,8,9].includes(v)));
    for(let j=1;j<p.route.length;j++)assert([...B.edges,[5,8]].some(edge=>edge.includes(p.route[j-1])&&edge.includes(p.route[j])));
    choices.push(k);
   }
   if(!choices.length)break;
   assert(B.act(t,choices[(seed=seed*16807%2147483647)%choices.length]));
   assert(t.bag.every(n=>n>=0&&n<=16));
  }
  if(t.status==='lost')failures++;
 }
 assert(failures>0);
 return {plan,id,energy:s.energy,heat:s.heat,status:s.status,randomTrials:600,failures};
});
assert(data.every(d=>d.status==='won'));
const f=B.start(0);f.bag=[2,2,0,0];assert(B.act(f,8));for(let i=0;i<3;i++)assert(B.act(f,0));assert(!B.has(f,8));
for(const [made,n] of [[[],1],[[12],3],[[12,13],6]]){
 const a=B.start(3);a.made=made;assert.equal(B.yieldOf(a,1),n);
}
if(process.argv.includes('--save'))require('fs').writeFileSync('experiencias/lavra.json',JSON.stringify(data,null,2)+'\n');

const B=require('../web/engines/vila19'),assert=require('node:assert/strict');
const plans=[
 'canal7 orchard2 orchard8',
 'harvest0 harvest3 harvest15 dig10 canal4 canal10 mill10 dig9 orchard9 house15 house15 house15',
 'harvest0 harvest4 harvest1 harvest10 harvest9 harvest8 harvest19 harvest16 dig13 dig14 dig15 dig16 dig9 canal13 canal14 canal15 mill15 canal16 mill16 orchard7 orchard8 orchard9 house1 house1 house1 house3 house3 house3',
 'dig8 raise8 canal8 mill8 house9 house9 house9 orchard15 path10 tower16 tree20'
];
const data=plans.map((plan,id)=>{
 const s=B.start(id),actions=plan.split(' ').map(str=>{const [,k,i]=str.match(/([a-z]+)(\d+)/);return [k,+i]});
 for(const [k,i] of actions){
  const p=B.plan(s,k,i);if(!B.act(s,k,i)){console.log(id,k,i,p.error,s.bag);break}
 }
 const net=B.network(s);console.log(id,net.scores,net.won,s.steps,s.bag);
 const steps=s.steps;
 if(id===1){
  assert(B.act(s,'erase',4));assert.deepEqual(B.network(s).scores,[0,0,0]);
  assert(B.act(s,'canal',4));assert.deepEqual(B.network(s).scores,[1,1,1]);
 }
 return {id,actions,scores:net.scores,ok:steps===actions.length&&(net.won||id===3)};
});
assert(data.every(a=>a.ok));
if(process.argv.includes('--save'))require('fs').writeFileSync('experiencias/nascentes.json',JSON.stringify(data,null,2)+'\n');

let seed=190;const random=n=>Math.floor(n*((seed=seed*16807%2147483647)/2147483647));
for(let id=0;id<4;id++){
 const s=B.start(id),keys=Object.keys(B.tools);
 for(let n=0;n<1500;n++){
  const i=random(30),k=keys[random(keys.length)],a=structuredClone(s);
  if(!B.act(s,k,i))assert.deepEqual(s,a);
  assert(s.bag.every(v=>v>=0));assert(s.cells.every(c=>c.h>=0&&c.h<=3));
  assert.equal(s.cells[B.levels[id][2]].t,'spring');
  const net=B.network(s);
  for(const j of net.mills)assert(net.wet.has(j)&&s.cells[j].t==='mill');
  for(const j of net.gardens)assert(B.near(j).some(w=>net.wet.has(w)&&s.cells[w].h>=s.cells[j].h));
  for(const j of net.homes)assert(B.near(j).some(o=>net.gardens.has(o)));
 }
}
console.log('6000 ações verificadas');

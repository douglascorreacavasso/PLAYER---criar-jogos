const B=require('../web/engines/bay14'),assert=require('node:assert/strict'),fs=require('fs');
const plans=[
 [[38,1],[40,1],[18,2],[22,3],[],[]],
 [[38,1],[18,2],[32,0],[33,0],[34,0],[24,3],[42,1],[43,1],[],[],[]],
 [[38,0],[47,0],[46,1],[48,1],[40,1],[18,0],[9,0],[10,2],[0,4],[22,3],[],[],[],[],[],[32,0],[33,0],[24,4],[42,4],[],[],[],[],[],[],[]]
];
let seed=219;
const results=plans.map((plan,m)=>{
 const s=B.start(m);
 for(const [i,k] of plan){
  if(i===undefined)assert(B.next(s));
  else assert(B.build(s,i,k),JSON.stringify({m,i,cash:s.cash,msg:B.reason(s,i,k)}));
 }
 console.log(m,s.state,s.cash,s.pop,s.loss,B.survey(s).net);assert.equal(s.state,'won');
 assert(!B.next(s));assert(!B.build(s,27,5));
 const t=B.start(m);while(B.next(t)){}assert.equal(t.state,'lost');
 let actions=0;
 for(let j=0;j<100;j++){
  const v=B.start(m);
  while(v.state==='play'){
   const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
   for(let f=0;f<6;f++){
    const q=B.survey(v),k=rand(6),opts=B.cells.filter(i=>!B.reason(v,i,k,q)),i=opts[rand(opts.length)];
    if(i===undefined)continue;
    assert(B.build(v,i,k));actions++;
    assert(v.cash>=0);
    const a=B.survey(v);
    for(const route of Object.values(a.roads)){
     assert.equal(route[0],27);
     route.forEach((p,n)=>{assert.equal(v.map[p],0);if(n)assert(B.near[route[n-1]].includes(p))});
    }
    assert(a.residents<=a.limit&&a.residents>=0);
   }
   assert(B.next(v));
  }
 }
 return {mission:B.modes[m][0],plan,actions,randomGames:100};
});
const a=B.start(1);
assert(B.build(a,32,0)&&B.build(a,33,0)&&B.build(a,42,1));
assert(B.build(a,32,5));assert(B.survey(a).issues.includes(42));
assert(!B.near[32].includes(23));
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/alameda.json',JSON.stringify(results,null,2)+'\n');

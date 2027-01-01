const assert=require('node:assert/strict'),B=require('../web/engines/house'),E=require('../web/engines/mare'),mem=require('../web/data/memoria_mare');
const report=[];
for(const [m,c] of B.cases.entries()){
 const needs=c[2].map(a=>a[1]),visited=new Set();
 function walk(state){
  visited.add(state);
  const route=E.routes({state,needs,goal:63});
  assert.ok(route.solvable);
  if(state===63)return 1;
  let paths=0;
  c[2].forEach(([id,need,item],j)=>{
   const s={...B.init(m),state,room:B.rooms(id),item};
   B.act(s,id);
   if(s.state!==state)paths+=walk(s.state);
   if(item>=0){
    const wrong={...B.init(m),state,room:B.rooms(id),item:1-item};B.act(wrong,id);assert.equal(wrong.state,state);
   }
  });
  return paths;
 }
 const paths=walk(0);
 assert.ok(paths>=mem.aplicacao.rotasMinimas);
 const s=B.init(m);
 for(let i=0;i<6;i++){
  const j=E.guide({state:s.state,needs,goal:63,requests:0}).action;
  const [id,,item]=c[2][j];s.item=item;s.room=B.rooms(id);
  assert.equal(new Set([B.hint(s),B.hint(s),B.hint(s)]).size,3);
  B.act(s,id);
 }
 assert.equal(s.state,63);
 report.push({caso:c[0],estados:visited.size,ordens:paths,sem_saida:0});
}
assert.equal(E.routes({state:0,needs:[2,1],goal:3}).solvable,false);
console.table(report);
if(process.argv.includes('--save'))require('fs').writeFileSync('../experiencias/mare.json',JSON.stringify(report,null,2)+'\n');

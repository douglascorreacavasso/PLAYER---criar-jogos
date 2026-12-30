'use strict';
const E=require('../web/engines/expedition'),assert=require('node:assert/strict');
global.window=global;
require('../web/data/pilares');require('../web/data/atlas_index');
const report={},bad=[];
function solve(s){
 const a=i=>s.act(i),m=s.mode,f=s.f;
 if(s.marks){
  for(let n=0;n<60&&!s.won&&!s.lost;n++){
   if(f===10&&!s.stamina){a(s.at);continue}
   const dest=s.marks[0]??s.goal;
   if(f===0){
    // Search time as well as position. Patrols repeat every seven turns.
    const open=[{v:s.at,t:s.turn,c:0}],visited=new Set();
    while(open.length){
     open.sort((a,b)=>b.c-a.c);
     const {v,t,c,first}=open.pop(),key=v*7+t%7;
     if(visited.has(key))continue;
     visited.add(key);
     if(v===dest){a(first);break}
     for(const i of E.adjacent(v))open.push({v:i,t:t+1,c:c+1+5*s.exposed(i,t),first:first??i});
    }
    continue;
   }
   const queue=[[s.at]],seen=new Set([s.at]);
   while(queue.length){
    const path=queue.shift(),v=path.at(-1);
    if(v===dest){a(path[1]);break}
    for(const i of E.adjacent(v)){
     if(seen.has(i)||s.board[i]==='▲'||f===9&&m===2&&s.marks.indexOf(i)>0)continue;
     seen.add(i);queue.push([...path,i]);
    }
   }
  }
 }else if(f===2){
  const builds=m===1?[19,26,18,25,17,24,16,23]:[26,12,25,11,24,10,23,9];
  for(let j=0;j<16;j++)a(builds[j]??14);
 }else if(f===3){
  const crops=s.fields.slice(0,3);
  [...crops,...crops,...(m===0?s.builds:[s.market])].forEach(a);
 }else if(f===4){
  if(m===2)[4,5,6].forEach(x=>a(14+s.cards.indexOf(x)));
  else s.cards.forEach((x,i)=>{if(x===7)a(i+14)});
 }else if(f===5)[0,1,3,2,1,2].forEach(x=>a(x+s.line));
 else if(f===6){for(let i=0;i<18&&s.enemies.length;i++)a(s.enemies[0].i)}
 else if(f===7)[...s.targets].forEach(a);
 else s.switches.forEach(a);
}
for(const id in ATLAS_INDEX)for(let mode=0;mode<3;mode++){
 const key=id+'-'+mode,p=PILARES[key];assert(p);
 const row=report[key]={family:p.family,turns:[],hp:[]};
 for(let stage=0;stage<2;stage++){
  const s=E.create(p,mode,stage);
  assert(!s.act(-1)&&s.turn===0);
  solve(s);
  if(!s.won)bad.push([key,s.f,stage,s.hp,s.turn,s.note]);
  row.turns.push(s.turn);row.hp.push(s.hp);
 }
}
console.log(Object.keys(report).length,'perfis',bad.length,'falhas',bad.slice(0,10));
assert.equal(bad.length,0);
if(process.argv.includes('--report'))require('node:fs').writeFileSync(__dirname+'/../../experiencias/expedicoes.json',JSON.stringify(report,null,1)+'\n');

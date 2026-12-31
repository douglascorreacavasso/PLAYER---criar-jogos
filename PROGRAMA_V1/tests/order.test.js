'use strict';
const A=require('../web/engines/order'),assert=require('node:assert/strict');
const runs={};
let seed=91;
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
for(let k=0;k<9;k++)for(let m=0;m<3;m++)for(let w=0;w<3;w++){
 const id='07.0'+(k+1)+'-'+m+'-'+w;
 const r=runs[id]={wins:0,losses:0};
 for(let trial=0;trial<100;trial++){
  const s=A.setup(k,m,w);
  const cells=Array.from({length:12},(_,i)=>24+i);
  for(let j=0;j<5;j++)assert(A.recruit(s,cells.splice(random(cells.length),1)[0],random(4)));
  for(let j=0;j<w;j++){
   const u=s.army[random(5)];assert(A.recruit(s,u.pos,u.role));
  }
  assert(!A.recruit(s,s.army[0].pos,s.army[0].role));
  assert.equal(A.cost(s.army),s.budget);
  const b=A.battle(s);
  while(!b.end){
   A.step(b);
   const alive=b.units.filter(v=>v.hp>0);
   assert.equal(new Set(alive.map(v=>v.x+6*v.y)).size,alive.length);
   assert(b.turn<=48);
  }
  if(b.end==='vitória'){r.wins++;r.example??=s.army}
  else r.losses++;
 }
 if(!r.wins||!r.losses)console.log(id,r.wins);
}
const values=Object.values(runs);
console.log(values.length,Math.min(...values.map(r=>r.wins)),Math.max(...values.map(r=>r.wins)));
assert(values.every(r=>r.wins&&r.losses));
const fs=require('node:fs'),hintPath=__dirname+'/../web/data/formacoes.js';
const hints='window.FORMACOES='+JSON.stringify(Object.fromEntries(Object.entries(runs).map(([k,v])=>[k,v.example])))+';\n';
if(process.argv.includes('--report'))fs.writeFileSync(hintPath,hints);
else assert.equal(fs.readFileSync(hintPath,'utf8').trim(),hints.trim());
if(process.argv.includes('--report'))require('node:fs').writeFileSync(__dirname+'/../../experiencias/estandarte.json',JSON.stringify(runs,null,2)+'\n');

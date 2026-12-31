'use strict';
const assert=require('node:assert/strict'),A=require('../web/engines/archive'),M=require('../web/engines/cronicas');
function perm(a,n){return n?a.flatMap(i=>perm(a.filter(j=>j!==i),n-1).map(row=>[i,...row])):[[]]}
const runs={};
for(const [k,c] of A.cases.entries()){
 assert.equal(c.length,14);assert.notEqual(c[12],c[13]);
 for(let mode=0;mode<3;mode++){
  const valid=[];let rejected=0;
  for(const order of perm([0,1,2,3],mode===1?4:2))for(const answer of mode?[0]:[0,1,2]){
   const state=A.state(k,mode,order,answer);
   if(state.solved)valid.push({order,answer});else rejected++;
  }
  assert.equal(valid.length,mode===1?1:2);
  assert(!A.state(k,mode,[],c[7]).solved);
  runs['05.0'+(k+1)+'-'+mode]={valid,rejected};
 }
}
const sum=Object.values(runs).reduce((n,r)=>n+r.rejected+r.valid.length,0);
assert.equal(sum,576);
console.log(sum,'combinações, 24 objetivos');
if(process.argv.includes('--report'))require('node:fs').writeFileSync(__dirname+'/../../experiencias/cronicas.json',JSON.stringify(runs,null,2)+'\n');

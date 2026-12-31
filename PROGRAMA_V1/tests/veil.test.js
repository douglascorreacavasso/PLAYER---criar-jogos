'use strict';
const assert=require('node:assert/strict'),V=require('../web/engines/veil'),M=require('../web/engines/vigia');
const base={map:['.....','..#..','.....'],from:5,to:9,range:6,face:[1,0],noise:4,hidden:false,alert:0};
assert(!M.sight(base).visible);
assert(!M.echo(base).heard);
assert(M.echo({...base,noise:6}).heard);
assert(!M.sight({...base,from:6,to:2}).visible);
assert(!M.sentry({...base,to:6,noise:0,hidden:true}).alert);
assert(M.sentry({...base,to:6,alert:54}).caught);
assert.equal(M.tracker({...base,memory:2,last:6,post:10}).step,6);
const decoy=V.create(0,0);
decoy.pos=44;
decoy.guards[1].face=[0,-1];
decoy.guards[1].pos=45;
const diverted=V.action(decoy,45,true);
assert.equal(diverted.guards[1].alert,16);
assert.equal(diverted.guards[1].memory,3);
assert.equal(diverted.end,'');
assert.equal(V.action(decoy,45).end,'captura');
assert.equal(V.action({...decoy,turn:41},44).end,'tempo');
assert.equal(V.action({...decoy,decoys:0},45,true),null);
const report={};
function solve(initial){
 const distances=new Map();
 function distance(s){
  const to=s.points[s.collected]??s.exit,key=s.pos*100+to;
  if(!distances.has(key))distances.set(key,M.path({map:s.map,from:s.pos,to}).distance);
  return distances.get(key);
 }
 const score=s=>distance(s)*1.35+s.turn-35*s.collected+s.guards.reduce((a,g)=>a+g.alert*.045,0);
 const open=[{s:initial,moves:[],score:0}],visited=new Set();
 while(open.length&&visited.size<5000){
  open.sort((a,b)=>b.score-a.score);
  const {s,moves}=open.pop();
  if(s.end==='vitória')return moves;
  const key=[s.pos,s.partner,s.collected,...s.guards.flatMap(g=>[g.pos,g.index,...g.face,g.alert,g.memory,g.last])].join(',');
  if(visited.has(key))continue;
  visited.add(key);
  for(const d of [0,-11,11,-1,1]){
   const t=V.action(s,s.pos+d);
   if(t&&(!t.end||t.end==='vitória'))open.push({s:t,moves:[...moves,d],score:score(t)});
  }
 }
}
for(let k=0;k<8;k++)for(let m=0;m<3;m++){
 const s=V.create(k,m);
 assert(s.map.every(row=>row.length===11));
 assert.equal(V.action(s,s.cells.indexOf('#')),null);
 assert.equal(V.action(s,s.pos+1,true).decoys,1);
 const moves=solve(s);
 const id='04.0'+(k+1)+'-'+m;
 console.log(id,moves?.length);
 assert(moves,id);
 let state=s,max=0;
 for(const d of moves){
  state=V.action(state,state.pos+d);
  max=Math.max(max,...state.guards.map(g=>g.alert));
  assert.notEqual(state.guards[0].pos,state.guards[1].pos);
 }
 assert.equal(state.end,'vitória');assert.equal(V.action(state,state.pos),null);
 report[id]={moves,alert:max,turns:state.turn};
}
if(process.argv.includes('--report'))require('node:fs').writeFileSync(__dirname+'/../../experiencias/vigia.json',JSON.stringify(report,null,2)+'\n');

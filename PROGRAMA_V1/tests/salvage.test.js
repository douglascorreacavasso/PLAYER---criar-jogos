'use strict';
const assert=require('node:assert/strict'),S=require('../web/engines/salvage'),M=require('../web/engines/resgate');
const full=S.create(0,0);
full.bag=[[3,65,'bateria'],[3,100,'caixa']];full.done=1;
full.items=[{x:1,z:16,kind:'caixa'}];
S.step(full,{take:true});assert.equal(full.done,1);
S.step(full,{drop:true});S.step(full,{take:true});
assert.equal(full.done,2);assert.equal(full.bag[1][2],'caixa');
const tests={};
function route(s,o){
 const x=Math.round(s.x),z=Math.round(s.z),gx=Math.round(o.x),gz=Math.round(o.z);
 const q=[[x,z,null]],seen=new Set([x+z*100]);
 for(const [a,b,first] of q){
  if(a===gx&&b===gz)return first||o;
  for(const [u,v] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
   if(!seen.has(u+100*v)&&S.walkable(s,u,v)){
    seen.add(u+100*v);q.push([u,v,first||{x:u,z:v}]);
   }
  }
 }
 throw Error('Sem rota');
}
const aim=(s,o)=>Math.atan2(o.x-s.x,s.z-o.z);
function play(k,m){
 const s=S.create(k,m);
 let waypoint=null;
 while(!s.end){
  const objective=S.objective(s);
  const threat=s.drones.filter(d=>d.lock).sort((a,b)=>S.distance(a,s)-S.distance(b,s))[0];
  const fight=threat||(objective.hp&&S.distance(objective,s)<13?objective:null);
  if(fight){
   const yaw=aim(s,fight);
   const shot=S.trace({...s,yaw});
   if(shot.hit>=0){S.step(s,{turn:yaw-s.yaw,fire:true});continue}
  }
  if(!waypoint||S.distance(s,waypoint)<.22)waypoint=route(s,objective);
  const close=S.distance(s,objective)<1.2;
  S.step(s,{turn:aim(s,waypoint)-s.yaw,forward:close?0:1,take:close&&!!objective.kind});
  if(close)waypoint=null;
 }
 assert.equal(s.end,'extração',JSON.stringify([k,m,s.end,s.health,s.done,s.x,s.z]));
 assert(s.bank>=200);
 const tick=s.tick;S.step(s,{fire:true});assert.equal(s.tick,tick);
 return {seconds:+(s.tick/30).toFixed(2),health:s.health,shots:s.shots,credits:s.bank};
}
for(let k=0;k<19;k++)for(let m=0;m<3;m++)tests[S.id(k)+'-'+m]=play(k,m);
const s=S.create(0,0);s.done=2;s.bag=[[2,90,'peças']];s.drones=[];
for(let i=0;i<59;i++)S.step(s);
assert.equal(s.bank,0);s.x=4;S.step(s);assert.equal(s.hold,0);
s.tick=3149;S.step(s);assert.equal(s.end,'tempo');assert.equal(s.bag.length,0);
const down=S.create(2,0);down.health=1;down.bag=[[3,100,'caixa']];down.drones=[{x:0,z:14,origin:0,index:0,delay:0}];S.step(down);assert.equal(down.end,'queda');assert.equal(down.bank,0);assert(!down.bag.length);
assert.equal(M.horizon({x:0,z:0,yaw:0,range:22,walls:[[0,-2,1,1]],targets:[[0,-5,1]]}).hit,-1);
console.log(Object.keys(tests).length,'extrações',Math.max(...Object.values(tests).map(r=>r.seconds)));
if(process.argv.includes('--report'))require('node:fs').writeFileSync(__dirname+'/../../experiencias/resgate.json',JSON.stringify(tests,null,2)+'\n');

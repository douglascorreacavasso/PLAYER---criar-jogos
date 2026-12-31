const B=require('../web/engines/quay'),M=require('../web/engines/cais'),assert=require('node:assert/strict');
const report=[];
for(let i=0;i<2;i++)for(let m=0;m<3;m++){
 const s=B.start(i,m),idle=B.start(i,m);
 for(let t=0;t<9000&&!idle.end;t++)B.step(idle,{});
 assert.equal(idle.end,'Derrota');
 while(!s.end&&s.time<9000){
  const p=s.p,d=a=>Math.hypot(a.x-p.x,a.z-p.z);
  const f=s.foes.slice().sort((a,b)=>d(a)-d(b))[0];
  if(s.advance){B.step(s,{x:1});continue}
  const near=d(f)<.84;
  const guard=s.foes.some(a=>a.action&&a.action.tick<a.action.wind&&a.action.wind-a.action.tick<=5);
  B.step(s,{x:near?0:Math.sign(f.x-p.x),z:near?0:Math.sign(f.z-p.z),heavy:near&&m!==1,hit:near&&m===1,guard});
 }
 console.log(i,m,s.time,s.end);
 assert.equal(s.end,'Vitória');
 report.push({id:B.id(i),modo:B.modes[i][m],ticks:s.time,hp:s.p.hp,inativo:idle.end});
}
for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const t=M.textile({x,y,base:.81});
 assert.deepEqual(t,M.textile({x:x+32,y:y+32,base:.81}));
 assert.ok(Math.abs(Math.hypot(t.r-128,t.g-128,t.b-128)-127)<1);
}
for(const wind of [7,16,29,40]){
 for(let tick=0;tick<wind+12;tick++){
  const q=M.boxing({tick,wind,recover:12,prev:0,target:0,rate:19,seconds:1/60});
  assert.equal(q.impact,q.extension===1);
 }
}
if(process.argv.includes('--save'))require('fs').writeFileSync('../experiencias/cais.json',JSON.stringify(report,null,2)+'\n');

const assert=require('node:assert/strict'),B=require('../web/engines/blades'),F=require('../web/engines/ferro');
const report=[];
for(let i=0;i<15;i++)for(let m=0;m<3;m++){
 const s=B.start(i,m),idle=B.start(i,m);
 for(let j=0;j<6000&&!idle.end;j++)B.step(idle,{});
 assert.ok(idle.end&&idle.end!=='Vitória');
 while(!s.end&&s.time<6000){
  const p=s.p,d=f=>Math.hypot(f.x-p.x,f.z-p.z);
  const f=s.foes.slice().sort((a,b)=>d(a)-d(b))[0];
  const guard=s.foes.some(a=>a.wind>0&&a.wind<=6);
  const advance=d(f)>1.13;
  B.step(s,{guard,hit:!s.foes.some(a=>a.wind>0&&a.wind<=30)&&d(f)<1.7&&(m!==2||s.bonus>s.time),x:advance?f.x-p.x:0,z:advance?f.z-p.z:0});
 }
 assert.equal(s.end,'Vitória',JSON.stringify(s));
 if(m===2)assert.ok(s.parries);
 report.push({ref:B.id(i),modo:B.modes[m],ticks:s.time,vida:s.p.hp,aparos:s.parries,inativo:idle.end});
}
for(let i=0;i<120;i++){
 const a=F.stride({cycle:i/120,pace:1,height:.8,offset:0});
 assert.ok(Math.abs(a.hip+a.knee+a.ankle)<1e-8);
 assert.ok(Math.abs(.445*(Math.cos(a.hip)+Math.cos(a.hip+a.knee))+a.lift-.8)<1e-8);
}
const s=B.start(0,1);
B.step(s,{dash:true});assert.equal(s.dash,13);
B.step(s,{dash:true});assert.equal(s.dash,12);
s.time=s.limit-1;B.step(s,{});assert.equal(s.end,'Tempo esgotado');
if(process.argv.includes('--save'))require('fs').writeFileSync('../experiencias/ferro.json',JSON.stringify(report,null,2)+'\n');
console.log(report.length,'vitórias e perdas por inatividade');

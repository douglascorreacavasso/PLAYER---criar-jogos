const B=require('../web/engines/royale'),assert=require('node:assert/strict');
const report=[];
for(let m=0;m<3;m++)for(let seed=0;seed<10;seed++){
 const s=B.start(m,seed),idle=B.start(m,seed);
 while(!idle.end&&idle.t<5000)B.step(idle,{});
 while(!s.end&&s.t<5000){
  const p=s.p,angle=Math.atan2(-p.x,p.z),d=Math.hypot(p.x,p.z);
  const foe=s.actors.slice(1).filter(a=>a.hp>0).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
  const wanted=Math.atan2(foe.x-p.x,p.z-foe.z)-s.yaw;
  const heading=angle-s.yaw+(d>s.radius-3?.28:1.42);
  B.step(s,{fire:!!B.nearest(s,p),x:Math.sin(heading),z:-Math.cos(heading),turn:Math.max(-.055,Math.min(.055,Math.atan2(Math.sin(wanted),Math.cos(wanted))))});
 }
 report.push({mode:B.modes[m],seed,ticks:s.t,outcome:s.end,kills:s.kills,idle:idle.end});
}
for(const mode of B.modes){
 const rows=report.filter(a=>a.mode===mode);
 console.log(mode,rows.filter(a=>a.outcome==='Vitória').length,rows.filter(a=>a.idle==='Eliminado').length,rows.map(a=>a.ticks));
}
for(const mode of B.modes){
 const rows=report.filter(a=>a.mode===mode);
 assert.ok(rows.every(a=>a.idle==='Eliminado'&&a.outcome));
 assert.ok(rows.some(a=>a.outcome==='Vitória'));
}
const mem=require('../web/data/memoria_ilha');
assert.ok(mem.estudo.fontes.length>=9&&mem.indice.length>=134);
const state=B.start(0);
for(let i=0;i<180;i++)B.step(state,{fire:true});
assert.equal(state.shots.length,0);
B.step(state,{fire:true});assert.equal(state.p.ammo,mem.aplicacao.municao.pente-1);
const danger=require('../web/engines/ilha').storm;
assert.equal(danger({tick:120,delay:0,duration:240,initial:20,x:10,z:0}).damage,0);
if(process.argv.includes('--save'))require('fs').writeFileSync('../experiencias/ilha.json',JSON.stringify(report,null,2)+'\n');

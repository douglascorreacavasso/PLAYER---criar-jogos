const assert=require('node:assert/strict'),B=require('../web/engines/flight');
const report=[];
for(let m=0;m<3;m++){
 const s=B.start(m),idle=B.start(m);
 while(!idle.end&&idle.t<9000)B.step(idle,{});
 while(!s.end&&s.t<6000){
  const target=s.loot.find(a=>a.y<s.y+15&&a.y>s.y-220)||s.foes.find(a=>a.boss)||s.foes.find(a=>a.i===2&&a.y<s.y-45)||s.foes.find(a=>a.y<s.y-45);
  const x=target?target.x+(target.boss?65*Math.cos(target.age*.022):0):240;
  const danger=s.shots.some(b=>b.bad&&Math.hypot(b.x-s.x,b.y-s.y)<72);
  B.step(s,{x:(x-s.x)/5,pulse:danger&&!s.shield});
 }
 report.push({mode:B.modes[m],ticks:s.t,saved:s.saved,hp:s.hp,result:s.end,idle:idle.end});
}
console.table(report);
for(const r of report){assert.equal(r.result,'Rota liberada');assert.equal(r.idle,'Nave perdida')}
const game=B.start(0);
B.step(game,{pulse:true});B.step(game,{pulse:true});assert.equal(game.cool,359);
if(process.argv.includes('--save'))require('fs').writeFileSync('../experiencias/asa.json',JSON.stringify(report,null,2)+'\n');

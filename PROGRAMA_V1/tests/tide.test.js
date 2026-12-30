'use strict';
const assert=require('node:assert/strict'),T=require('../web/engines/tide'),{aegis,lighthouse}=require('../web/engines/ondas');
const body={x:100,y:200,r:4,dx:0,dy:0,range:50,life:1,phase:2,charge:94};
const shot={x:30,y:200,dx:180,dy:0,r:5};
assert.equal(aegis({...body,shots:[shot,shot]}).damage,1);
assert.equal(aegis({...body,shots:[{...shot,y:214}]}).ready,true);
assert.equal(lighthouse({...body,shots:[{...shot,x:100}]}).count,0);
const wall=T.create(3,0);
for(let i=0;i<130;i++)wall.step();
assert(wall.beams.length&&wall.beams[0].age<60);
wall.charge=100;wall.step(0,0,true);
assert(!wall.beams.length&&!wall.shots.length&&wall.immune);
const lost=T.create(1,0);
for(let i=0;i<3600;i++)lost.step();
assert(['queda','tempo'].includes(lost.end));
const runs={};
for(let k=0;k<8;k++)for(let m=0;m<3;m++){
 const s=T.create(k,m);
 let x=0,y=0;
 while(!s.end){
  if(s.tick%5===0){
   const tx=m===1&&s.pod?s.pod.x:320+150*Math.sin((s.time+.39)*(.68+k*.037));
   const ty=m===1&&s.pod?s.pod.y:485+85*Math.sin(s.time*1.3);
   let best=Infinity;
   for(let i=0;i<17;i++){
    const dx=i===16?0:Math.sin(i*Math.PI/8),dy=i===16?0:Math.cos(i*Math.PI/8);
    const nx=s.x+dx*59,ny=s.y+dy*59;
    if(nx<12||nx>628||ny<148||ny>708)continue;
    let risk=Math.hypot(tx-nx,ty-ny);
    for(const b of s.beams)if(b.age>42&&Math.abs(nx-b.x)<40)risk+=500;
    for(const b of s.shots){
     const a=b.x-s.x,c=b.y-s.y;
     if(Math.abs(a)>150||Math.abs(c)>150)continue;
     const u=b.dx-dx*4.7,v=b.dy-dy*4.7;
     const t=Math.max(0,Math.min(15,-(a*u+c*v)/(u*u+v*v||1)));
     const gap=Math.hypot(a+u*t,c+v*t)-4-b.r;
     if(!s.immune&&gap<3)risk+=600-20*t;
     else if(m===2&&!b.used&&gap<14)risk-=35;
    }
    if(risk<best){best=risk;x=dx;y=dy}
   }
  }
  s.step(x,y,s.charge===100&&s.immune===0);
  assert(s.shots.length<2048);
 }
 const key='03.0'+(k+1)+'-'+m;
 runs[key]={result:s.end,life:s.life,seconds:+s.time.toFixed(2),graze:s.graze,saved:s.saved,hp:s.hp,waves:s.wave,thin:s.history.filter(v=>v<4).length};
 if(s.end!=='vitória')console.log(key,runs[key]);
 const tick=s.tick;s.step();assert.equal(s.tick,tick);
}
console.log(Object.values(runs).filter(r=>r.result==='vitória').length,'vitórias');
assert(Object.values(runs).every(r=>r.result==='vitória'));
if(process.argv.includes('--report'))require('node:fs').writeFileSync(__dirname+'/../../experiencias/ondas.json',JSON.stringify(runs,null,2)+'\n');

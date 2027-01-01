const assert=require('node:assert/strict'),F=require('../web/engines/farol'),P=require('../web/engines/palco');
for(let m=0;m<3;m++){
 const s=F.start(m),idle=F.start(m);
 while(!idle.end&&idle.t<4000)F.step(idle,{});
 assert.equal(idle.end,'Sinal perdido');
 while(!s.end&&s.t<4000){
  const a=s.enemies[0];
  if(!a){F.step(s,{});continue}
  const yaw=Math.atan2(a.x-s.x,s.z-a.z),pitch=Math.atan2(a.y-1.6,Math.hypot(a.x-s.x,a.z-s.z));
  F.step(s,{yaw:yaw-s.yaw,pitch:pitch-s.pitch,fire:true});
 }
 assert.equal(s.end,'Farol protegido');
 console.log(F.modes[m],s.shots,s.t);
}
const miss=F.start(2);
while(!miss.end&&miss.t<3000)F.step(miss,{pitch:-.1,fire:true});
assert.equal(miss.end,'Cargas esgotadas');
const s=F.start(0);
F.step(s,{fire:true});F.step(s,{reload:true});
assert.equal(s.reload,62);
for(let i=0;i<62;i++)F.step(s,{});
assert.equal(s.ammo,9);
for(let rgb=0;rgb<16777216;rgb+=1031)assert.ok(P.contrastInk({rgb}).ratio>=4.5);
assert.deepEqual(P.feedbackBurst({phase:.5,reduced:1,radius:36,load:0}).points,[]);

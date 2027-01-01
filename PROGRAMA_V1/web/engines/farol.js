'use strict';
const Farol=(()=>{
 const modes=['Vigília','Tempestade','Precisão'];
 function start(m){
  return {m,t:0,x:0,z:0,yaw:0,pitch:0,life:5,kills:0,spawn:0,ammo:9,wait:0,reload:0,
   enemies:[],shots:0,goal:[12,18,10][m],end:'',impact:0};
 }
 function step(s,k){
  if(s.end)return;
  s.t++;if(s.wait)s.wait--;if(s.impact)s.impact--;
  const clamp=(x,r)=>Math.max(-r,Math.min(r,x));
  s.yaw=clamp(s.yaw+(k.yaw||0),1.23);s.pitch=clamp(s.pitch+(k.pitch||0),.75);
  const x=k.x||0,z=k.z||0,pace=.068/Math.max(1,Math.hypot(x,z));
  s.x=clamp(s.x+(x*Math.cos(s.yaw)-z*Math.sin(s.yaw))*pace,4);
  s.z=clamp(s.z+(z*Math.cos(s.yaw)+x*Math.sin(s.yaw))*pace,2);
  if(!s.spawn&&s.enemies.length<4){
   const n=s.kills+s.enemies.length+5-s.life;
   s.enemies.push({n,x:0,y:0,z:-22});
   s.spawn=s.m===1?66:94;
  }
  if(s.spawn)s.spawn--;
  for(const a of s.enemies){
   a.z+=s.m===1?.058:.043;
   a.x=(a.n%3-1)*3+Math.sin(s.t*.026+a.n)*1.45;
   a.y=2.8+Math.cos(s.t*.032+a.n*3)*1.05;
   if(a.z>=-4){s.life--;a.dead=true;s.impact=20}
  }
  s.enemies=s.enemies.filter(a=>!a.dead);
  if(s.reload&&!--s.reload)s.ammo=9;
  if(k.reload&&!s.reload&&s.ammo<9)s.reload=62;
  s.hit=null;
  if(k.fire&&!s.reload&&!s.wait&&s.ammo){
   s.ammo--;s.shots++;s.wait=s.m===2?23:11;
   const c=Math.cos(s.pitch),dx=Math.sin(s.yaw)*c,dy=Math.sin(s.pitch),dz=-Math.cos(s.yaw)*c;
   let best=Infinity;
   for(const a of s.enemies){
    const X=a.x-s.x,Y=a.y-1.6,Z=a.z-s.z,d=X*dx+Y*dy+Z*dz;
    if(d>0&&d<best&&X*X+Y*Y+Z*Z-d*d<(s.m===2?.45:.76)**2){best=d;s.hit=a}
   }
   if(s.hit){s.kills++;s.enemies=s.enemies.filter(a=>a!==s.hit)}
   if(!s.ammo)s.reload=62;
  }
  if(s.life<=0)s.end='Sinal perdido';
  else if(s.kills>=s.goal)s.end='Farol protegido';
  else if(s.m===2&&s.shots>=18)s.end='Cargas esgotadas';
 }
 return {start,step,modes};
})();
if(typeof module==='object')module.exports=Farol;

'use strict';
const Island=(()=>{
 const node=typeof module==='object',cfg=(node?require('../data/memoria_ilha'):MemoriaIlha).aplicacao;
 const risk=node?require('./ilha').storm:storm,cast=node?require('./asa').sweep:sweep;
 const modes=['Último farol','Rajada','Sem abrigo'];
 const rules=['Sobreviva a nove rivais. Caixas verdes recuperam vida e escudo.','A tempestade avança mais cedo. Cada caixa também recarrega a arma.','Sem caixas ou escudo inicial. Procure cobertura entre as rochas.'];
 const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function circle(n,r,angle=0){
  return Array.from({length:n},(_,i)=>({x:r*Math.sin(i*2*Math.PI/n+angle),z:r*Math.cos(i*2*Math.PI/n+angle)}));
 }
 function start(m,seed=0){
  const actors=circle(10,21).map((v,id)=>({...v,id,hp:100,armor:m===2?0:25,ammo:cfg.municao.pente,cd:id*3,reload:0,walk:0,speed:0,dir:Math.atan2(-v.x,v.z)}));
  const cover=[...circle(7,14,.37+seed*.09),...circle(4,7,.67+seed*.11)];
  return {m,seed,t:0,air:180,actors,p:actors[0],cover,loot:m===2?[]:circle(6,10),shots:[],kills:0,yaw:0,end:'',radius:27,phase:1,alive:10};
 }
 function cross(a,b,c,r){
  return cast({x:a.x-c.x,y:a.z-c.z,vx:b.x-a.x,vy:b.z-a.z,r});
 }
 function nearest(s,a){
  let target=null,min=a.id?12:17;
  for(const b of s.actors){
   if(b===a||b.hp<=0)continue;
   const d=len(a,b);if(d>=min)continue;
   if(!a.id&&((b.x-a.x)*Math.sin(s.yaw)-(b.z-a.z)*Math.cos(s.yaw))<.58*d)continue;
   if(s.cover.some(c=>cross(a,b,c,1.25).hit))continue;
   min=d;target=b;
  }
  return target;
 }
 function move(s,a,x,z,speed){
  const old={x:a.x,z:a.z},k=speed/Math.max(1,Math.hypot(x,z));
  a.x+=x*k;a.z+=z*k;
  const d=Math.hypot(a.x,a.z);
  if(d>26){a.x*=26/d;a.z*=26/d}
  for(const c of s.cover){
   const dist=len(a,c);if(dist>=1.68)continue;
   const angle=Math.atan2(a.x-c.x,a.z-c.z)+(a.id?.04:0);
   a.x=c.x+1.68*Math.sin(angle);a.z=c.z+1.68*Math.cos(angle);
  }
  a.speed=len(old,a)*60;a.walk+=a.speed/60;
 }
 function step(s,k){
  if(s.end)return;
  s.t++;s.yaw+=k.turn||0;
  const p=s.p,si=Math.sin(s.yaw),co=Math.cos(s.yaw),x=k.x||0,z=k.z||0;
  move(s,p,x*co-z*si,x*si+z*co,s.air?.053:.091);
  p.dir=s.yaw;
  if(s.air){s.air--;return}
  const ring={tick:s.t-180,delay:s.m===1?45:140,duration:s.m===1?1080:1690,initial:27};
  for(const a of s.actors){
   if(a.hp<=0)continue;
   const zone=risk({...ring,x:a.x,z:a.z});
   if(!a.id){s.radius=zone.radius;s.phase=zone.phase;s.outside=zone.outside}
   a.hp=Math.max(0,a.hp-zone.damage);if(!a.hp)continue;
   if(a.cd)a.cd--;if(a.reload&&!--a.reload)a.ammo=cfg.municao.pente;
   const target=nearest(s,a);
   if(a.id){
    const theta=s.t*.016+a.id*3+s.seed;
    const retreat=zone.margin<3||!target;
    const dx=retreat?-a.x:target.x-a.x,dz=retreat?-a.z:target.z-a.z;
    const angle=Math.atan2(dx,dz)+(retreat?.34*Math.sin(theta):1.26*Math.sin(theta));
    move(s,a,Math.sin(angle),Math.cos(angle),retreat?.057:.041);
    a.dir=Math.atan2(dx,-dz);
   }else{
    s.lock=target?.id||0;
    if(k.reload&&!a.reload&&a.ammo<cfg.municao.pente)a.reload=58;
   }
   if(!a.reload&&!a.cd&&(a.id?target:k.fire)){
    let dir=target?Math.atan2(target.x-a.x,a.z-target.z):s.yaw;
    if(a.id)dir+=.056*Math.sin(1.7*s.t+a.id);
    a.dir=dir;a.fired=s.t;a.cd=a.id?39:16;
    s.shots.push({x:a.x,z:a.z,vx:Math.sin(dir)*.67,vz:-Math.cos(dir)*.67,owner:a.id,life:32});
    if(!--a.ammo)a.reload=58;
   }
   for(const c of s.loot)if(!c.used&&len(c,a)<1.28){
    c.used=true;a.hp=Math.min(100,a.hp+35);a.armor=Math.min(65,a.armor+35);
    if(s.m===1){a.reload=0;a.ammo=cfg.municao.pente}
   }
  }
  for(const q of s.shots){
   const to={x:q.x+q.vx,z:q.z+q.vz};let best=2,who;
   for(const c of [...s.cover,...s.actors]){
    if(c.id===q.owner||c.hp<=0)continue;
    const hit=cross(q,to,c,c.id===undefined?1.25:.54);
    if(hit.hit&&hit.t<best){best=hit.t;who=c}
   }
   if(who){
    q.life=0;
    if(who.id!==undefined){
     const dmg=q.owner?11:23,guard=Math.min(who.armor,dmg);
     who.armor-=guard;who.hp=Math.max(0,who.hp-dmg+guard);who.hurt=s.t;
     if(!who.hp&&!q.owner)s.kills++;
    }
   }
   q.x=to.x;q.z=to.z;q.life--;
  }
  s.shots=s.shots.filter(q=>q.life>0);
  s.alive=s.actors.filter(a=>a.hp>0).length;
  if(!p.hp)s.end='Eliminado';
  else if(s.alive===1)s.end='Vitória';
 }
 return {start,step,modes,rules,cfg,nearest};
})();
if(typeof module==='object')module.exports=Island;

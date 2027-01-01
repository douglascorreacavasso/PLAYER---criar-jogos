'use strict';
const Flight=(()=>{
 const check=typeof module==='object'?require('./asa').sweep:sweep;
 const modes=['Travessia','Resgate','Sobrecarga'];
 const rules=['Rompa três ondas e derrube a fortaleza.','Recolha três cápsulas verdes e destrua a fortaleza.','Enfrente salvas rápidas com escudo menor e canhão triplo.'];
 function start(m){
  return {m,t:0,x:240,y:606,hp:m===2?4:6,max:m===2?4:6,points:0,saved:0,shield:0,cool:0,shots:[],foes:[],loot:[],events:[],wave:0,end:''};
 }
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function step(s,k){
  if(s.end)return;
  s.t++;s.events=[];if(s.cool)s.cool--;if(s.shield)s.shield--;
  const X=s.x,Y=s.y,l=Math.max(1,Math.hypot(k.x||0,k.y||0));
  s.x=clamp(X+5*(k.x||0)/l,23,457);s.y=clamp(Y+5*(k.y||0)/l,175,685);s.bank=s.x-X;
  function pop(a){s.events.push({x:a.x,y:a.y})}
  if(k.pulse&&!s.cool){s.shots=s.shots.filter(a=>!a.bad);s.shield=75;s.cool=360;pop(s)}
  if(s.t%8===1){
   for(const vx of s.m===2?[-1.8,0,1.8]:[-.32,.32])s.shots.push({x:s.x+Math.sign(vx)*10,y:s.y-15,vx,vy:-16});
  }
  if(s.t<=960&&(s.t-1)%160===0){
   const row=(s.t-1)/160;s.wave=1+Math.floor(row/2);
   for(let i=0;i<5;i++)s.foes.push({i,age:0,x:60+90*i,y:-30-Math.abs(2-i)*28,hp:2+Math.floor(row/2),row});
  }
  if(s.t===1150){s.wave=4;s.foes.push({boss:true,age:0,x:240,y:-75,hp:100})}
  function damage(){
   if(!s.shield){s.hp--;s.shield=72;pop(s)}
  }
  for(const a of s.foes){
   a.age++;a.ox=a.x;a.oy=a.y;
   if(a.boss){
    a.x=240+144*Math.sin(a.age*.022);a.y=Math.min(104,a.y+2);
   }else{
    a.x=60+90*a.i+36*Math.sin(a.age*.035+a.row);a.y+=1.62+.22*a.row;
   }
   const delay=a.boss?(s.m===2?31:43):(s.m===2?83:114);
   if(a.y>18&&a.y<s.y-36&&(a.age+(a.i||0)*13)%delay===0){
    const theta=Math.atan2(s.x-a.x,s.y-a.y);
    const n=a.boss?(a.hp<50?4:2):0;
    for(let j=-n;j<=n;j++){
     const angle=theta+j*.23;
     s.shots.push({x:a.x,y:a.y,vx:Math.sin(angle)*3.8,vy:Math.cos(angle)*3.8,bad:true});
    }
   }
   if(Math.hypot(a.x-s.x,a.y-s.y)<(a.boss?60:29))damage();
  }
  for(const b of s.shots){
   const touches=(x,y,dx,dy,r)=>check({x:b.x-x,y:b.y-y,vx:b.vx-dx,vy:b.vy-dy,r}).hit;
   if(b.bad){
    if(touches(X,Y,s.x-X,s.y-Y,13)){damage();b.dead=true}
   }else for(const a of s.foes){
    if(a.hp<=0||!touches(a.ox,a.oy,a.x-a.ox,a.y-a.oy,a.boss?49:20))continue;
    b.dead=true;a.hp--;s.points+=10;
    if(!a.hp){
     pop(a);s.points+=a.boss?1200:100;
     if(a.boss)s.end=s.m===1&&s.saved<3?'Resgate incompleto':'Rota liberada';
     else if(a.i===2||s.m===1&&a.i%2===0)s.loot.push({x:a.x,y:a.y});
    }
    break;
   }
   b.x+=b.vx;b.y+=b.vy;
  }
  for(const c of s.loot){
   c.y+=2.65;
   if(Math.hypot(c.x-s.x,c.y-s.y)<36){s.saved++;s.hp=Math.min(s.max,s.hp+1);s.points+=200;pop(c);c.y=800}
  }
  s.loot=s.loot.filter(a=>a.y<750);
  s.shots=s.shots.filter(b=>!b.dead&&b.x>-10&&b.x<490&&b.y>-25&&b.y<740);
  s.foes=s.foes.filter(a=>a.y<760&&a.hp>0);
  if(s.hp<=0)s.end='Nave perdida';
 }
 return {modes,rules,start,step};
})();
if(typeof module==='object')module.exports=Flight;

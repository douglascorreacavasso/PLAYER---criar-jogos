'use strict';
const {arcHit:sectorHit,duel:resolveHit}=typeof module==='object'?require('./ferro'):{arcHit,duel};
const Blades=(()=>{
 const zones=[
 ['O sino mudo','Recupere o badalo que o vigia escondeu sob a neve.',0,38,4],
 ['Dente de geada','Atravesse a lança da sentinela antes que a ponte ceda.',1,32,4],
 ['Voto partido','A irmã do arquivo gravou um nome falso na lista dos mortos.',3,26,4],
 ['O escrivão','Tome do escriba o selo que abre as criptas.',2,45,6],
 ['Sepulcro de sal','O capitão vendeu as chaves da cidade. Arranque dele a última.',0,30,6],
 ['Última vigília','O lanceiro guarda uma saída para os exilados.',1,27,6],
 ['A voz da abadia','Faça o sino soar. Há uma cidade inteira esperando o sinal.',2,24,7],
 ['Porta do sul','O sino tocou. Abra caminho para os refugiados.',0,42,1],
 ['Rua das tintas','Proteja os artesãos que escondem o mapa da muralha.',3,39,1],
 ['Pátio de cobre','Desarme o destacamento que cobra pedágio dos feridos.',1,38,2],
 ['Cais das lãs','As balsas ainda podem partir. Afaste os fiscais.',2,36,2],
 ['Fornalha','Impeça a guarda de fundir o sino dos exilados.',0,33,2],
 ['O estandarte','Rompa o cerco e erga o sinal na torre oeste.',3,31,3],
 ['Escada dos reis','Abra a passagem até a câmara do conselho.',1,30,3],
 ['Praça livre','Derrube a última escolta e devolva as chaves ao povo.',2,28,4]];
 const modes=['Juramento','Ampulheta','Contraguarda'];
 const id=i=>i<7?'01.0'+(i+2):'02.0'+(i-6);
 const actor=(x,z,role,hp)=>({x,z,role,hp,max:hp,yaw:x<0?Math.PI/2:-Math.PI/2,walk:0,speed:0,hurt:0,wind:0,recovery:0});
 function wave(s){
  const [, ,role,,n]=zones[s.i];
  s.foes=Array.from({length:s.group?2:1},(_,j)=>actor(1.35+j*.8,j?1:0,(role+j+s.wave)%4,s.group?5:6*n));
  s.foes.forEach((f,j)=>f.recovery=35+j*36);
 }
 function start(i,m){
  const s={i,m,group:i>=7,wave:0,p:actor(-1.1,0,i>=7?3:0,100),energy:100,guard:-1,dash:0,time:0,limit:m===1?(i<7?2100:1100*zones[i][4]):0,parries:0,chain:0,end:'',flash:''};
  wave(s);return s;
 }
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function face(a,b){a.yaw=Math.atan2(b.x-a.x,b.z-a.z)}
 function move(a,x,z){
  const X=a.x,Z=a.z;
  a.x=Math.max(-3.35,Math.min(3.35,X+x));a.z=Math.max(-1.5,Math.min(1.5,Z+z));
  const delta=Math.hypot(a.x-X,a.z-Z);
  a.walk+=delta/.84;a.speed=delta*60;
  a.dir=Math.sign(x*Math.sin(a.yaw)+z*Math.cos(a.yaw))||1;
 }
 function sector(a,b,range,arc){
  return {dx:b.x-a.x,dz:b.z-a.z,yaw:a.yaw,range,arc};
 }
 function step(s,k){
  if(s.end)return;
  const p=s.p,foes=s.foes;
  s.time++;if(s.time>=s.until)s.flash='';
  function note(msg){s.flash=msg;s.until=s.time+26}
  for(const a of [p,...foes]){
   a.speed=0;if(a.swing)a.swing--;if(a.hurt)a.hurt--;if(a.recovery)a.recovery--;
  }
  const target=foes.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
  if(!p.wind)face(p,target);
  const len=Math.max(1,Math.hypot(k.x||0,k.z||0)),x=(k.x||0)/len,z=(k.z||0)/len;
  if(s.dash)s.dash--;
  if(k.dash&&!p.recovery&&!p.wind&&s.energy>=26){
   s.energy-=26;s.dash=13;p.recovery=24;
   s.mx=x||z?x:-Math.sin(p.yaw);s.mz=x||z?z:-Math.cos(p.yaw);
  }
  s.guard=k.guard&&!s.dash&&!p.wind&&!p.recovery?s.guard+1:-1;
  if(s.dash)move(p,s.mx*.103,s.mz*.103);
  else if(!p.wind){
   const speed=s.guard>=0?.023:.052;move(p,x*speed,z*speed);
   if(k.hit&&s.guard<0&&!p.recovery&&s.energy>=13){
    s.energy-=13;p.wind=10;s.riposte=s.time<s.bonus;s.bonus=0;
   }
  }
  if(p.wind&&!--p.wind){
   p.swing=12;p.recovery=s.group?12:19;
   let hit=false;
   for(const f of foes){
    if(!sectorHit(sector(p,f,1.85,s.group?1.92:1.19)).contact)continue;
    hit=true;f.hurt=10;
    f.hp-=s.riposte?5:s.m===2?0:s.group&&s.chain>=2?3:2;
    if(s.m===2&&!s.riposte)note('Apare primeiro');
   }
   s.chain=hit?s.chain+1:0;
  }
  for(const f of foes){
   if(f.hp<=0)continue;
   const reach=[1.52,1.96,1.79,1.37][f.role];
   if(f.wind){
    if(!--f.wind){
     f.swing=12;f.recovery=42;
     const result=resolveHit({...sector(f,p,reach,1.07),guard:s.guard,dash:s.dash,energy:s.energy});
     s.energy-=result.cost;
     switch(result.response){
      case 'parry':s.parries++;s.bonus=s.time+56;f.recovery=68;f.hurt=15;note('Aparo! Ataque');break;
      case 'hit':p.hp=Math.max(0,p.hp-(s.group?10:16));p.hurt=16;s.chain=0;note('Ferido');break;
      case 'block':note('Bloqueio');break;
      case 'evade':note('Esquiva');break;
     }
    }
   }else{
    face(f,p);
    if(dist(f,p)>reach-.19)move(f,.032*Math.sin(f.yaw),.032*Math.cos(f.yaw));
    else if(!f.recovery){
     // Wounded guardians alternate feints and short attacks.
     f.turn=(f.turn||0)+1;
     const tempo=f.hp<=f.max/2?(f.turn%2?12:-7):0;
     f.wind=f.total=zones[s.i][3]+f.role*2+tempo;
    }
   }
  }
  // Keep armour from interpenetrating, including when dashing against the parapet.
  const bodies=[p,...foes];
  for(let i=1;i<bodies.length;i++)for(let j=0;j<i;j++){
   const a=bodies[i],b=bodies[j],d=dist(a,b);
   if(d>=.84)continue;
   const x=d?(a.x-b.x)/d:1,z=d?(a.z-b.z)/d:0;
   for(const [v,k] of [[a,1],[b,-1]]){
    v.x=Math.max(-3.35,Math.min(3.35,v.x+k*x*(.84-d)));
    v.z=Math.max(-1.5,Math.min(1.5,v.z+k*z*(.84-d)));
    if(dist(a,b)>=.84)break;
   }
  }
  s.foes=foes.filter(f=>f.hp>0);
  if(!p.hp)s.end='Derrota';
  else if(!s.foes.length){
   if(s.group&&++s.wave<zones[s.i][4]){s.energy=100;p.hp=Math.min(100,p.hp+18);wave(s)}
   else s.end='Vitória';
  }
  if(!s.end&&s.limit&&s.time>=s.limit)s.end='Tempo esgotado';
  if(!p.wind&&!s.dash)s.energy=Math.min(100,s.energy+(s.guard<0?.54:.09));
 }
 return {start,step,zones,modes,id};
})();
if(typeof module==='object')module.exports=Blades;
